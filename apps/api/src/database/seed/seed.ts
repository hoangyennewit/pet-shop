import { calcOrderTotals, type OrderStatus } from '@pet-shop/shared';
import type { DataSource } from 'typeorm';
import { getEnv } from '../../config/env.js';
import { hashPassword } from '../../common/utils/password.js';
import { createDataSource } from '../data-source.js';
import { Category, Order, OrderEvent, OrderItem, Product, ProductVariant, Promotion, User } from '../entities.js';
import { formatOrderCode, STATUS_EVENT_TITLE, statusNotification, vnDay } from '../../modules/order/order.logic.js';
import { Notification } from '../entities.js';
import { CATEGORIES, DEMO_ORDERS, PRODUCTS, sectionsFor, productImage } from './seed-data.js';

const DANANG = { lat: 16.0544, lng: 108.2022, address: '254 Nguyễn Văn Linh, Phường Vĩnh Trung, Quận Thanh Khê, Đà Nẵng' };
const COURIER = { lat: 16.0679, lng: 108.2208, label: 'Bưu cục Hải Châu, Đà Nẵng' };
const HOUR = 3_600_000;

async function upsertUser(ds: DataSource, data: { email: string; fullName: string; phone: string | null; password: string; role: 'admin' | 'staff' | 'customer' }): Promise<User> {
  const repo = ds.getRepository(User);
  const existing = await repo.findOne({ where: { email: data.email } });
  if (existing) return existing; // idempotent: không ghi đè mật khẩu đã đổi
  return repo.save(
    repo.create({ email: data.email, fullName: data.fullName, phone: data.phone, passwordHash: await hashPassword(data.password), role: data.role, emailVerified: true, active: true }),
  );
}

async function seedCatalog(ds: DataSource): Promise<void> {
  const catRepo = ds.getRepository(Category);
  const cats = new Map<string, Category>();
  for (const [position, c] of CATEGORIES.entries()) {
    const found = await catRepo.findOne({ where: { slug: c.slug } });
    cats.set(c.slug, await catRepo.save(Object.assign(found ?? catRepo.create(), c, { position })));
  }
  const prodRepo = ds.getRepository(Product);
  const varRepo = ds.getRepository(ProductVariant);
  for (const [idx, def] of PRODUCTS.entries()) {
    const found = await prodRepo.findOne({ where: { slug: def.slug } });
    const product = await prodRepo.save(Object.assign(found ?? prodRepo.create(), {
      slug: def.slug,
      name: def.name,
      brand: def.brand,
      type: def.type,
      species: def.species,
      categoryId: cats.get(def.cat)!.id,
      emoji: def.emoji,
      // Giữ ảnh admin đã đặt; chỉ điền ảnh mẫu khi còn trống.
      images: found?.images.length ? found.images : [productImage(def.slug)],
      sections: sectionsFor(def),
      active: true,
      // Sản phẩm đầu danh sách là mới nhất khi sắp xếp "newest".
      createdAt: found?.createdAt ?? new Date(Date.now() - idx * HOUR),
    }));
    for (const [position, [label, price, oldPrice, stock]] of def.variants.entries()) {
      const v = await varRepo.findOne({ where: { productId: product.id, label } });
      // Không ghi đè tồn kho của biến thể đã có (để seed lặp lại không reset kho).
      await varRepo.save(Object.assign(v ?? varRepo.create({ stock }), { productId: product.id, label, price, oldPrice, position }));
    }
  }
}

async function seedPromotions(ds: DataSource): Promise<void> {
  const startsAt = new Date();
  const endsAt = new Date(startsAt.getTime() + 365 * 24 * HOUR);
  await ds
    .createQueryBuilder()
    .insert()
    .into(Promotion)
    .values(
      [
        { code: 'FREESHIP', name: 'Miễn phí giao hàng cho đơn từ 200.000đ', type: 'free_ship' as const, value: 0, maxDiscount: null, minOrderValue: 200_000 },
        { code: 'PAWJOY10', name: 'Giảm 10% (tối đa 50.000đ) cho đơn từ 100.000đ', type: 'percent' as const, value: 10, maxDiscount: 50_000, minOrderValue: 100_000 },
        { code: 'GIAM30K', name: 'Giảm 30.000đ cho đơn từ 300.000đ', type: 'fixed' as const, value: 30_000, maxDiscount: null, minOrderValue: 300_000 },
      ].map((p) => ({ ...p, startsAt, endsAt })),
    )
    .orIgnore()
    .execute();
}

