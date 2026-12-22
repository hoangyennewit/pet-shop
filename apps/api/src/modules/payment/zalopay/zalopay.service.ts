import {
  BadGatewayException, BadRequestException, ConflictException, HttpException, Inject,
  Injectable, Logger, NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'node:crypto';
import { DataSource } from 'typeorm';
import { OrderActor } from '../../order/interfaces/index.js';
import { extractOrderCode } from '../../order/order-code.js';
import { PaymentMethod, PaymentStatus } from '../entities/payment.enums.js';
import { PaymentRepository } from '../payment.repository.js';
import { PaymentService } from '../payment.service.js';
import { ZaloPayCallbackDto } from './dto/zalopay-callback.dto.js';
import {
  ZaloPayCallbackData, ZaloPayCallbackResponse, ZaloPayPaymentLink, ZaloPaySyncResult,
} from './interfaces/index.js';
import { ZaloPayClient } from './zalopay.client.js';

/** Đơn ZaloPay mặc định hết hạn sau 15 phút. */
const ORDER_TTL_SECONDS = 15 * 60;

@Injectable()
export class ZaloPayService {
  private readonly logger = new Logger(ZaloPayService.name);

  constructor(
    @Inject(DataSource) private readonly dataSource: DataSource,
    @Inject(PaymentRepository) private readonly repo: PaymentRepository,
    @Inject(PaymentService) private readonly payments: PaymentService,
    @Inject(ZaloPayClient) private readonly client: ZaloPayClient,
    @Inject(ConfigService) private readonly config: ConfigService,
  ) {}

  // ---------------------------------------------------------------------------
  // 1. Tạo thanh toán ZaloPay cho một đơn đã đặt, trả về link để chuyển trang
  // ---------------------------------------------------------------------------
  async createPayment(orderId: string, actor: OrderActor): Promise<ZaloPayPaymentLink> {
    const payment = await this.findOwnedPayment(orderId, actor);
    if (payment.orderStatus !== 'pending') {
      throw new ConflictException('Đơn hàng không còn ở trạng thái chờ xác nhận');
    }
    if (payment.status !== PaymentStatus.PENDING) {
      throw new ConflictException('Đơn này không còn ở trạng thái chờ thanh toán');
    }

    // Mỗi lần bấm thanh toán lại tạo mã mới, vì ZaloPay không cho dùng lại app_trans_id
    const appTransId = this.buildAppTransId(payment.orderCode);
    const result = await this.client.createOrder({
      appTransId,
      appUser: payment.userId,
      amount: Math.round(payment.amount),
      description: `PawJoy - Thanh toan don hang ${payment.orderCode}`,
      embedData: { redirecturl: this.redirectUrl(payment.orderId) },
    });
    if (result.return_code !== 1 || !result.order_url) {
      this.logger.warn(`ZaloPay từ chối tạo đơn ${payment.orderCode}: ${result.sub_return_message ?? result.return_message}`);
      throw new BadGatewayException(
        `ZaloPay không tạo được giao dịch: ${result.sub_return_message ?? result.return_message}`,
      );
    }

    // Chỉ lưu mã sau khi ZaloPay đã chấp nhận
    await this.repo.setTransactionId(this.dataSource.manager, payment.id, appTransId);
    return { orderUrl: result.order_url, appTransId, expiresInSeconds: ORDER_TTL_SECONDS };
  }

  // ---------------------------------------------------------------------------
  // 2. Callback: ZaloPay báo đã nhận tiền (bảo vệ bằng chữ ký MAC, không cần đăng nhập)
  // ---------------------------------------------------------------------------
  async handleCallback(dto: ZaloPayCallbackDto): Promise<ZaloPayCallbackResponse> {
    // Chữ ký sai chỉ bị từ chối, tuyệt đối không đổi trạng thái thanh toán
    let validMac = false;
    try {
      validMac = this.client.verifyCallbackMac(dto.data, dto.mac);
    } catch (err) {
      this.logger.error('Không thể xác minh MAC ZaloPay', err instanceof Error ? err.message : undefined);
      return { return_code: 0, return_message: 'config error' };
    }
    if (!validMac) {
      this.logger.warn('Callback ZaloPay có chữ ký không hợp lệ');
      return { return_code: -1, return_message: 'mac not equal' };
    }

    let data: ZaloPayCallbackData;
    try {
      data = JSON.parse(dto.data) as ZaloPayCallbackData;
    } catch {
      return { return_code: -1, return_message: 'invalid data' };
    }
    if (Number(data.app_id) !== this.client.getAppId()) {
      return { return_code: -1, return_message: 'app_id not match' };
    }

    const orderCode = extractOrderCode(data.app_trans_id);
    if (!orderCode) return { return_code: -1, return_message: 'order code not found' };

    try {
      await this.payments.confirmPaid({
        method: PaymentMethod.ZALOPAY,
        orderCode,
        transactionId: data.app_trans_id,
        amount: Number(data.amount),
        raw: { ...data },
      });
      return { return_code: 1, return_message: 'success' };
    } catch (err) {
      // Đơn đã thanh toán bằng giao dịch khác hoặc đã đóng: không cần ZaloPay gọi lại
      if (err instanceof ConflictException) {
        this.logger.warn(`Callback ZaloPay cần đối soát: ${data.app_trans_id}: ${err.message}`);
        return { return_code: 2, return_message: err.message };
      }
      if (err instanceof HttpException) {
        this.logger.error(`Callback ZaloPay bị từ chối: ${data.app_trans_id}: ${err.message}`);
        return { return_code: -1, return_message: err.message };
      }
      this.logger.error('Lỗi khi xử lý callback ZaloPay', err instanceof Error ? err.stack : undefined);
      return { return_code: 0, return_message: 'internal error' }; // ZaloPay sẽ gọi lại
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Đồng bộ: hỏi ZaloPay trạng thái thật (dùng khi callback chưa tới, ví dụ chạy localhost)
  // ---------------------------------------------------------------------------
  async syncPayment(orderId: string, actor: OrderActor): Promise<ZaloPaySyncResult> {
    const payment = await this.findOwnedPayment(orderId, actor);
    if (payment.status === PaymentStatus.PAID) return { orderId, status: 'PAID' };
    if (!payment.transactionId) return { orderId, status: 'PENDING' }; // chưa tạo giao dịch ZaloPay

    // Không tin tham số trên URL trả về: luôn hỏi lại ZaloPay
    const result = await this.client.queryOrder(payment.transactionId);
    if (result.return_code === 1) {
      await this.payments.confirmPaid({
        method: PaymentMethod.ZALOPAY,
        orderCode: payment.orderCode,
        transactionId: payment.transactionId,
        amount: Number(result.amount),
        raw: { ...result },
      });
      return { orderId, status: 'PAID' };
    }
    if (result.return_code === 3 || result.is_processing) return { orderId, status: 'PENDING' };
    // Thất bại hoặc hủy: giữ PENDING trong database để khách có thể thanh toán lại
    return { orderId, status: 'FAILED' };
  }

  // ---------------------------------------------------------------------------
  // Hàm phụ
  // ---------------------------------------------------------------------------
  private async findOwnedPayment(orderId: string, actor: OrderActor) {
    const payment = await this.repo.findLatestByOrderId(this.dataSource.manager, orderId);
    if (!payment || (!['admin', 'staff'].includes(actor.role) && payment.userId !== actor.id)) {
      throw new NotFoundException('Không tìm thấy thông tin thanh toán');
    }
    if (payment.method !== PaymentMethod.ZALOPAY) {
      throw new BadRequestException('Đơn này không thanh toán bằng ZaloPay');
    }
    return payment;
  }

  /** Dạng yymmdd_<mã đơn>_<4 ký tự ngẫu nhiên>; yymmdd tính theo giờ Việt Nam (GMT+7). */
  private buildAppTransId(orderCode: string) {
    const vn = new Date(Date.now() + 7 * 60 * 60 * 1000);
    const yymmdd =
      String(vn.getUTCFullYear()).slice(-2) +
      String(vn.getUTCMonth() + 1).padStart(2, '0') +
      String(vn.getUTCDate()).padStart(2, '0');
    return `${yymmdd}_${orderCode}_${randomBytes(2).toString('hex')}`;
  }

  /** Trang frontend người dùng quay về sau khi thanh toán: <ZALOPAY_REDIRECT_URL>/<orderId>. */
  private redirectUrl(orderId: string) {
    const base = this.config.get<string>('ZALOPAY_REDIRECT_URL') ?? 'http://localhost:3000/checkout/result';
    return `${base.replace(/\/$/, '')}/${orderId}`;
  }
}