import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Repository } from 'typeorm';
import type { BankWebhookInput, PaymentInfoDto, ZalopayCallbackInput } from '@pet-shop/shared';
import { AppError, badRequest, conflict, notFound, unauthorized } from '../../common/errors.js';
import { getEnv } from '../../config/env.js';
import { Order } from '../../database/entities.js';
import { OrderService } from '../order/order.service.js';

const unavailable = () => new AppError(503, 'ZALOPAY_UNAVAILABLE', 'Cửa hàng chưa bật thanh toán ZaloPay');
const sign = (key: string, data: string) => createHmac('sha256', key).update(data).digest('hex');
const safeEqual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Lấy mã đơn (DHyyyymmdd-nnnn) từ nội dung chuyển khoản; ngân hàng hay bỏ dấu gạch. */
export function extractOrderCode(text: string): string | null {
  const match = /DH(\d{8})-?(\d{4,})/i.exec(text);
  return match ? `DH${match[1]}-${match[2]}` : null;
}

interface ZalopayResult {
  return_code: number;
  return_message?: string;
  sub_return_message?: string;
  order_url?: string;
  amount?: number;
  is_processing?: boolean;
}

@Injectable()
export class PaymentService {
  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @Inject(OrderService) private readonly orderService: OrderService,
  ) {}

  async info(userId: string, orderId: string): Promise<PaymentInfoDto> {
    const order = await this.own(userId, orderId);
    const { bank, zalopay } = getEnv();
    const payable = order.paymentStatus === 'unpaid' && order.status !== 'cancelled';
    let qr: PaymentInfoDto['qr'] = null;
    if (payable && bank && order.paymentMethod === 'bank_transfer') {
      const query = new URLSearchParams({ amount: String(order.total), addInfo: order.code, accountName: bank.accountName });
      qr = {
        url: `https://img.vietqr.io/image/${encodeURIComponent(bank.id)}-${encodeURIComponent(bank.accountNo)}-compact2.png?${query}`,
        bankId: bank.id,
        accountNo: bank.accountNo,
        accountName: bank.accountName,
        content: order.code,
      };
    }
    return { orderId, method: order.paymentMethod, status: order.paymentStatus, amount: order.total, qr, zalopayEnabled: zalopay !== null };
  }

  async confirmBankTransfer(secret: string, input: BankWebhookInput): Promise<void> {
    const expected = getEnv().paymentWebhookSecret;
    if (!expected || !safeEqual(secret, expected)) throw unauthorized('UNAUTHORIZED', 'Sai khóa webhook');
    const code = extractOrderCode(input.transferContent);
    if (!code) throw badRequest('ORDER_CODE_MISSING', 'Nội dung chuyển khoản không chứa mã đơn hàng');
    await this.orderService.confirmPayment(code, 'bank_transfer', input.amount, input.transactionId);
  }

  async createZalopay(userId: string, orderId: string): Promise<{ payUrl: string }> {
    const cfg = getEnv().zalopay;
    if (!cfg) throw unavailable();
    const order = await this.own(userId, orderId);
    if (order.paymentMethod !== 'zalopay' || order.paymentStatus !== 'unpaid' || order.status === 'cancelled') {
      throw conflict('NOT_PAYABLE', 'Đơn này không còn chờ thanh toán ZaloPay');
    }
    // ZaloPay không cho dùng lại mã giao dịch; yymmdd tính theo giờ Việt Nam.
    const yymmdd = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(2, 10).replaceAll('-', '');
    const appTransId = `${yymmdd}_${order.code}_${randomBytes(3).toString('hex')}`;
    const appTime = Date.now();
    const item = '[]';
    const embedData = JSON.stringify({ redirecturl: `${getEnv().webOrigin}/checkout/result/${order.id}` });
    const body: Record<string, string> = {
      app_id: String(cfg.appId),
      app_trans_id: appTransId,
      app_user: userId,
      app_time: String(appTime),
      amount: String(order.total),
      item,
      embed_data: embedData,
      description: `PawJoy - Thanh toan don hang ${order.code}`,
      bank_code: '',
      mac: sign(cfg.key1, [cfg.appId, appTransId, userId, order.total, appTime, embedData, item].join('|')),
    };
    if (cfg.callbackUrl) body.callback_url = cfg.callbackUrl;
    const result = await this.zalopayPost('/create', body);
    if (result.return_code !== 1 || !result.order_url) {
      throw new AppError(502, 'ZALOPAY_ERROR', `ZaloPay không tạo được giao dịch: ${result.sub_return_message ?? result.return_message}`);
    }
    await this.orders.update({ id: order.id }, { paymentRef: appTransId });
    return { payUrl: result.order_url };
  }

  /** Hỏi ZaloPay trạng thái thật: dùng khi callback không tới được (chạy localhost). */
  async syncZalopay(userId: string, orderId: string): Promise<PaymentInfoDto> {
    const cfg = getEnv().zalopay;
    if (!cfg) throw unavailable();
    const order = await this.own(userId, orderId);
    if (order.paymentMethod === 'zalopay' && order.paymentStatus === 'unpaid' && order.paymentRef) {
      const result = await this.zalopayPost('/query', {
        app_id: String(cfg.appId),
        app_trans_id: order.paymentRef,
        mac: sign(cfg.key1, `${cfg.appId}|${order.paymentRef}|${cfg.key1}`),
      });
      if (result.return_code === 1) {
        await this.orderService.confirmPayment(order.code, 'zalopay', Number(result.amount), order.paymentRef);
      }
    }
    return this.info(userId, orderId);
  }

  async zalopayCallback(input: ZalopayCallbackInput): Promise<{ return_code: number; return_message: string }> {
    const cfg = getEnv().zalopay;
    if (!cfg || !safeEqual(sign(cfg.key2, input.data), input.mac)) return { return_code: -1, return_message: 'mac not equal' };
    try {
      const data = JSON.parse(input.data) as { app_id: number; app_trans_id: string; amount: number };
      const code = extractOrderCode(data.app_trans_id);
      if (Number(data.app_id) !== cfg.appId || !code) return { return_code: -1, return_message: 'invalid data' };
      await this.orderService.confirmPayment(code, 'zalopay', Number(data.amount), data.app_trans_id);
      return { return_code: 1, return_message: 'success' };
    } catch (err) {
      if (err instanceof AppError) return { return_code: err.getStatus() === 409 ? 2 : -1, return_message: err.message };
      return { return_code: 0, return_message: 'internal error' }; // ZaloPay sẽ gọi lại
    }
  }

  private async own(userId: string, id: string): Promise<Order> {
    const order = await this.orders.findOne({ where: { id, userId } });
    if (!order) throw notFound('ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng');
    return order;
  }

  private async zalopayPost(path: string, body: Record<string, string>): Promise<ZalopayResult> {
    try {
      const res = await fetch(`${getEnv().zalopay!.endpoint}${path}`, {
        method: 'POST',
        body: new URLSearchParams(body),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as ZalopayResult;
    } catch {
      throw new AppError(502, 'ZALOPAY_ERROR', 'Không kết nối được ZaloPay');
    }
  }
}
