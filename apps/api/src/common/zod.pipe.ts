import type { PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';
import { badRequest } from './errors.js';

/** Kiểm tra dữ liệu vào bằng schema Zod; lỗi → 400 VALIDATION_FAILED với details = [{path, message}]. */
export class ZodPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value ?? {});
    if (!result.success) {
      const details = result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
      throw badRequest('VALIDATION_FAILED', 'Dữ liệu không hợp lệ', details);
    }
    return result.data;
  }
}

/** Dùng: @Body(zod(schema)) / @Query(zod(schema)) / @Param('id', zod(uuidSchema)). */
export const zod = <T>(schema: ZodType<T>): ZodPipe<T> => new ZodPipe(schema);
