import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Patch, Post } from '@nestjs/common';
import { addressSchema, updateAddressSchema, type AddressDto, type AddressParsed, type UpdateAddressInput } from '@pet-shop/shared';
import { z } from 'zod';
import { CurrentUser, type AuthUser } from '../../common/auth.js';
import { zod } from '../../common/zod.pipe.js';
import { AddressService } from './address.service.js';

const uuid = z.string().uuid();

@Controller('users/me/addresses')
export class AddressController {
  constructor(@Inject(AddressService) private readonly service: AddressService) {}

  @Get()
  list(@CurrentUser() user: AuthUser): Promise<AddressDto[]> {
    return this.service.list(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body(zod(addressSchema)) body: AddressParsed): Promise<AddressDto> {
    return this.service.create(user.id, body);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', zod(uuid)) id: string,
    @Body(zod(updateAddressSchema)) body: UpdateAddressInput,
  ): Promise<AddressDto> {
    return this.service.update(user.id, id, body);
  }

  @Post(':id/default')
  @HttpCode(200)
  setDefault(@CurrentUser() user: AuthUser, @Param('id', zod(uuid)) id: string): Promise<AddressDto> {
    return this.service.setDefault(user.id, id);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentUser() user: AuthUser, @Param('id', zod(uuid)) id: string): Promise<void> {
    await this.service.remove(user.id, id);
  }
}
