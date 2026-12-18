import { ArgumentsHost, Catch, HttpException, Logger, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import type { ApiError } from '@pet-shop/shared';

const DEFAULTS: Record<number, { code: string; message: string }> = {
  400: { code: 'BAD_REQUEST', message: 'Yêu cầu không hợp lệ' },
  401: { code: 'UNAUTHORIZED', message: 'Vui lòng đăng nhập để tiếp tục' },
  403: { code: 'FORBIDDEN', message: 'Bạn không có quyền thực hiện thao tác này' },
  404: { code: 'NOT_FOUND', message: 'Không tìm thấy tài nguyên' },
  405: { code: 'METHOD_NOT_ALLOWED', message: 'Phương thức không được hỗ trợ' },
  413: { code: 'PAYLOAD_TOO_LARGE', message: 'Dữ liệu gửi lên quá lớn' },
  415: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Định dạng dữ liệu không được hỗ trợ' },
  429: { code: 'TOO_MANY_REQUESTS', message: 'Bạn thao tác quá nhanh, vui lòng thử lại sau' },
};

/** Chuẩn hóa mọi lỗi thành ApiError; lỗi không lường trước chỉ ghi log, không lộ chi tiết cho client. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exception');

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    let body: ApiError;

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const raw = exception.getResponse();
      const fallback = DEFAULTS[status] ?? { code: 'ERROR', message: 'Đã xảy ra lỗi' };
      // Chỉ tin body do AppError tạo (có code + statusCode); lỗi HttpException khác dùng thông điệp chuẩn.
      if (typeof raw === 'object' && raw !== null && 'code' in raw && 'statusCode' in raw) {
        body = raw as ApiError;
      } else {
        body = { statusCode: status, ...fallback };
      }
    } else {
      const status = httpStatusOf(exception);
      if (status && status >= 400 && status < 500) {
        const fallback = DEFAULTS[status] ?? DEFAULTS[400];
        body = { statusCode: status, ...fallback };
      } else {
        this.logger.error(exception instanceof Error ? exception.stack ?? exception.message : String(exception));
        body = { statusCode: 500, code: 'INTERNAL_ERROR', message: 'Hệ thống đang gặp sự cố, vui lòng thử lại sau' };
      }
    }
    res.status(body.statusCode).json(body);
  }
}

/** Lỗi của body-parser (JSON hỏng, body quá lớn) mang thuộc tính status 4xx. */
function httpStatusOf(e: unknown): number | undefined {
  if (typeof e === 'object' && e !== null) {
    const s = (e as { status?: unknown; statusCode?: unknown }).status ?? (e as { statusCode?: unknown }).statusCode;
    if (typeof s === 'number') return s;
  }
  return undefined;
}
