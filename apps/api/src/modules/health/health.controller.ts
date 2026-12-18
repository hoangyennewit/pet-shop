import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Public } from '../../common/auth.js';
import { AppError } from '../../common/errors.js';

@Public()
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  @Get()
  async check() {
    try {
      await this.ds.query('SELECT 1');
    } catch {
      throw new AppError(503, 'DB_UNAVAILABLE', 'Cơ sở dữ liệu chưa sẵn sàng');
    }
    return { status: 'ok' };
  }
}
