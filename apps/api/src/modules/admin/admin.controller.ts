import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Patch, Post, Query } from '@nestjs/common';
import {
  adminProductQuerySchema,
  createProductSchema,
  updateProductSchema,
  type AdminProductQuery,
  type UpdateProductInput,
  pageQuerySchema,
  setCustomerActiveSchema,
  updateOrderLocationSchema,
  updateOrderStatusSchema,
  type UpdateOrderLocationInput,
  type UpdateOrderStatusInput,
} from '@pet-shop/shared';
import { z } from 'zod';
import { CurrentUser, Roles, type AuthUser } from '../../common/auth.js';
import { zod } from '../../common/zod.pipe.js';
import { ProductAdminService } from '../catalog/product-admin.service.js';
import { CustomerService } from '../user/customer.service.js';
import { OrderService, adminOrderListQuerySchema, type AdminOrderListQuery } from '../order/order.service.js';

const uuid = z.string().uuid();
const customerQuerySchema = pageQuerySchema.extend({ q: z.string().trim().min(1).max(100).optional() });

@Roles('admin')
@Controller('admin')
export class AdminController {
  constructor(
    @Inject(CustomerService) private readonly customers: CustomerService,
    @Inject(OrderService) private readonly orders: OrderService,
    @Inject(ProductAdminService) private readonly products: ProductAdminService,
  ) {}

  @Get('products')
  listProducts(@Query(zod(adminProductQuerySchema)) q: AdminProductQuery) {
    return this.products.list(q);
  }

  @Get('products/:id')
  getProduct(@Param('id', zod(uuid)) id: string) {
    return this.products.get(id);
  }

  @Post('products')
  createProduct(@Body(zod(createProductSchema)) body: z.infer<typeof createProductSchema>) {
    return this.products.create(body);
  }

  @Patch('products/:id')
  updateProduct(@Param('id', zod(uuid)) id: string, @Body(zod(updateProductSchema)) body: UpdateProductInput) {
    return this.products.update(id, body);
  }

  @Delete('products/:id')
  @HttpCode(204)
  async deleteProduct(@Param('id', zod(uuid)) id: string): Promise<void> {
    await this.products.remove(id);
  }

  @Post('orders/:id/refunded')
  @HttpCode(200)
  markRefunded(@Param('id', zod(uuid)) id: string) {
    return this.orders.markRefunded(id);
  }

  @Get('customers')
  listCustomers(@Query(zod(customerQuerySchema)) q: z.infer<typeof customerQuerySchema>) {
    return this.customers.list(q.q, q.page, q.pageSize);
  }

  @Get('customers/:id')
  getCustomer(@Param('id', zod(uuid)) id: string) {
    return this.customers.get(id);
  }

  @Patch('customers/:id/status')
  setCustomerStatus(
    @CurrentUser() admin: AuthUser,
    @Param('id', zod(uuid)) id: string,
    @Body(zod(setCustomerActiveSchema)) body: z.infer<typeof setCustomerActiveSchema>,
  ) {
    return this.customers.setActive(admin.id, id, body.active);
  }

  @Get('customers/:id/orders')
  async customerOrders(@Param('id', zod(uuid)) id: string, @Query(zod(pageQuerySchema)) q: z.infer<typeof pageQuerySchema>) {
    await this.customers.get(id); // 404 nếu không có khách này
    return this.orders.customerOrders(id, q.page, q.pageSize);
  }

  @Get('orders')
  listOrders(@Query(zod(adminOrderListQuerySchema)) q: AdminOrderListQuery) {
    return this.orders.adminList(q);
  }

  @Get('orders/:id')
  getOrder(@Param('id', zod(uuid)) id: string) {
    return this.orders.adminGet(id);
  }

  @Patch('orders/:id/status')
  updateStatus(@Param('id', zod(uuid)) id: string, @Body(zod(updateOrderStatusSchema)) body: UpdateOrderStatusInput) {
    return this.orders.adminUpdateStatus(id, body);
  }

  @Post('orders/:id/location')
  @HttpCode(200)
  updateLocation(@Param('id', zod(uuid)) id: string, @Body(zod(updateOrderLocationSchema)) body: UpdateOrderLocationInput) {
    return this.orders.adminUpdateLocation(id, body);
  }

  @Get('stats')
  stats() {
    return this.orders.stats();
  }
}
