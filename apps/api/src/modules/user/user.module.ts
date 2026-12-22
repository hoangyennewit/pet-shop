import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  Address,
  RefreshToken,
  User,
} from '../../database/entities.js';

import { AddressController } from './address.controller.js';
import { UserSession } from '../auth/entities/user-session.entity.js';
import { UserAddressController } from './user-address.controller.js';
import { UserAddressService } from './user-address.service.js';
import { UserAddressRepository } from './user-address.repository.js';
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
      UserSession,
      Address,
    ]),
  ],
  controllers: [
    UserController,
    AddressController,
    UserAddressController,
  ],
  providers: [
    UsersService,
    UserService,
    CustomerService,
    AddressService,
    UserAddressService,
    UserAddressRepository,
  ],
  exports: [
    UsersService,
    CustomerService,
  ],
})
export class UserModule {}