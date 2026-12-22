import { Inject, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In, type EntityManager, type SelectQueryBuilder } from 'typeorm';
import {
  ORDER_STATUSES,
  calcOrderTotals,
  customerCanCancel,
  pageQuerySchema,
  type CreateOrderInput,
  type OrderDto,
  type OrderStatus,
  type OrderSummaryDto,
  type Paginated,
  type PaymentMethod,
  type UpdateOrderLocationInput,
  type UpdateOrderStatusInput,
} from '@pet-shop/shared';
import { z } from 'zod';
import { badRequest, conflict, notFound } from '../../common/errors.js';
import { escapeLike, paginated } from '../../common/utils/pagination.js';
import { InventoryLog, Order, OrderEvent, OrderItem, Product, ProductVariant, Promotion, User } from '../../database/entities.js';
import { MailService } from '../mail/mail.service.js';
import { NotificationService } from '../notification/notification.service.js';
import { formatOrderCode, mergeLines, planTransition, statusNotification, vnDay } from './order.logic.js';
import { toOrderDto, toOrderSummaryDto } from './order.mapper.js';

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
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    @Inject(NotificationService) private readonly notifications: NotificationService,
    @Inject(MailService) private readonly mail: MailService,
  ) {}

  // ---------- Khách hàng ----------

  async create(userId: string, input: CreateOrderInput): Promise<OrderDto> {
    const lines = mergeLines(input.items);
    if (!lines) {
      throw badRequest('VALIDATION_FAILED', 'Dữ liệu không hợp lệ', [{ path: 'items', message: 'Số lượng mỗi sản phẩm tối đa 99' }]);
    }
    const orderId = await this.ds.transaction(async (m) => {
      const ids = [...lines.keys()].sort();
      // Khóa các biến thể theo thứ tự id cố định (tránh deadlock) để chống bán quá tồn kho.
      const variants = await m
        .createQueryBuilder(ProductVariant, 'v')
        .setLock('pessimistic_write')
        .where('v.id IN (:...ids)', { ids })
        .orderBy('v.id', 'ASC')
        .getMany();
      const products = variants.length
        ? await m.find(Product, { where: { id: In([...new Set(variants.map((v) => v.productId))]), active: true } })
        : [];
      const productById = new Map(products.map((p) => [p.id, p]));
      const variantById = new Map(variants.map((v) => [v.id, v]));
      const missing = ids.filter((id) => !variantById.has(id) || !productById.has(variantById.get(id)!.productId));
      if (missing.length) throw badRequest('VARIANT_NOT_FOUND', 'Có sản phẩm không còn tồn tại', { variantIds: missing });

      const shortages = ids.flatMap((id) => {
        const v = variantById.get(id)!;
        const qty = lines.get(id)!;
        return v.stock !== null && v.stock < qty
          ? [{ variantId: id, productName: productById.get(v.productId)!.name, variantLabel: v.label, available: v.stock }]
          : [];
      });
      if (shortages.length) throw conflict('OUT_OF_STOCK', 'Một số sản phẩm không đủ số lượng tồn kho', { items: shortages });

      for (const id of ids) {
        const v = variantById.get(id)!;
        if (v.stock !== null) await m.update(ProductVariant, { id }, { stock: v.stock - lines.get(id)! });
      }

      const ordered = input.items
        .map((i) => i.variantId)
        .filter((id, idx, arr) => arr.indexOf(id) === idx);
      const priced = ordered.map((id, position) => {
        const v = variantById.get(id)!;
        const p = productById.get(v.productId)!;
        return { v, p, quantity: lines.get(id)!, position };
      });
      const priceLines = priced.map((l) => ({ unitPrice: l.v.price, quantity: l.quantity }));
      const promotion = input.voucherCode ? await this.useVoucher(m, input.voucherCode, calcOrderTotals(priceLines).subtotal) : undefined;
      const delivery = { shippingZone: input.shippingZone ?? null, carrier: input.carrier ?? ('standard' as const) };
      const totals = calcOrderTotals(priceLines, promotion, delivery);
      const code = await this.nextCode(m);
      const r = input.recipient;
      const hasDest = r.lat !== undefined && r.lng !== undefined;

      const order = await m.save(
        m.create(Order, {
          code,
          userId,
          status: 'pending',
          paymentMethod: input.paymentMethod,
          note: input.note || null,
          ...totals,
          ...delivery,
          voucherCode: promotion?.code ?? null,
          recipientName: r.name,
          recipientPhone: r.phone,
          recipientAddress: r.address,
          destLat: hasDest ? r.lat! : null,
          destLng: hasDest ? r.lng! : null,
          courierLat: null,
          courierLng: null,
          courierLabel: null,
        }),
      );
      await m.insert(
        OrderItem,
        priced.map((l) => ({
          orderId: order.id,
          variantId: l.v.id,
          productSlug: l.p.slug,
          productName: l.p.name,
          emoji: l.p.emoji,
          variantLabel: l.v.label,
          quantity: l.quantity,
          unitPrice: l.v.price,
          position: l.position,
        })),
      );
      await m.insert(
        InventoryLog,
        priced.filter((l) => l.v.stock !== null).map((l) => ({ variantId: l.v.id, actorId: userId, orderId: order.id, change: -l.quantity })),
      );
      await m.insert(OrderEvent, { orderId: order.id, status: 'pending', title: 'Đặt hàng thành công', note: null });
      const n = statusNotification('pending', code);
      await this.notifications.create(m, userId, { ...n, orderId: order.id });
      const customer = await m.findOneByOrFail(User, { id: userId });
      await this.notifications.createForAdmins(m, {
        title: 'Có đơn hàng mới',
        body: `${customer.fullName} vừa đặt đơn ${code} (${totals.total.toLocaleString('vi-VN')}đ).`,
        orderId: order.id,
      });
      return order.id;
    });
    return this.getOwn(userId, orderId);
  }

  async list(userId: string, q: OrderListQuery): Promise<Paginated<OrderSummaryDto>> {
    const qb = this.ds.getRepository(Order).createQueryBuilder('o').where('o.userId = :userId', { userId });
    if (q.status) qb.andWhere('o.status = :status', { status: q.status });
    return this.summaries(qb, q.page, q.pageSize, false);
  }

  getOwn(userId: string, id: string): Promise<OrderDto> {
    return this.load({ id, userId }, false);
  }

  async cancel(userId: string, id: string): Promise<OrderDto> {
    let notice: Notice | undefined;
    await this.ds.transaction(async (m) => {
      const order = await this.lock(m, { id, userId });
      if (!customerCanCancel(order.status)) {
        throw conflict('CANNOT_CANCEL', 'Đơn hàng đã giao cho đơn vị vận chuyển hoặc đã kết thúc nên không thể hủy', { status: order.status });
      }
      notice = await this.applyTransition(m, order, 'cancelled', { note: 'Khách hàng đã hủy đơn' }, true);
    });
    this.sendMail(notice);
    return this.getOwn(userId, id);
  }

  // ---------- Thanh toán ----------

  /**
   * Ghi nhận đã nhận tiền (webhook ngân hàng, ZaloPay). Gọi lặp với cùng mã giao dịch là vô hại.
   */
  async confirmPayment(code: string, method: PaymentMethod, amount: number, ref: string): Promise<void> {
    let notice: Notice | undefined;
    await this.ds.transaction(async (m) => {
      const order = await m.createQueryBuilder(Order, 'o').setLock('pessimistic_write').where('o.code = :code', { code }).getOne();
      if (!order || order.paymentMethod !== method) throw notFound('ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng cho giao dịch này');
      if (order.paymentStatus !== 'unpaid') {
        if (order.paymentRef === ref) return;
        throw conflict('PAYMENT_ALREADY_RECORDED', 'Đơn đã ghi nhận giao dịch khác, cần đối soát');
      }
      if (order.total !== amount) throw badRequest('AMOUNT_MISMATCH', 'Số tiền không khớp với đơn hàng');
      // Tiền đến sau khi đơn đã hủy: ghi nhận để hoàn lại.
      const paymentStatus = order.status === 'cancelled' ? 'refund_pending' : 'paid';
      await m.update(Order, { id: order.id }, { paymentStatus, paymentRef: ref, paidAt: new Date() });
      if (order.status === 'pending') {
        order.paymentStatus = paymentStatus;
        notice = await this.applyTransition(m, order, 'processing', { note: 'Đã nhận thanh toán' }, false);
      }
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

  adminGet(id: string): Promise<OrderDto> {
    return this.load({ id }, true);
  }

  async customerOrders(userId: string, page: number, pageSize: number): Promise<Paginated<OrderSummaryDto>> {
    const qb = this.ds.getRepository(Order).createQueryBuilder('o').where('o.userId = :userId', { userId });
    return this.summaries(qb, page, pageSize, false);
  }

  async adminUpdateStatus(id: string, input: UpdateOrderStatusInput): Promise<OrderDto> {
    let notice: Notice | undefined;
    await this.ds.transaction(async (m) => {
      const order = await this.lock(m, { id });
      notice = await this.applyTransition(m, order, input.status, input, false);
    });
    this.sendMail(notice);
    return this.load({ id }, true);
  }

  /** Ghi nhận cửa hàng đã hoàn tiền: đơn hủy đã thu tiền, hoặc đơn đã giao bị trả lại. */
  async markRefunded(id: string): Promise<OrderDto> {
    await this.ds.transaction(async (m) => {
      const order = await this.lock(m, { id });
      const returnable = order.status === 'delivered' && order.paymentStatus === 'paid';
      if (order.paymentStatus !== 'refund_pending' && !returnable) {
        throw conflict('NOT_REFUNDABLE', 'Đơn này không có khoản tiền cần hoàn');
      }
      await m.update(Order, { id }, { paymentStatus: 'refunded' });
      await m.insert(OrderEvent, { orderId: id, status: order.status, title: 'Đã hoàn tiền', note: null });
      await this.notifications.create(m, order.userId, { title: 'Đã hoàn tiền', body: `Đơn ${order.code} đã được hoàn tiền.`, orderId: id });
    });
    return this.load({ id }, true);
  }

  async adminUpdateLocation(id: string, input: UpdateOrderLocationInput): Promise<OrderDto> {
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

  /** Chuyển trạng thái trong transaction: luật, hoàn kho, sự kiện tracking, thông báo. Trả thông tin để gửi mail sau commit. */
  private async applyTransition(
    m: EntityManager,
    order: Order,
    to: OrderStatus,
    input: { note?: string; location?: UpdateOrderStatusInput['location'] },
    byCustomer: boolean,
  ): Promise<Notice> {
    const destination =
      order.destLat !== null && order.destLng !== null ? { lat: order.destLat, lng: order.destLng, label: order.recipientAddress } : null;
    const plan = planTransition(order.status, to, input, destination);

    if (plan.restoreStock) {
      const items = await m.find(OrderItem, { where: { orderId: order.id } });
      for (const i of items) {
        if (i.variantId) {
          await m.query(`UPDATE "product_variants" SET "stock" = "stock" + $1 WHERE "id" = $2 AND "stock" IS NOT NULL`, [i.quantity, i.variantId]);
          await m.query(
            `INSERT INTO "inventory_logs" ("variantId", "orderId", "change")
             SELECT "id", $2, $3 FROM "product_variants" WHERE "id" = $1 AND "stock" IS NOT NULL`,
            [i.variantId, order.id, i.quantity],
          );
        }
      }
    }
    if (plan.restoreStock && order.voucherCode) {
      await m.query(`UPDATE "promotions" SET "usedCount" = GREATEST("usedCount" - 1, 0) WHERE "code" = $1`, [order.voucherCode]);
    }
    // Hủy đơn đã trả tiền thì chờ hoàn; giao xong đơn COD thì coi như đã thu tiền.
    const codCollected = to === 'delivered' && order.paymentMethod === 'cod';
    await m.update(Order, { id: order.id }, {
      ...(to === 'cancelled' && order.paymentStatus === 'paid' ? { paymentStatus: 'refund_pending' as const } : {}),
      ...(codCollected ? { paymentStatus: 'paid' as const, paidAt: new Date() } : {}),
      status: to,
      courierLat: plan.courier?.lat ?? null,
      courierLng: plan.courier?.lng ?? null,
      courierLabel: plan.courier?.label ?? null,
    });
    const loc = plan.eventLocation;
    await m.insert(OrderEvent, {
      orderId: order.id,
      status: to,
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
      await this.notifications.createForAdmins(m, { title: 'Khách đã hủy đơn', body: `${customer.fullName} đã hủy đơn ${order.code}.`, orderId: order.id });
    }
    return { email: customer.email, fullName: customer.fullName, code: order.code, orderId: order.id, ...n };
  }

  /** Khóa dòng mã giảm giá, kiểm tra còn dùng được rồi tăng lượt dùng. */
  private async useVoucher(m: EntityManager, code: string, subtotal: number): Promise<Promotion> {
    const p = await m.createQueryBuilder(Promotion, 'p').setLock('pessimistic_write').where('p.code = :code', { code }).getOne();
    const now = Date.now();
    if (!p || !p.active || p.startsAt.getTime() > now || p.endsAt.getTime() < now) {
      throw badRequest('VOUCHER_INVALID', 'Mã giảm giá không tồn tại hoặc đã hết hạn');
    }
    if (p.usageLimit !== null && p.usedCount >= p.usageLimit) throw badRequest('VOUCHER_INVALID', 'Mã giảm giá đã hết lượt dùng');
    if (subtotal < p.minOrderValue) {
      throw badRequest('VOUCHER_INVALID', `Mã này áp dụng cho đơn từ ${p.minOrderValue.toLocaleString('vi-VN')}đ`);
    }
    await m.increment(Promotion, { id: p.id }, 'usedCount', 1);
    return p;
  }

  private sendMail(n: Notice | undefined): void {
    if (n) void this.mail.sendOrderUpdate(n.email, n);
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

  private async load(where: { id: string; userId?: string }, withCustomer: boolean): Promise<OrderDto> {
    const order = await this.ds.getRepository(Order).findOne({
      where,
      relations: { items: true, events: true, ...(withCustomer ? { user: true } : {}) },
    });
    if (!order) throw notFound('ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng');
    return toOrderDto(order, await this.productImages(order.items), withCustomer);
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
    const images = await this.productImages(full.flatMap((o) => o.items));
    return paginated(ids.map((id) => toOrderSummaryDto(byId.get(id)!, images, withCustomer)), total, page, pageSize);
  }

  private async productImages(items: OrderItem[]): Promise<Map<string, string>> {
    const slugs = [...new Set(items.map((i) => i.productSlug))];
    if (!slugs.length) return new Map();
    const rows = await this.ds.getRepository(Product).find({ where: { slug: In(slugs) }, select: { id: true, slug: true, images: true } });
    return new Map(rows.flatMap((p) => (p.images[0] ? [[p.slug, p.images[0]] as const] : [])));
  }
}
