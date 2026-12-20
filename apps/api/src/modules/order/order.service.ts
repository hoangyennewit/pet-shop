import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Payment } from '../payment/entities/payment.entity.js';
import { PaymentStatus } from '../payment/entities/payment.enums.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';
import { OrderItem } from './entities/order-items.entity.js';
import { OrderStatusHistory } from './entities/order_status_histories.js';
import { OrderStatus } from './entities/order-status.enum.js';
import { Order } from './entities/order.entity.js';
import { generateOrderCode } from './order-code.js';
import { assertPromotionUsable, calcDiscount, calcShippingFeeFromConfig } from './order-pricing.js';
import { ORDER_TRANSITIONS } from './order-transitions.js';
import { CartLine, OrderActor, OrderStatusView } from './interfaces/index.js';
import { OrderRepository } from './order.repository.js';

@Injectable()
export class OrderService {
  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
    private readonly repo: OrderRepository,
  ) {}

  // ---------------------------------------------------------------------------
  // 1. Tạo đơn hàng từ các sản phẩm đã chọn trong giỏ
  // ---------------------------------------------------------------------------
  createOrder(userId: string, dto: CreateOrderDto): Promise<Order> {
    return this.dataSource.transaction(async (em) => {
      const { cartId, lines } = await this.loadSelectedLines(em, userId);
      await this.assertStockAvailable(em, lines);

      // Giá lấy từ database, không tin dữ liệu client
      const subtotal = lines.reduce((sum, l) => sum + Number(l.price) * l.quantity, 0);
      const shippingFee = calcShippingFeeFromConfig(subtotal, this.config);
      const { promotionId, discount } = await this.applyPromotion(
        em, dto.promotionCode, subtotal, shippingFee,
      );
      const total = Math.max(0, subtotal + shippingFee - discount);

      const order = await em.save(
        Order,
        em.create(Order, {
          orderCode: generateOrderCode(),
          userId,
          promotionId,
          shippingAddress: dto.shippingAddress,
          subtotal,
          shippingFee,
          discountAmount: discount,
          totalAmount: total,
          status: OrderStatus.PENDING,
          note: dto.note ?? null,
          items: lines.map((l) => this.toOrderItem(em, l)),
        }),
      );

      await this.reserveStock(em, lines, order, userId);
      await em.save(
        Payment,
        em.create(Payment, {
          orderId: order.id,
          method: dto.paymentMethod,
          amount: total,
          status: PaymentStatus.PENDING,
        }),
      );
      await this.addHistory(em, order.id, userId, null, OrderStatus.PENDING, 'Khách đặt hàng');
      await this.repo.clearSelectedCartItems(em, cartId);

      return em.findOneOrFail(Order, {
        where: { id: order.id },
        relations: { items: true, payments: true },
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 2. Xem trạng thái đơn hàng (kèm lịch sử chuyển trạng thái)
  // ---------------------------------------------------------------------------
  async getStatus(orderId: string, actor: OrderActor): Promise<OrderStatusView> {
    const order = await this.orders.findOne({ where: { id: orderId } });
    this.assertCanView(order, actor);
    return this.buildStatusView(this.orders.manager, order, actor);
  }

  // ---------------------------------------------------------------------------
  // 3. Cập nhật trạng thái đơn hàng
  // ---------------------------------------------------------------------------
  updateStatus(
    orderId: string,
    dto: UpdateOrderStatusDto,
    actor: OrderActor,
  ): Promise<OrderStatusView> {
    return this.dataSource.transaction(async (em) => {
      const order = await em.findOne(Order, {
        where: { id: orderId },
        lock: { mode: 'pessimistic_write' },
      });
      this.assertCanView(order, actor);

      const from = order.status;
      const to = dto.status;
      const isCustomer = actor.role === 'CUSTOMER';

      if (from === to) throw new BadRequestException('Đơn hàng đã ở trạng thái này');
      if (isCustomer && !(to === OrderStatus.CANCELLED && from === OrderStatus.PENDING)) {
        throw new ForbiddenException('Bạn chỉ có thể hủy đơn khi đơn chưa được xác nhận');
      }
      if (!ORDER_TRANSITIONS[from].includes(to)) {
        throw new BadRequestException(`Không thể chuyển đơn từ ${from} sang ${to}`);
      }

      let reason = dto.note?.trim() || null;
      if (to === OrderStatus.CANCELLED) {
        if (!reason && isCustomer) reason = 'Khách hàng hủy đơn';
        if (!reason) throw new BadRequestException('Cần nhập lý do hủy đơn');
        order.cancelReason = reason;
      }

      await this.applySideEffects(em, order, to, actor);

      order.status = to;
      await em.save(Order, order);
      await this.addHistory(em, order.id, actor.id, from, to, reason);

      return this.buildStatusView(em, order, actor);
    });
  }

  // ---------------------------------------------------------------------------
  // 4. Xác nhận đơn sau khi nhận được thanh toán (do PaymentService gọi)
  // ---------------------------------------------------------------------------
  confirmAfterPayment(orderId: string): Promise<void> {
    return this.dataSource.transaction(async (em) => {
      const order = await em.findOne(Order, {
        where: { id: orderId },
        lock: { mode: 'pessimistic_write' },
      });
      // Đơn đã được xử lý tiếp hoặc đã hủy thì bỏ qua (an toàn khi webhook gửi lặp)
      if (!order || order.status !== OrderStatus.PENDING) return;

      order.status = OrderStatus.CONFIRMED;
      await em.save(Order, order);
      await this.addHistory(
        em, order.id, null, OrderStatus.PENDING, OrderStatus.CONFIRMED, 'Đã nhận thanh toán',
      );
    });
  }

  // ---------------------------------------------------------------------------
  // Các bước nhỏ của createOrder
  // ---------------------------------------------------------------------------
  private async loadSelectedLines(em: EntityManager, userId: string) {
    // Khóa giỏ: bấm "Đặt hàng" hai lần thì lần hai thấy giỏ đã trống
    const cartId = await this.repo.lockCart(em, userId);
    if (!cartId) throw new BadRequestException('Giỏ hàng đang trống');

    const lines = await this.repo.findSelectedCartLines(em, cartId);
    if (lines.length === 0) throw new BadRequestException('Chưa chọn sản phẩm nào để đặt hàng');

    for (const line of lines) {
      if (!line.variantActive || line.productStatus !== 'ACTIVE') {
        throw new BadRequestException(`"${line.productName}" hiện không còn bán`);
      }
    }
    return { cartId, lines };
  }

  private async assertStockAvailable(em: EntityManager, lines: CartLine[]) {
    const stock = await this.repo.lockInventories(em, lines.map((l) => l.variantId));
    for (const line of lines) {
      const inv = stock.get(line.variantId);
      const available = inv ? inv.onHand - inv.reserved : 0;
      if (available < line.quantity) {
        const label = `"${line.productName} (${line.variantName})"`;
        throw new ConflictException(
          available <= 0 ? `${label} đã hết hàng` : `${label} chỉ còn ${available} sản phẩm`,
        );
      }
    }
  }

  private async applyPromotion(
    em: EntityManager,
    code: string | undefined,
    subtotal: number,
    shippingFee: number,
  ) {
    if (!code) return { promotionId: null, discount: 0 };
    const promo = assertPromotionUsable(
      await this.repo.findPromotionForUpdate(em, code),
      subtotal,
    );
    await this.repo.increasePromotionUsage(em, promo.id);
    return { promotionId: promo.id, discount: calcDiscount(promo, subtotal, shippingFee) };
  }

  private async reserveStock(em: EntityManager, lines: CartLine[], order: Order, actorId: string) {
    for (const line of lines) {
      await this.repo.reserveStock(em, line.variantId, line.quantity);
      await this.repo.logInventory(em, {
        variantId: line.variantId,
        actorId,
        type: 'RESERVE',
        change: -line.quantity,
        orderId: order.id,
        note: `Giữ hàng cho đơn ${order.orderCode}`,
      });
    }
  }

  private toOrderItem(em: EntityManager, l: CartLine) {
    return em.create(OrderItem, {
      variantId: l.variantId,
      productName: l.productName,
      variantName: l.variantName,
      sku: l.sku,
      thumbnailUrl: l.thumbnailUrl,
      unitPrice: Number(l.price),
      quantity: l.quantity,
      totalPrice: Number(l.price) * l.quantity,
    });
  }

  // ---------------------------------------------------------------------------
  // Hệ quả của từng trạng thái lên tồn kho, mã giảm giá và thanh toán
  // ---------------------------------------------------------------------------
  private async applySideEffects(
    em: EntityManager,
    order: Order,
    to: OrderStatus,
    actor: OrderActor,
  ) {
    const items = await this.repo.findOrderItems(em, order.id);
    const log = (variantId: string, type: 'DEDUCT' | 'RELEASE', change: number, note: string) =>
      this.repo.logInventory(em, {
        variantId, actorId: actor.id, type, change, orderId: order.id,
        note: `${note} ${order.orderCode}`,
      });

    switch (to) {
      case OrderStatus.SHIPPING:
        await this.repo.lockInventories(em, items.map((i) => i.variantId));
        for (const i of items) {
          await this.repo.deductStock(em, i.variantId, i.quantity);
          await log(i.variantId, 'DEDUCT', -i.quantity, 'Xuất kho giao hàng');
        }
        break;

      case OrderStatus.CANCELLED:
        await this.repo.lockInventories(em, items.map((i) => i.variantId));
        for (const i of items) {
          await this.repo.releaseStock(em, i.variantId, i.quantity);
          await log(i.variantId, 'RELEASE', i.quantity, 'Hủy đơn, nhả hàng giữ');
        }
        if (order.promotionId) await this.repo.decreasePromotionUsage(em, order.promotionId);
        await this.repo.failPendingPayments(em, order.id);
        break;

      case OrderStatus.DELIVERED:
        await this.repo.markCodPaid(em, order.id);
        for (const i of items) await this.repo.increaseSoldCount(em, i.variantId, i.quantity);
        break;

      case OrderStatus.REFUNDED:
        // Hàng trả về nhập lại kho bằng thao tác điều chỉnh kho riêng
        await this.repo.markPaymentsRefunded(em, order.id);
        break;

      default:
        break;
    }
  }

  // ---------------------------------------------------------------------------
  // Hàm phụ
  // ---------------------------------------------------------------------------
  private addHistory(
    em: EntityManager,
    orderId: string,
    changedBy: string | null,
    from: OrderStatus | null,
    to: OrderStatus,
    note: string | null,
  ) {
    return em.save(
      OrderStatusHistory,
      em.create(OrderStatusHistory, { orderId, changedBy, fromStatus: from, toStatus: to, note }),
    );
  }

  private assertCanView(order: Order | null, actor: OrderActor): asserts order is Order {
    // Khách xem đơn của người khác cũng nhận 404 để không lộ đơn có tồn tại
    if (!order || (actor.role === 'CUSTOMER' && order.userId !== actor.id)) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }
  }

  private async buildStatusView(
    em: EntityManager,
    order: Order,
    actor: OrderActor,
  ): Promise<OrderStatusView> {
    const [history, payment] = await Promise.all([
      em.find(OrderStatusHistory, { where: { orderId: order.id }, order: { createdAt: 'ASC' } }),
      em.findOne(Payment, { where: { orderId: order.id }, order: { createdAt: 'DESC' } }),
    ]);
    const allowedNext =
      actor.role === 'CUSTOMER'
        ? order.status === OrderStatus.PENDING ? [OrderStatus.CANCELLED] : []
        : [...ORDER_TRANSITIONS[order.status]];

    return {
      orderId: order.id,
      orderCode: order.orderCode,
      status: order.status,
      paymentStatus: payment?.status ?? null,
      allowedNext,
      history: history.map((h) => ({
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        note: h.note,
        changedBy: h.changedBy,
        createdAt: h.createdAt,
      })),
    };
  }
}