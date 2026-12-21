import { BadGatewayException, Inject, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  ZaloPayCreateOrderInput, ZaloPayCreateOrderResult, ZaloPayQueryResult,
} from './interfaces/index.js';

/** Gọi API ZaloPay và tạo/kiểm tra chữ ký MAC (HMAC-SHA256). */
@Injectable()
export class ZaloPayClient {
  constructor(@Inject(ConfigService) private readonly config: ConfigService) {}

  /** POST /v2/create, key1 ký yêu cầu. */
  createOrder(input: ZaloPayCreateOrderInput): Promise<ZaloPayCreateOrderResult> {
    const appId = this.appId();
    const appTime = Date.now();
    const item = JSON.stringify(input.items ?? []);
    const embedData = JSON.stringify(input.embedData);

    const body: Record<string, string | number> = {
      app_id: appId,
      app_trans_id: input.appTransId,
      app_user: input.appUser,
      app_time: appTime,
      amount: input.amount,
      item,
      embed_data: embedData,
      description: input.description,
      bank_code: this.config.get<string>('ZALOPAY_BANK_CODE') ?? 'zalopayapp',
    };
    const callbackUrl = this.config.get<string>('ZALOPAY_CALLBACK_URL');
    if (callbackUrl) body.callback_url = callbackUrl;

    body.mac = this.sign(
      this.key('ZALOPAY_KEY1'),
      [appId, input.appTransId, input.appUser, input.amount, appTime, embedData, item].join('|'),
    );
    return this.post<ZaloPayCreateOrderResult>('/create', body);
  }

  /** POST /v2/query, hỏi trạng thái thật của một giao dịch. */
  queryOrder(appTransId: string): Promise<ZaloPayQueryResult> {
    const appId = this.appId();
    const key1 = this.key('ZALOPAY_KEY1');
    return this.post<ZaloPayQueryResult>('/query', {
      app_id: appId,
      app_trans_id: appTransId,
      mac: this.sign(key1, `${appId}|${appTransId}|${key1}`),
    });
  }

  /** Kiểm tra chữ ký callback: HMAC-SHA256 của chuỗi `data` bằng key2. */
  verifyCallbackMac(data: string, mac: string): boolean {
    const expected = Buffer.from(this.sign(this.key('ZALOPAY_KEY2'), data));
    const received = Buffer.from(mac);
    return expected.length === received.length && timingSafeEqual(expected, received);
  }

  getAppId() {
    return this.appId();
  }

  private sign(key: string, data: string) {
    return createHmac('sha256', key).update(data).digest('hex');
  }

  private async post<T>(path: string, body: Record<string, string | number>): Promise<T> {
    // Chấp nhận cả dạng .../v2 lẫn .../v2/create (copy từ mẫu của dự án khác)
    const endpoint = (this.config.get<string>('ZALOPAY_ENDPOINT') ?? 'https://sb-openapi.zalopay.vn/v2')
      .replace(/\/+$/, '')
      .replace(/\/(create|query)$/, '');
    try {
      const res = await fetch(`${endpoint}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(Object.entries(body).map(([k, v]) => [k, String(v)])),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    } catch (err) {
      throw new BadGatewayException(
        `Không kết nối được ZaloPay: ${err instanceof Error ? err.message : 'lỗi không xác định'}`,
      );
    }
  }

  private appId() {
    return Number(this.key('ZALOPAY_APP_ID'));
  }

  private key(name: string) {
    const value = this.config.get<string>(name);
    if (!value) throw new ServiceUnavailableException(`Chưa cấu hình ${name}`);
    return value;
  }
}