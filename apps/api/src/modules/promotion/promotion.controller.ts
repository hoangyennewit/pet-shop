import { Controller, Get } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator.js';
import { PromotionService } from './promotion.service.js';

@Controller('promotions')
export class PromotionController {
  constructor(private readonly promotions: PromotionService) {}

  @Public()
  @Get('active')
  findActive() {
    return this.promotions.findActive();
  }
}
