import { Module } from '@nestjs/common';
import { PromotionController } from './promotion.controller.js';
import { PromotionRepository } from './promotion.repository.js';
import { PromotionService } from './promotion.service.js';

@Module({
  controllers: [PromotionController],
  providers: [PromotionRepository, PromotionService],
})
export class PromotionModule {}
