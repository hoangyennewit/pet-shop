import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In, type EntityManager, type SelectQueryBuilder } from 'typeorm';
import {
  ORDER_STATUSES,
  calcOrderTotals,
  canTransition,
  createOrderSchema,
  customerCanCancel,
  pageQuerySchema,
  type CreateOrderInput,
  type OrderDto,
  type OrderStatus,
  type OrderSummaryDto,
  type Paginated,
  type UpdateOrderLocationInput,
  type UpdateOrderStatusInput,
} from '@pet-shop/shared';
import { z } from 'zod';
import { badRequest, conflict, forbidden, notFound } from '../../common/errors.js';
import { escapeLike, paginated } from '../../common/utils/pagination.js';
import { Order, OrderEvent, OrderItem, Product, ProductVariant, User } from '../../database/entities.js';
import { MailService } from '../mail/mail.service.js';
import { NotificationService } from '../notification/notification.service.js';
import { formatOrderCode, mergeLines, planTransition, statusNotification, vnDay } from './order.logic.js';
import { toOrderDto, toOrderSummaryDto } from './order.mapper.js';

// Giữ các nghiệp vụ của HEAD; dùng cùng entity Order ở database/entities.ts.
import { Payment } from '../payment/entities/payment.entity.js';
import { PaymentMethod as LegacyPaymentMethod, PaymentStatus, SUPPORTED_PAYMENT_METHODS } from '../payment/entities/payment.enums.js';
import type { CreateOrderDto } from './dto/create-order.dto.js';
import { assertPromotionUsable, calcDiscount, calcShippingFeeFromConfig } from './order-pricing.js';
import { OrderRepository } from './order.repository.js';

// Các cột bổ sung và migration được mô tả trong ORDER-MERGE.md.
const statusSchema = z.enum(ORDER_STATUSES);
export const mergedCreateOrderSchema = z.intersection(
  createOrderSchema,
  z.object({ promotionCode: z.string().trim().min(1).max(50).optional() }),
);
export type MergedCreateOrderInput = z.infer<typeof mergedCreateOrderSchema>;
type CheckoutInput = CreateOrderInput & { promotionCode?: string };
type Actor = { id: string; role: string };
type StatusInput = { status: string; note?: string; location?: UpdateOrderStatusInput['location'] };
type MergedOrderDto = OrderDto & {
  promotionId: string | null;
  discountAmount: number;
  cancelReason: string | null;
};

function normalizeStatus(value: string): OrderStatus {
  const normalized = value.trim().toLowerCase();
  const result = statusSchema.safeParse(normalized === 'packing' ? 'processing' : normalized);
  if (!result.success) throw badRequest('INVALID_ORDER_STATUS', 'Trạng thái đơn hàng không hợp lệ');
  return result.data;
}

function toLegacyPaymentMethod(value: string): LegacyPaymentMethod | undefined {
  const normalized = value.trim().toLowerCase().replaceAll('-', '_');
  const key = normalized === 'bank' ? 'bank_transfer' : normalized;
  return SUPPORTED_PAYMENT_METHODS.find((method) => method.toLowerCase() === key);
}

function actorRole(actor: Actor): 'customer' | 'staff' | 'admin' {
  if (!actor.id || typeof actor.role !== 'string') throw forbidden('FORBIDDEN', 'Không có quyền thao tác đơn hàng');
  const role = actor.role.toLowerCase();
  if (role !== 'customer' && role !== 'staff' && role !== 'admin') {
    throw forbidden('FORBIDDEN', 'Không có quyền thao tác đơn hàng');
  }
  return role;
}

export const orderListQuerySchema = pageQuerySchema.extend({ status: z.enum(ORDER_STATUSES).optional() });
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;
export const adminOrderListQuerySchema = orderListQuerySchema.extend({ q: z.string().trim().min(1).max(100).optional() });
export type AdminOrderListQuery = z.infer<typeof adminOrderListQuerySchema>;

