import { Body, Controller, Put } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UpsertDefaultAddressDto } from './dto/upsert-default-address.dto.js';
import * as orderActorInterface from '../order/interfaces/order-actor.interface.js';
import { UserAddressService } from './user-address.service.js';

@Controller('users/me/addresses')
export class UserAddressController {
  constructor(private readonly addresses: UserAddressService) {}

  /** PUT /v1/users/me/addresses/default, lưu địa chỉ giao hàng mặc định. */
  @Put('default')
  saveDefault(
    @CurrentUser() user: orderActorInterface.OrderActor,
    @Body() dto: UpsertDefaultAddressDto,
  ) {
    return this.addresses.upsertDefault(user.id, dto);
  }
}