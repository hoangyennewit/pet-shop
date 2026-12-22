import { Body, Controller, Put } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { SyncCartDto } from './dto/sync-cart.dto.js';
import { CartService } from './cart.service.js';

@Controller('cart')
export class CartController {
  constructor(private readonly carts: CartService) {}

  @Put()
  sync(@CurrentUser() user: AuthenticatedUser, @Body() dto: SyncCartDto) {
    return this.carts.syncForUser(user.id, dto);
  }
}