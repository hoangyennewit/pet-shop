import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module.js';
import { OrderModule } from '../order/order.module.js';
import { UserModule } from '../user/user.module.js';
import { AdminController } from './admin.controller.js';

@Module({ imports: [UserModule, OrderModule, CatalogModule], controllers: [AdminController] })
export class AdminModule {}
