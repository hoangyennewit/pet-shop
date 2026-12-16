import { Body, Controller, Get, Post } from '@nestjs/common';
import { PricingService } from './pricing.service.js';
import type { QuoteRequestDto, ShippingCarrierId } from './pricing.types.js';

@Controller('pricing')
export class PricingController {
  constructor(private readonly pricingService: PricingService) {}

  @Get('config')
  getConfig() {
    return this.pricingService.getConfig();
  }

  @Post('quote-products')
  quoteProducts(
    @Body()
    body: {
      productIds?: string[];
      voucherCode?: string | null;
      shippingZoneId?: string | null;
      carrier?: ShippingCarrierId;
    },
  ) {
    return this.pricingService.quoteProducts(body ?? {});
  }

  @Post('quote-cart')
  quoteCart(@Body() body: QuoteRequestDto) {
    return this.pricingService.calculateQuote(body ?? { items: [] });
  }

  @Post('orders')
  createOrder(@Body() body: QuoteRequestDto) {
    return this.pricingService.createVerifiedOrder(body ?? { items: [] });
  }

  @Get('orders')
  listOrders() {
    return this.pricingService.listOrders();
  }
}
