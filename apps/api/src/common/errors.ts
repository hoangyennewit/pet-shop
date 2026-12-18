import { HttpException } from '@nestjs/common';
import type { ApiError } from '@pet-shop/shared';

/** Lỗi nghiệp vụ có mã máy đọc được, được filter toàn cục chuyển thành ApiError. */
export class AppError extends HttpException {
  constructor(
    statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    const body: ApiError = { statusCode, code, message, ...(details === undefined ? {} : { details }) };
    super(body, statusCode);
  }
}

export const notFound = (code: string, message: string) => new AppError(404, code, message);
export const badRequest = (code: string, message: string, details?: unknown) => new AppError(400, code, message, details);
export const conflict = (code: string, message: string, details?: unknown) => new AppError(409, code, message, details);
export const forbidden = (code: string, message: string) => new AppError(403, code, message);
export const unauthorized = (code: string, message: string) => new AppError(401, code, message);
export const tooMany = (code: string, message: string, details?: unknown) => new AppError(429, code, message, details);