async function seedDemoOrders(ds: DataSource, customer: User): Promise<void> {
  if ((await ds.getRepository(Order).count({ where: { userId: customer.id } })) > 0) return;
  const stamp = vnDay(new Date());
  const [{ last }] = await ds.query<{ last: number }[]>(`SELECT COALESCE(MAX("last"), 0) AS last FROM "order_counters" WHERE "day" = $1`, [stamp]);
  let seq = Number(last);

  for (const spec of DEMO_ORDERS) {
    await ds.transaction(async (m) => {
      const lines = [];
      for (const [slug, label, quantity] of spec.lines) {
        const product = await m.findOneByOrFail(Product, { slug });
        const variant = await m.findOneByOrFail(ProductVariant, { productId: product.id, label });
        lines.push({ product, variant, quantity });
      }
      const totals = calcOrderTotals(lines.map((l) => ({ unitPrice: l.variant.price, quantity: l.quantity })));
      const created = new Date(Date.now() - spec.daysAgo * 24 * HOUR - 30 * 60_000);
      const day = vnDay(created);
      let code: string;
      if (day === stamp) {
        seq += 1;
        await m.query(`INSERT INTO "order_counters" ("day","last") VALUES ($1,$2) ON CONFLICT ("day") DO UPDATE SET "last" = GREATEST("order_counters"."last", $2)`, [day, seq]);
        code = formatOrderCode(day, seq);
      } else {
        code = formatOrderCode(day, 9000 + DEMO_ORDERS.indexOf(spec));
      }
      const shipping = spec.status === 'shipping';
      const order = await m.save(
        m.create(Order, {
          code,
          userId: customer.id,
          status: spec.status,
          paymentMethod: spec.payment,
          note: spec.note ?? null,
          ...totals,
          recipientName: customer.fullName,
          recipientPhone: customer.phone ?? '0905123456',
          recipientAddress: DANANG.address,
          destLat: DANANG.lat,
          destLng: DANANG.lng,
          courierLat: shipping ? COURIER.lat : null,
          courierLng: shipping ? COURIER.lng : null,
          courierLabel: shipping ? COURIER.label : null,
          createdAt: created,
          updatedAt: created,
        }),
      );
      await m.insert(
        OrderItem,
        lines.map((l, position) => ({
          orderId: order.id,
          variantId: l.variant.id,
          productSlug: l.product.slug,
          productName: l.product.name,
          emoji: l.product.emoji,
          variantLabel: l.variant.label,
          quantity: l.quantity,
          unitPrice: l.variant.price,
          position,
        })),
      );
      const path: OrderStatus[] =
        spec.status === 'cancelled' ? ['pending', 'cancelled'] : (['pending', 'processing', 'shipping', 'delivered'] as OrderStatus[]).slice(0, ['pending', 'processing', 'shipping', 'delivered'].indexOf(spec.status) + 1);
      for (const [i, status] of path.entries()) {
        const at = new Date(created.getTime() + i * 3 * HOUR);
        const atShipping = status === 'shipping';
        const atDelivered = status === 'delivered';
        await m.insert(OrderEvent, {
          orderId: order.id,
          status,
          title: STATUS_EVENT_TITLE[status],
          note: status === 'cancelled' ? 'Khách hàng đã hủy đơn' : null,
          lat: atShipping ? COURIER.lat : atDelivered ? DANANG.lat : null,
          lng: atShipping ? COURIER.lng : atDelivered ? DANANG.lng : null,
          locationLabel: atShipping ? COURIER.label : atDelivered ? DANANG.address : null,
          createdAt: at,
        });
        const n = statusNotification(status, code);
        await m.insert(Notification, { userId: customer.id, ...n, orderId: order.id, read: i < path.length - 1 || spec.daysAgo > 3, createdAt: at });
      }
    });
  }
}

async function main(): Promise<void> {
  const env = getEnv();
  const ds = createDataSource();
  await ds.initialize();
  try {
    await ds.runMigrations();
    const adminPassword = env.seedAdminPassword ?? (env.isProduction ? undefined : 'Admin@12345');
    if (!adminPassword) throw new Error('Production yêu cầu đặt SEED_ADMIN_PASSWORD');
    await upsertUser(ds, { email: 'admin@pawjoy.vn', fullName: 'Quản trị PawJoy', phone: null, password: adminPassword, role: 'admin' });
    await seedCatalog(ds);
    await seedPromotions(ds);
    if (!env.isProduction) {
      const customer = await upsertUser(ds, { email: 'khach@pawjoy.vn', fullName: 'Nguyễn Minh Anh', phone: '0905123456', password: 'Khach@12345', role: 'customer' });
      await seedDemoOrders(ds, customer);
      await upsertUser(ds, { email: 'staff@pawjoy.vn', fullName: 'Nhân viên tư vấn', phone: null, password: 'Staff@12345', role: 'staff' });
    }
    console.log('Seed hoàn tất.');
  } finally {
    await ds.destroy();
  }
}

await main();
