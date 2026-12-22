import { Controller, Get, Module } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { VoucherDto } from '@pet-shop/shared';
import { Public } from '../../common/auth.js';
import { Promotion } from '../../database/entities.js';

@Public()
@Controller('promotions')
export class PromotionController {
  constructor(@InjectRepository(Promotion) private readonly promotions: Repository<Promotion>) {}

  @Get('active')
  async active(): Promise<VoucherDto[]> {
    const rows = await this.promotions
      .createQueryBuilder('p')
      .where('p.active = true AND now() BETWEEN p.startsAt AND p.endsAt')
      .andWhere('(p.usageLimit IS NULL OR p.usedCount < p.usageLimit)')
      .orderBy('p.minOrderValue', 'ASC')
      .getMany();
    return rows.map((p) => ({
      code: p.code,
      name: p.name,
      type: p.type,
      value: p.value,
      maxDiscount: p.maxDiscount,
      minOrderValue: p.minOrderValue,
      endsAt: p.endsAt.toISOString(),
    }));
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Promotion])],
  controllers: [PromotionController],
})
export class PromotionModule {}