interface Notice {
  email: string;
  fullName: string;
  code: string;
  orderId: string;
  title: string;
  body: string;
}

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    @Inject(NotificationService) private readonly notifications: NotificationService,
    @Inject(MailService) private readonly mail: MailService,
    @Inject(ConfigService) private readonly config: ConfigService,
    @Inject(OrderRepository) private readonly repo: OrderRepository,
  ) {}

  // ---------- Khách hàng ----------

  /** Checkout từ danh sách biến thể gửi qua API Incoming. */
  async create(userId: string, input: CheckoutInput): Promise<MergedOrderDto> {
    const parsed = mergedCreateOrderSchema.safeParse(input);
    if (!parsed.success) throw badRequest('VALIDATION_FAILED', 'Dữ liệu đặt hàng không hợp lệ');
    const id = await this.ds.transaction((m) => this.createInTransaction(m, userId, parsed.data));
    return this.getOwn(userId, id);
  }

  /**
   * Checkout từ các dòng được chọn trong giỏ hàng (HEAD).
   * Khóa giỏ, tạo đơn, giữ hàng và xóa đúng các dòng đã mua trong cùng transaction.
   */
  async createOrder(userId: string, dto: CreateOrderDto): Promise<MergedOrderDto> {
    const id = await this.ds.transaction(async (m) => {
      const cartId = await this.repo.lockCart(m, userId);
      if (!cartId) throw badRequest('EMPTY_CART', 'Giỏ hàng đang trống');
      const items = await this.repo.findSelectedCartItems(m, cartId);
      if (!items.length) throw badRequest('EMPTY_SELECTION', 'Chưa chọn sản phẩm nào để đặt hàng');

      // Chuyển DTO cũ sang hợp đồng shared; xác thực lại trước khi lưu.
      const rawInput = {
        items,
        recipient: {
          name: dto.shippingAddress.recipientName,
          phone: dto.shippingAddress.phone,
          address: dto.shippingAddress.address,
        },
        paymentMethod: String(dto.paymentMethod).toLowerCase(),
        note: dto.note,
        promotionCode: dto.promotionCode,
      };
      // Shared có thể dùng bank_transfer hoặc bank; chỉ thử alias đã biết.
      let parsed = mergedCreateOrderSchema.safeParse(rawInput);
      if (!parsed.success && rawInput.paymentMethod === 'bank_transfer') {
        parsed = mergedCreateOrderSchema.safeParse({ ...rawInput, paymentMethod: 'bank' });
      }
      if (!parsed.success) throw badRequest('VALIDATION_FAILED', 'Dữ liệu đặt hàng không hợp lệ');
      const orderId = await this.createInTransaction(m, userId, parsed.data);
      await this.repo.clearSelectedCartItems(m, cartId, [...new Set(items.map((item) => item.variantId))]);
      return orderId;
    });
    return this.getOwn(userId, id);
  }

  /** Một pipeline tạo đơn cho cả hai luồng. Không nhân đôi logic tồn kho/thanh toán. */
  private async createInTransaction(m: EntityManager, userId: string, input: CheckoutInput): Promise<string> {
    const lines = mergeLines(input.items);
    if (!lines || !lines.size) {
      throw badRequest('VALIDATION_FAILED', 'Dữ liệu không hợp lệ', [
        { path: 'items', message: 'Chọn sản phẩm và số lượng từ 1 đến 99' },
      ]);
    }

    const ids = [...lines.keys()].sort();
    const variants = await m
      .createQueryBuilder(ProductVariant, 'v')
      .setLock('pessimistic_write')
      .where('v.id IN (:...ids)', { ids })
      .orderBy('v.id', 'ASC')
      .getMany();
    const products = variants.length
      ? await m.find(Product, {
          where: { id: In([...new Set(variants.map((v) => v.productId))]), active: true },
        })
      : [];
    const productById = new Map(products.map((p) => [p.id, p]));
    const variantById = new Map(variants.map((v) => [v.id, v]));
    const missing = ids.filter((id) => {
      const variant = variantById.get(id);
      return !variant || !variant.active || !productById.has(variant.productId);
    });
    if (missing.length) {
      throw badRequest('VARIANT_NOT_FOUND', 'Có sản phẩm không còn được bán', { variantIds: missing });
    }

    // Tồn kho HEAD là vật lý; stock Incoming là số lượng có thể bán = onHand - reserved.
    // Chỉ trừ stock khi giữ hàng, KHÔNG trừ lần nữa khi xuất kho.
    const finiteIds = ids.filter((id) => variantById.get(id)!.stock !== null);
    const stocks = finiteIds.length ? await this.repo.lockInventories(m, finiteIds) : new Map();
    const shortages: { variantId: string; productName: string; variantLabel: string; available: number }[] = [];
    for (const id of finiteIds) {
      const variant = variantById.get(id)!;
      const inv = stocks.get(id);
      if (!inv || Number(inv.onHand) - Number(inv.reserved) !== variant.stock) {
        throw conflict('INVENTORY_OUT_OF_SYNC', 'Tồn kho vật lý và số lượng có thể bán chưa đồng bộ', { variantId: id });
      }
      const available = Number(inv.onHand) - Number(inv.reserved);
      if (available < lines.get(id)!) {
        shortages.push({
          variantId: id,
          productName: productById.get(variant.productId)!.name,
          variantLabel: variant.label,
          available,
        });
      }
    }
    if (shortages.length) {
      throw conflict('OUT_OF_STOCK', 'Một số sản phẩm không đủ số lượng tồn kho', { items: shortages });
    }

    // Snapshot theo thứ tự client chọn; giá luôn lấy từ DB.
    const ordered = [...new Set(input.items.map((i) => i.variantId))];
    const priced = ordered.map((id, position) => {
      const v = variantById.get(id)!;
      return { v, p: productById.get(v.productId)!, quantity: lines.get(id)!, position };
    });

    // Phí vận chuyển từ cấu hình HEAD, subtotal từ giá server như Incoming.
    const { subtotal } = calcOrderTotals(priced.map((l) => ({ unitPrice: l.v.price, quantity: l.quantity })));
    const shippingFee = Math.round(calcShippingFeeFromConfig(subtotal, this.config));
    if (!Number.isSafeInteger(subtotal) || subtotal < 0 || !Number.isSafeInteger(shippingFee) || shippingFee < 0) {
      throw badRequest('INVALID_ORDER_TOTAL', 'Tổng tiền đặt hàng không hợp lệ');
    }

    const promotion = await this.applyPromotion(m, input.promotionCode, subtotal, shippingFee);
    const total = Math.max(0, subtotal + shippingFee - promotion.discount);
    if (!Number.isSafeInteger(total) || subtotal > 2147483647 || shippingFee > 2147483647 || total > 2147483647) {
      throw badRequest('INVALID_ORDER_TOTAL', 'Tổng giá trị vượt giới hạn lưu trữ');
    }
    const paymentMethod = toLegacyPaymentMethod(String(input.paymentMethod));
    if (paymentMethod === undefined) {
      throw badRequest('PAYMENT_METHOD_UNSUPPORTED', 'Phương thức thanh toán chưa được hỗ trợ');
    }

    const code = await this.nextCode(m);
    const r = input.recipient;
    const hasDest = r.lat !== undefined && r.lng !== undefined;
    const order = await m.save(m.create(Order, {
      code,
      userId,
      status: 'pending',
      paymentMethod: input.paymentMethod,
      promotionId: promotion.promotionId,
      discountAmount: promotion.discount,
      cancelReason: null,
      note: input.note || null,
      subtotal,
      shippingFee,
      total,
      recipientName: r.name,
      recipientPhone: r.phone,
      recipientAddress: r.address,
      destLat: hasDest ? r.lat! : null,
      destLng: hasDest ? r.lng! : null,
      courierLat: null,
      courierLng: null,
      courierLabel: null,
    }));

    await m.insert(OrderItem, priced.map((l) => ({
      orderId: order.id,
      variantId: l.v.id,
      productSlug: l.p.slug,
      productName: l.p.name,
      emoji: l.p.emoji,
      variantLabel: l.v.label,
      sku: l.v.sku,
      thumbnailUrl: l.p.images[0] ?? null,
      quantity: l.quantity,
      unitPrice: l.v.price,
      reservedQuantity: l.v.stock === null ? 0 : l.quantity,
      position: l.position,
    })));

    // Khóa đã giữ ở trên; cập nhật theo cùng thứ tự để hạn chế deadlock.
    for (const id of finiteIds) {
      const variant = variantById.get(id)!;
      const qty = lines.get(id)!;
      await this.repo.reserveStock(m, id, qty);
      await m.update(ProductVariant, { id }, { stock: variant.stock! - qty });
      await this.repo.logInventory(m, {
        variantId: id, actorId: userId, type: 'RESERVE', change: -qty,
        orderId: order.id, note: `Giữ hàng cho đơn ${code}`,
      });
    }

    await m.save(Payment, m.create(Payment, {
      orderId: order.id,
      method: paymentMethod,
      amount: total,
      status: PaymentStatus.PENDING,
    }));
    await m.insert(OrderEvent, {
      orderId: order.id,
      status: 'pending',
      fromStatus: null,
      changedBy: userId,
      isStatusTransition: true,
      title: 'Đặt hàng thành công',
      note: 'Khách đặt hàng',
    });

    const n = statusNotification('pending', code);
    await this.notifications.create(m, userId, { ...n, orderId: order.id });
    const customer = await m.findOneByOrFail(User, { id: userId });
    await this.notifications.createForAdmins(m, {
      title: 'Có đơn hàng mới',
      body: `${customer.fullName} vừa đặt đơn ${code} (${total.toLocaleString('vi-VN')}đ).`,
      orderId: order.id,
    });
    return order.id;
  }

  private async applyPromotion(m: EntityManager, code: string | undefined, subtotal: number, shippingFee: number) {
    const normalized = code?.trim();
    if (!normalized) return { promotionId: null, discount: 0 };
    if (normalized.length > 50) throw badRequest('INVALID_PROMOTION_CODE', 'Mã khuyến mãi không hợp lệ');
    const promo = assertPromotionUsable(await this.repo.findPromotionForUpdate(m, normalized), subtotal);
    const discount = Math.min(subtotal + shippingFee, Math.max(0, Math.round(calcDiscount(promo, subtotal, shippingFee))));
    if (!Number.isSafeInteger(discount)) throw badRequest('INVALID_DISCOUNT', 'Giá trị khuyến mãi không hợp lệ');
    await this.repo.increasePromotionUsage(m, promo.id);
    return { promotionId: promo.id, discount };
  }

  async list(userId: string, q: OrderListQuery): Promise<Paginated<OrderSummaryDto>> {
    const qb = this.ds.getRepository(Order).createQueryBuilder('o').where('o.userId = :userId', { userId });
    if (q.status) qb.andWhere('o.status = :status', { status: q.status });
    return this.summaries(qb, q.page, q.pageSize, false);
  }

  getOwn(userId: string, id: string): Promise<MergedOrderDto> {
    return this.load({ id, userId }, false);
  }

  async getStatus(orderId: string, actor: Actor) {
    const role = actorRole(actor);
    const order = await this.ds.getRepository(Order).findOne({
      where: role === 'customer' ? { id: orderId, userId: actor.id } : { id: orderId },
    });
    if (!order) throw notFound('ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng');
    return this.buildStatusView(this.ds.manager, order, actor);
  }

  /** Endpoint PATCH của HEAD và POST cancel dùng cùng transition. */
  async updateStatus(orderId: string, dto: StatusInput, actor: Actor) {
    await this.runActorTransition(orderId, dto, actor);
    return this.getStatus(orderId, actor);
  }

  async cancel(userId: string, id: string): Promise<MergedOrderDto> {
    await this.runActorTransition(id, { status: 'cancelled', note: 'Khách hàng đã hủy đơn' }, { id: userId, role: 'customer' });
    return this.getOwn(userId, id);
  }

  private async runActorTransition(orderId: string, dto: StatusInput, actor: Actor): Promise<void> {
    const role = actorRole(actor);
    const to = normalizeStatus(dto.status);
    const notice = await this.ds.transaction(async (m) => {
      const order = await this.lock(m, role === 'customer' ? { id: orderId, userId: actor.id } : { id: orderId });
      if (role === 'customer') this.assertCustomerCanCancel(order, to);
      return this.applyTransition(m, order, to, dto, role === 'customer', actor.id);
    });
    this.sendMail(notice);
  }

  private assertCustomerCanCancel(order: Order, to: OrderStatus): void {
    if (to !== 'cancelled') throw forbidden('FORBIDDEN', 'Khách hàng chỉ có thể hủy đơn của mình');
    if (!customerCanCancel(order.status)) {
      throw conflict('CANNOT_CANCEL', 'Đơn hàng đã giao cho đơn vị vận chuyển hoặc đã kết thúc nên không thể hủy', { status: order.status });
    }
  }

  /** PaymentService gọi SAU KHI đã xác minh và commit giao dịch thanh toán. */
  async confirmAfterPayment(orderId: string): Promise<void> {
    let notice: Notice | undefined;
    await this.ds.transaction(async (m) => {
      const order = await m.findOne(Order, { where: { id: orderId }, lock: { mode: 'pessimistic_write' } });
      if (!order || order.status !== 'pending') return;
      const payment = await m.findOne(Payment, { where: { orderId, status: PaymentStatus.PAID } });
      if (!payment || Number(payment.amount) !== order.total) {
        throw conflict('PAYMENT_NOT_CONFIRMED', 'Chưa xác nhận thanh toán đủ giá trị đơn hàng');
      }
      notice = await this.applyTransition(m, order, 'confirmed', { note: 'Đã nhận thanh toán' }, false, null);
    });
    this.sendMail(notice);
  }

  // ---------- Admin ----------

  async adminList(q: AdminOrderListQuery): Promise<Paginated<OrderSummaryDto>> {
    const qb = this.ds.getRepository(Order).createQueryBuilder('o').innerJoin('o.user', 'u').where('1 = 1');
    if (q.status) qb.andWhere('o.status = :status', { status: q.status });
    if (q.q) {
      qb.andWhere(
        '(o.code ILIKE :q OR o.recipientName ILIKE :q OR o.recipientPhone ILIKE :q OR u.fullName ILIKE :q OR u.email ILIKE :q)',
        { q: `%${escapeLike(q.q)}%` },
      );
    }
    return this.summaries(qb, q.page, q.pageSize, true);
  }

  adminGet(id: string): Promise<MergedOrderDto> {
    return this.load({ id }, true);
  }

  async customerOrders(userId: string, page: number, pageSize: number): Promise<Paginated<OrderSummaryDto>> {
    const qb = this.ds.getRepository(Order).createQueryBuilder('o').where('o.userId = :userId', { userId });
    return this.summaries(qb, page, pageSize, false);
  }

  async adminUpdateStatus(id: string, input: UpdateOrderStatusInput, actor: Actor): Promise<MergedOrderDto> {
    if (actorRole(actor) === 'customer') throw forbidden('FORBIDDEN', 'Không có quyền cập nhật trạng thái');
    await this.runActorTransition(id, input, actor);
    return this.load({ id }, true);
  }

  async adminUpdateLocation(id: string, input: UpdateOrderLocationInput): Promise<MergedOrderDto> {
    await this.ds.transaction(async (m) => {
      const order = await this.lock(m, { id });
      if (order.status !== 'shipping') {
        throw conflict('ORDER_NOT_SHIPPING', 'Chỉ cập nhật vị trí khi đơn đang được giao', { status: order.status });
      }
      const { location, note } = input;
      await m.update(Order, { id }, { courierLat: location.lat, courierLng: location.lng, courierLabel: location.label });
      await m.insert(OrderEvent, {
        orderId: id,
        status: 'shipping',
        title: 'Cập nhật vị trí đơn hàng',
        fromStatus: null,
        changedBy: null,
        isStatusTransition: false,
        note: note ?? null,
        lat: location.lat,
        lng: location.lng,
        locationLabel: location.label,
      });
    });
    return this.load({ id }, true);
  }

  async stats(): Promise<{ customers: number; orders: number; revenue: number; byStatus: Record<OrderStatus, number> }> {
    const [c] = await this.ds.query<{ n: string }[]>(`SELECT COUNT(*) AS n FROM "users" WHERE "role" = 'customer'`);
    const rows = await this.ds.query<{ status: OrderStatus; n: string; revenue: string }[]>(
      `SELECT "status", COUNT(*) AS n, COALESCE(SUM("total"), 0) AS revenue FROM "orders" GROUP BY "status"`,
    );
    const byStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
    let orders = 0;
    let revenue = 0;
    for (const r of rows) {
      byStatus[r.status] = Number(r.n);
      orders += Number(r.n);
      // Doanh thu = tổng giá trị các đơn đã giao.
      if (r.status === 'delivered') revenue += Number(r.revenue);
    }
    return { customers: Number(c.n), orders, revenue, byStatus };
  }

  // ---------- Nội bộ ----------

  private async lock(m: EntityManager, where: { id: string; userId?: string }): Promise<Order> {
    const qb = m.createQueryBuilder(Order, 'o').setLock('pessimistic_write').where('o.id = :id', { id: where.id });
    if (where.userId) qb.andWhere('o.userId = :userId', { userId: where.userId });
    const order = await qb.getOne();
    if (!order) throw notFound('ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng');
    return order;
  }

  /** Một nguồn thực thi chuyển trạng thái cho mọi endpoint. */
  private async applyTransition(
    m: EntityManager,
    order: Order,
    to: OrderStatus,
    input: { note?: string; location?: UpdateOrderStatusInput['location'] },
    byCustomer: boolean,
    actorId: string | null,
  ): Promise<Notice> {
    const from = order.status;
    if (from === to) throw badRequest('SAME_ORDER_STATUS', 'Đơn hàng đã ở trạng thái này');
    const state = to;
    let note = input.note?.trim() || undefined;
    if (note && note.length > 500) throw badRequest('INVALID_NOTE', 'Ghi chú không được vượt quá 500 ký tự');
    if (state === 'cancelled') {
      if (!note && byCustomer) note = 'Khách hàng hủy đơn';
      if (!note) throw badRequest('CANCEL_REASON_REQUIRED', 'Cần nhập lý do hủy đơn');
    }
    const destination = order.destLat !== null && order.destLng !== null
      ? { lat: order.destLat, lng: order.destLng, label: order.recipientAddress }
      : null;
    // Dùng planTransition của Incoming cho luật trạng thái và tracking.
    const plan = planTransition(from, to, { ...input, note }, destination);

    // HEAD giữ tồn khi đặt, xuất kho khi shipping, nhả giữ khi cancelled.
    // reservedQuantity ngăn trừ/hoàn stock thêm một lần khi chuyển trạng thái.
    if (state === 'shipping' || plan.restoreStock) {
      if (!actorId) throw forbidden('MISSING_ACTOR', 'Cần người thực hiện để ghi nhật ký kho');
      if (state === 'cancelled' && ['shipping', 'delivered', 'refunded'].includes(from)) {
        throw conflict('CANNOT_CANCEL', 'Đơn đã xuất kho; cần xử lý trả hàng/hoàn tiền');
      }
      await this.finishReservation(m, order, state === 'shipping' ? 'DEDUCT' : 'RELEASE', actorId);
    }

    if (state === 'cancelled') {
      if (order.promotionId) await this.repo.decreasePromotionUsage(m, order.promotionId);
      await this.repo.failPendingPayments(m, order.id);
    } else if (state === 'delivered') {
      await this.repo.markCodPaid(m, order.id);
      const items = await m.find(OrderItem, { where: { orderId: order.id } });
      for (const i of items) {
        if (i.variantId) await this.repo.increaseSoldCount(m, i.variantId, i.quantity);
      }
    } else if (state === 'refunded') {
      // Không giả lập hoàn tiền bằng một UPDATE. PaymentService phải xác minh
      // và lưu REFUNDED; kho hàng hoàn nhập bằng nghiệp vụ warehouse riêng.
      const payments = await m.find(Payment, { where: { orderId: order.id } });
      if (!payments.some((p) => p.status === PaymentStatus.REFUNDED) ||
          payments.some((p) => p.status === PaymentStatus.PAID)) {
        throw conflict('REFUND_NOT_CONFIRMED', 'Chưa xác nhận hoàn tiền qua nghiệp vụ thanh toán');
      }
    }

    await m.update(Order, { id: order.id }, {
      status: to,
      cancelReason: state === 'cancelled' ? note ?? null : order.cancelReason,
      courierLat: plan.courier?.lat ?? null,
      courierLng: plan.courier?.lng ?? null,
      courierLabel: plan.courier?.label ?? null,
    });
    const loc = plan.eventLocation;
    await m.insert(OrderEvent, {
      orderId: order.id,
      status: to,
      fromStatus: from,
      changedBy: actorId,
      isStatusTransition: true,
      title: plan.title,
      note: plan.note,
      lat: loc?.lat ?? null,
      lng: loc?.lng ?? null,
      locationLabel: loc?.label ?? null,
    });
    const customer = await m.findOneByOrFail(User, { id: order.userId });
    const n = statusNotification(to, order.code);
    await this.notifications.create(m, customer.id, { ...n, orderId: order.id });
    if (byCustomer) {
      await this.notifications.createForAdmins(m, {
        title: 'Khách đã hủy đơn',
        body: `${customer.fullName} đã hủy đơn ${order.code}.`,
        orderId: order.id,
      });
    }
    return { email: customer.email, fullName: customer.fullName, code: order.code, orderId: order.id, ...n };
  }

  /** Xuất/nhả reservation đúng một lần; khóa product_variants rồi inventories. */
  private async finishReservation(m: EntityManager, order: Order, kind: 'DEDUCT' | 'RELEASE', actorId: string): Promise<void> {
    const items = (await m.find(OrderItem, { where: { orderId: order.id } }))
      .filter((item) => item.reservedQuantity > 0);
    if (!items.length) return;
    if (items.some((item) => !item.variantId)) {
      throw conflict('INVENTORY_OUT_OF_SYNC', 'Không tìm thấy biến thể của hàng đang giữ');
    }

    const qtyById = new Map<string, number>();
    for (const item of items) {
      const id = item.variantId!;
      qtyById.set(id, (qtyById.get(id) ?? 0) + item.reservedQuantity);
    }
    const ids = [...qtyById.keys()].sort();
    const variants = await m.createQueryBuilder(ProductVariant, 'v')
      .setLock('pessimistic_write')
      .where('v.id IN (:...ids)', { ids })
      .orderBy('v.id', 'ASC')
      .getMany();
    const byId = new Map(variants.map((variant) => [variant.id, variant]));
    const invById = await this.repo.lockInventories(m, ids);

    for (const id of ids) {
      const qty = qtyById.get(id)!;
      const variant = byId.get(id);
      const inv = invById.get(id);
      if (!variant || variant.stock === null || !inv ||
          Number(inv.reserved) < qty || Number(inv.onHand) < qty ||
          Number(inv.onHand) - Number(inv.reserved) !== variant.stock) {
        throw conflict('INVENTORY_OUT_OF_SYNC', 'Tồn kho đang giữ không khớp dữ liệu đơn hàng', { variantId: id });
      }
      if (kind === 'RELEASE') {
        await this.repo.releaseStock(m, id, qty);
        await m.update(ProductVariant, { id }, { stock: variant.stock + qty });
      } else {
        await this.repo.deductStock(m, id, qty);
        // onHand và reserved giảm cùng một lượng; stock khả dụng KHÔNG đổi.
      }
      await this.repo.logInventory(m, {
        variantId: id,
        actorId,
        type: kind,
        change: kind === 'RELEASE' ? qty : -qty,
        orderId: order.id,
        note: `${kind === 'RELEASE' ? 'Hủy đơn, nhả hàng giữ' : 'Xuất kho giao hàng'} ${order.code}`,
      });
    }
    for (const item of items) {
      await m.update(OrderItem, { id: item.id }, { reservedQuantity: 0 });
    }
  }

  private async buildStatusView(m: EntityManager, order: Order, actor: Actor) {
    const [history, payment] = await Promise.all([
      m.find(OrderEvent, { where: { orderId: order.id, isStatusTransition: true }, order: { createdAt: 'ASC', id: 'ASC' } }),
      m.findOne(Payment, { where: { orderId: order.id }, order: { createdAt: 'DESC' } }),
    ]);

    // Cùng một bảng luật shared cho UI và planTransition.
    const allowedNext = actorRole(actor) === 'customer'
      ? customerCanCancel(order.status) && canTransition(order.status, 'cancelled') ? ['cancelled' as OrderStatus] : []
      : ORDER_STATUSES.filter((to) => canTransition(order.status, to));
    return {
      orderId: order.id,
      orderCode: order.code,
      status: order.status,
      paymentStatus: payment?.status ?? null,
      allowedNext,
      history: history.map((event) => ({
        fromStatus: event.fromStatus,
        toStatus: event.status,
        note: event.note,
        changedBy: event.changedBy,
        createdAt: event.createdAt,
      })),
    };
  }

  private sendMail(n: Notice | undefined): void {
    if (n) {
      void Promise.resolve().then(() => this.mail.sendOrderUpdate(n.email, n))
        .catch(() => this.logger.warn('Không gửi được email cập nhật đơn hàng'));
    }
  }

  private async nextCode(m: EntityManager): Promise<string> {
    const day = vnDay(new Date());
    // Tăng nguyên tử; khóa hàng giữ đến hết transaction nên hai đơn đồng thời không trùng số.
    const rows = await m.query<{ last: number }[]>(
      `INSERT INTO "order_counters" ("day", "last") VALUES ($1, 1)
       ON CONFLICT ("day") DO UPDATE SET "last" = "order_counters"."last" + 1 RETURNING "last"`,
      [day],
    );
    return formatOrderCode(day, rows[0].last);
  }

  private async load(where: { id: string; userId?: string }, withCustomer: boolean): Promise<MergedOrderDto> {
    const order = await this.ds.getRepository(Order).findOne({
      where,
      relations: { items: true, events: true, ...(withCustomer ? { user: true } : {}) },
    });
    if (!order) throw notFound('ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng');
    return {
      ...toOrderDto(order, withCustomer),
      promotionId: order.promotionId,
      discountAmount: order.discountAmount,
      cancelReason: order.cancelReason,
    };
  }

  private async summaries(qb: SelectQueryBuilder<Order>, page: number, pageSize: number, withCustomer: boolean): Promise<Paginated<OrderSummaryDto>> {
    const [rows, total] = await qb
      .orderBy('o.createdAt', 'DESC')
      .addOrderBy('o.id', 'ASC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
    const ids = rows.map((r) => r.id);
    const full = ids.length
      ? await this.ds.getRepository(Order).find({ where: { id: In(ids) }, relations: { items: true, ...(withCustomer ? { user: true } : {}) } })
      : [];
    const byId = new Map(full.map((o) => [o.id, o]));
    return paginated(ids.flatMap((id) => {
      const order = byId.get(id);
      return order ? [toOrderSummaryDto(order, withCustomer)] : [];
    }), total, page, pageSize);
  }
}