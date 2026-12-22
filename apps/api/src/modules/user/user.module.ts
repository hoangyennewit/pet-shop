import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  Address,
  RefreshToken,
  User,
} from '../../database/entities.js';

import { AddressController } from './address.controller.js';
import { UserController } from './user.controller.js';

import { AddressService } from './address.service.js';
import { CustomerService } from './customer.service.js';
import { UserService } from './user.service.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      RefreshToken,
      Address,
    ]),
  ],
  controllers: [
    UserController,
    AddressController,
  ],
  providers: [
    UsersService,
    UserService,
    CustomerService,
    AddressService,
  ],
  exports: [
    UsersService,
    CustomerService,
  ],
})
export class UserModule {}