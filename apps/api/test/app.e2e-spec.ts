import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import pg from 'pg';
import request from 'supertest';
import type { DataSource } from 'typeorm';
import type { AuthResponse, OrderDto, Paginated, NotificationDto } from '@pet-shop/shared';

const TEST_DB = 'petshop_test';
const ADMIN_URL = process.env.E2E_ADMIN_DATABASE_URL ?? 'postgres://petshop:petshop@localhost:5432/postgres';
const TEST_URL = ADMIN_URL.replace(/\/[^/]*$/, `/${TEST_DB}`);

// Cấu hình phải đặt trước khi nạp AppModule (getEnv đọc một lần).
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = TEST_URL;
process.env.THROTTLE_LIMIT = '10000';
// Không phụ thuộc .env trên máy: bật webhook ngân hàng, tắt dịch vụ ngoài.
process.env.PAYMENT_WEBHOOK_SECRET = 'e2e-secret';
process.env.BANK_ID = 'MBBank';
process.env.BANK_ACCOUNT_NO = '0000000000';
process.env.BANK_ACCOUNT_NAME = 'PAWJOY TEST';
process.env.GOOGLE_CLIENT_IDS = '';
process.env.GEMINI_API_KEY = '';
process.env.ZALOPAY_APP_ID = '';
process.env.AUTH_THROTTLE_LIMIT = '10000';

class FakeMail {
  otps: { to: string; otp: string }[] = [];
  orderMails: { to: string; title: string }[] = [];
  sendOtp = async (to: string, _name: string, otp: string) => void this.otps.push({ to, otp });
  sendResetOtp = async (to: string, _name: string, otp: string) => void this.otps.push({ to, otp });
  passwordChanged: string[] = [];
  sendPasswordChanged = async (to: string) => void this.passwordChanged.push(to);
  sendOrderUpdate = async (to: string, p: { title: string }) => void this.orderMails.push({ to, title: p.title });
  lastOtp = (to: string) => this.otps.filter((o) => o.to === to).at(-1)!.otp;
}

describe('PawJoy API (e2e)', () => {
  let hashPassword: (p: string) => Promise<string>;
  let app: INestApplication;
  let ds: DataSource;
  const mail = new FakeMail();
  const http = () => request(app.getHttpServer());
  const email = 'e2e.khach@example.com';
  const password = 'Matkhau@123';
  let variantId: string;
  let accessToken: string;
  let adminToken: string;
  let refreshCookie: string;
  let orderId: string;

  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
  const stock = async () => (await ds.query('SELECT stock FROM product_variants WHERE id = $1', [variantId]))[0].stock as number;
  const recipient = { name: 'Nguyễn Văn A', phone: '0905123456', address: '12 Bạch Đằng, Hải Châu, Đà Nẵng', lat: 16.07, lng: 108.22 };
  const orderBody = (quantity: number) => ({ items: [{ variantId, quantity }], recipient, paymentMethod: 'cod' });

  beforeAll(async () => {
    const admin = new pg.Client({ connectionString: ADMIN_URL });
    await admin.connect();
    await admin.query(`DROP DATABASE IF EXISTS ${TEST_DB} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${TEST_DB}`);
    await admin.end();

    const { AppModule } = await import('../src/app.module.js');
    const { configureApp } = await import('../src/setup.js');
    const { MailService } = await import('../src/modules/mail/mail.service.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailService)
      .useValue(mail)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    ({ hashPassword } = await import('../src/common/utils/password.js'));
    const { DataSource: DS } = await import('typeorm');
    ds = app.get(DS);
    await ds.query(
      `INSERT INTO users (email, "fullName", "passwordHash", role, "emailVerified") VALUES ($1, 'Admin Test', $2, 'admin', true)`,
      ['admin.e2e@example.com', await hashPassword('Admin@12345')],
    );
    const [cat] = await ds.query(`INSERT INTO categories (slug, name, emoji) VALUES ('thuc-an', 'Thức ăn', '🍖') RETURNING id`);
    const [prod] = await ds.query(
      `INSERT INTO products (slug, name, brand, type, species, "categoryId", emoji) VALUES ('hat-test', 'Hạt thử nghiệm', 'Test', 'product', 'dog', $1, '🥣') RETURNING id`,
      [cat.id],
    );
    const [v] = await ds.query(
      `INSERT INTO product_variants ("productId", label, price, stock) VALUES ($1, '1 kg', 100000, 5) RETURNING id`,
      [prod.id],
    );
    variantId = v.id;
  }, 60_000);

  afterAll(async () => {
    await app?.close();
    const admin = new pg.Client({ connectionString: ADMIN_URL });
    await admin.connect();
    await admin.query(`DROP DATABASE IF EXISTS ${TEST_DB} WITH (FORCE)`);
    await admin.end();
  });

  it('health + header bảo mật + lỗi đúng định dạng ApiError', async () => {
    const res = await http().get('/api/v1/health').expect(200);
    expect(res.body).toEqual({ status: 'ok' });
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    const nf = await http().get('/api/v1/khong-ton-tai').expect(404);
    expect(nf.body).toMatchObject({ statusCode: 404, code: 'NOT_FOUND' });
    const bad = await http().post('/api/v1/auth/login').send({ email: 'x' }).expect(400);
    expect(bad.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    expect(Array.isArray(bad.body.details)).toBe(true);
  });

  it('CORS chỉ cho WEB_ORIGIN', async () => {
    const ok = await http().get('/api/v1/health').set('Origin', 'http://localhost:3000');
    expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    expect(ok.headers['access-control-allow-credentials']).toBe('true');
    const preflight = await http().options('/api/v1/cart').set('Origin', 'http://localhost:3000').set('Access-Control-Request-Method', 'PUT');
    expect(preflight.headers['access-control-allow-methods']).toContain('PUT');
    const other = await http().get('/api/v1/health').set('Origin', 'http://evil.example');
    // Origin lạ không bao giờ được phản chiếu lại: trình duyệt sẽ chặn vì khác WEB_ORIGIN.
    expect(other.headers['access-control-allow-origin']).not.toBe('http://evil.example');
  });

  it('danh mục + sản phẩm công khai', async () => {
    const cats = await http().get('/api/v1/categories').expect(200);
    expect(cats.body[0]).toMatchObject({ slug: 'thuc-an' });
    const list = await http().get('/api/v1/products?species=dog&category=thuc-an&sort=price_asc&q=hạt').expect(200);
    expect(list.body).toMatchObject({ page: 1, total: 1, totalPages: 1 });
    expect(list.body.items[0]).toMatchObject({ slug: 'hat-test', minPrice: 100000 });
    const none = await http().get('/api/v1/products?species=cat').expect(200);
    expect(none.body.items).toHaveLength(0);
    await http().get('/api/v1/products/hat-test').expect(200);
    await http().get('/api/v1/products/khong-co').expect(404).expect((r) => expect(r.body.code).toBe('PRODUCT_NOT_FOUND'));
    await http().get('/api/v1/products/hat-test/related').expect(200);
    await http().get('/api/v1/products?sort=bad').expect(400);
  });

  it('đăng ký → chưa xác thực không đăng nhập được → OTP sai/đúng → đăng nhập', async () => {
    const reg = await http().post('/api/v1/auth/register').send({ fullName: 'Khách E2E', email, password }).expect(201);
    expect(reg.body).toMatchObject({ email, resendAfter: 60 });
    expect(mail.otps).toHaveLength(1);

    await http().post('/api/v1/auth/register').send({ fullName: 'Khách E2E', email, password }).expect(429)
      .expect((r) => expect(r.body.code).toBe('OTP_RESEND_TOO_SOON'));

    const early = await http().post('/api/v1/auth/login').send({ email, password }).expect(403);
    expect(early.body.code).toBe('EMAIL_NOT_VERIFIED');

    const real = mail.lastOtp(email);
    const wrong = real === '000000' ? '111111' : '000000';
    await http().post('/api/v1/auth/verify-otp').send({ email, otp: wrong }).expect(400)
      .expect((r) => expect(r.body.code).toBe('OTP_INVALID'));

    const ok = await http().post('/api/v1/auth/verify-otp').send({ email, otp: real }).expect(200);
    const body = ok.body as AuthResponse;
    expect(body.user).toMatchObject({ email, role: 'customer', emailVerified: true });
    expect(body.expiresIn).toBe(900);
    const cookie = (ok.headers['set-cookie'] as unknown as string[]).find((c) => c.startsWith('pj_rt='))!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);

    // mã đã dùng không dùng lại được
    await http().post('/api/v1/auth/verify-otp').send({ email, otp: real }).expect(400);

    const login = await http().post('/api/v1/auth/login').send({ email, password }).expect(200);
    accessToken = login.body.accessToken;
    refreshCookie = (login.headers['set-cookie'] as unknown as string[]).find((c) => c.startsWith('pj_rt='))!.split(';')[0];
  });

  it('resend-otp không lộ email tồn tại', async () => {
    const known = await http().post('/api/v1/auth/resend-otp').send({ email }).expect(200);
    const unknown = await http().post('/api/v1/auth/resend-otp').send({ email: 'khong.ton.tai@example.com' }).expect(200);
    expect(Object.keys(known.body).sort()).toEqual(Object.keys(unknown.body).sort());
  });

  it('OTP: gửi lại cách 60s + sai 5 lần thì khóa', async () => {
    const e = 'otp.limit@example.com';
    await http().post('/api/v1/auth/register').send({ fullName: 'Khách OTP', email: e, password }).expect(201);
    const resend = await http().post('/api/v1/auth/resend-otp').send({ email: e }).expect(200);
    expect(resend.body.resendAfter).toBeGreaterThan(0);
    expect(mail.otps.filter((o) => o.to === e)).toHaveLength(1); // chưa đủ 60s nên không gửi thêm
    const real = mail.lastOtp(e);
    const wrong = real === '123456' ? '654321' : '123456';
    for (let i = 0; i < 5; i++) await http().post('/api/v1/auth/verify-otp').send({ email: e, otp: wrong }).expect(400);
    await http().post('/api/v1/auth/verify-otp').send({ email: e, otp: real }).expect(429)
      .expect((r) => expect(r.body.code).toBe('OTP_TOO_MANY_ATTEMPTS'));
  });

  it('khóa tạm sau 5 lần đăng nhập sai', async () => {
    const e = 'lockout@example.com';
    await ds.query(
      `INSERT INTO users (email, "fullName", "passwordHash", "emailVerified") VALUES ($1, 'Khóa', $2, true)`,
      [e, await hashPassword(password)],
    );
    for (let i = 0; i < 5; i++) {
      await http().post('/api/v1/auth/login').send({ email: e, password: 'Sai@12345x' }).expect(401);
    }
    const locked = await http().post('/api/v1/auth/login').send({ email: e, password }).expect(429);
    expect(locked.body).toMatchObject({ code: 'ACCOUNT_LOCKED' });
    expect(locked.body.details.retryAfter).toBeGreaterThan(0);
    const nouser = await http().post('/api/v1/auth/login').send({ email: 'nobody@example.com', password }).expect(401);
    expect(nouser.body.code).toBe('INVALID_CREDENTIALS');
  });

  it('refresh xoay vòng và phát hiện tái sử dụng', async () => {
    const r1 = await http().post('/api/v1/auth/refresh').set('Cookie', refreshCookie).expect(200);
    const newCookie = (r1.headers['set-cookie'] as unknown as string[]).find((c) => c.startsWith('pj_rt='))!.split(';')[0];
    expect(newCookie).not.toBe(refreshCookie);
    expect(r1.body.accessToken).toBeTruthy();
    await http().post('/api/v1/auth/refresh').expect(401);

    // dùng lại token cũ sau khoảng leeway → thu hồi cả chuỗi
    await ds.query(`UPDATE refresh_tokens SET "revokedAt" = now() - interval '1 minute' WHERE rotated = true`);
    const reuse = await http().post('/api/v1/auth/refresh').set('Cookie', refreshCookie).expect(401);
    expect(reuse.body.code).toBe('REFRESH_TOKEN_REUSED');
    await http().post('/api/v1/auth/refresh').set('Cookie', newCookie).expect(401);

    const login = await http().post('/api/v1/auth/login').send({ email, password }).expect(200);
    accessToken = login.body.accessToken;
    refreshCookie = (login.headers['set-cookie'] as unknown as string[]).find((c) => c.startsWith('pj_rt='))!.split(';')[0];
  });

  it('phân quyền: cần đăng nhập, khách không vào được admin', async () => {
    await http().get('/api/v1/users/me').expect(401);
    await http().get('/api/v1/users/me').set(auth('token.sai.hoan.toan')).expect(401);
    const me = await http().get('/api/v1/users/me').set(auth(accessToken)).expect(200);
    expect(me.body.email).toBe(email);
    expect(me.body.passwordHash).toBeUndefined();
    await http().get('/api/v1/admin/stats').set(auth(accessToken)).expect(403);
    const upd = await http().patch('/api/v1/users/me').set(auth(accessToken)).send({ phone: '0912345678' }).expect(200);
    expect(upd.body.phone).toBe('0912345678');
  });

  it('tạo đơn: trừ kho, chống bán quá tồn, tính tổng', async () => {
    const res = await http().post('/api/v1/orders').set(auth(accessToken)).send(orderBody(2)).expect(201);
    const order = res.body as OrderDto;
    orderId = order.id;
    expect(order.code).toMatch(/^DH\d{8}-\d{4}$/);
    expect(order).toMatchObject({ status: 'pending', subtotal: 200000, shippingFee: 30000, total: 230000 });
    expect(order.events).toHaveLength(1);
    expect(order.destination).toMatchObject({ lat: 16.07, lng: 108.22 });
    expect(await stock()).toBe(3);

    const over = await http().post('/api/v1/orders').set(auth(accessToken)).send(orderBody(4)).expect(409);
    expect(over.body.code).toBe('OUT_OF_STOCK');
    expect(await stock()).toBe(3);

    // hai đơn đồng thời cho 2 sản phẩm cuối: tồn 3, mỗi đơn 2 → chỉ một thành công
    const [a, b] = await Promise.all([
      http().post('/api/v1/orders').set(auth(accessToken)).send(orderBody(2)),
      http().post('/api/v1/orders').set(auth(accessToken)).send(orderBody(2)),
    ]);
    expect([a.status, b.status].sort((x, y) => x - y)).toEqual([201, 409]);
    expect(await stock()).toBe(1);
    const okOrder = (a.status === 201 ? a : b).body as OrderDto;
    expect(okOrder.code).not.toBe(order.code);

    // hủy đơn thứ hai hoàn kho
    await http().post(`/api/v1/orders/${okOrder.id}/cancel`).set(auth(accessToken)).expect(200);
    expect(await stock()).toBe(3);

    await http().post('/api/v1/orders').set(auth(accessToken)).send({ ...orderBody(1), items: [{ variantId: '00000000-0000-4000-8000-000000000000', quantity: 1 }] })
      .expect(400).expect((r) => expect(r.body.code).toBe('VARIANT_NOT_FOUND'));
  });

  it('khách xem lịch sử, chi tiết; không thấy đơn của người khác', async () => {
    const list = await http().get('/api/v1/orders?pageSize=5').set(auth(accessToken)).expect(200);
    const page = list.body as Paginated<{ id: string }>;
    expect(page.total).toBe(2);
    await http().get('/api/v1/orders?status=pending').set(auth(accessToken)).expect(200);
    await http().get(`/api/v1/orders/${orderId}`).set(auth(accessToken)).expect(200);

    const other = 'khac@example.com';
    await http().post('/api/v1/auth/register').send({ fullName: 'Người Khác', email: other, password }).expect(201);
    const v = await http().post('/api/v1/auth/verify-otp').send({ email: other, otp: mail.lastOtp(other) }).expect(200);
    await http().get(`/api/v1/orders/${orderId}`).set(auth(v.body.accessToken)).expect(404);
    await http().post(`/api/v1/orders/${orderId}/cancel`).set(auth(v.body.accessToken)).expect(404);
  });

  it('admin đổi trạng thái → tracking, thông báo, email; luật chuyển trạng thái', async () => {
    const login = await http().post('/api/v1/auth/login').send({ email: 'admin.e2e@example.com', password: 'Admin@12345' }).expect(200);
    adminToken = login.body.accessToken;

    const adminOrders = await http().get('/api/v1/admin/orders?q=Khách').set(auth(adminToken)).expect(200);
    expect(adminOrders.body.items[0].customer).toMatchObject({ fullName: 'Khách E2E' });
    const detail = await http().get(`/api/v1/admin/orders/${orderId}`).set(auth(adminToken)).expect(200);
    expect(detail.body.customer.email).toBe(email);

    const patch = (body: object) => http().patch(`/api/v1/admin/orders/${orderId}/status`).set(auth(adminToken)).send(body);
    await patch({ status: 'delivered' }).expect(409).expect((r) => expect(r.body.code).toBe('INVALID_TRANSITION'));
    await patch({ status: 'processing', note: 'Đang đóng gói' }).expect(200);
    await patch({ status: 'shipping' }).expect(400);
    const loc = { lat: 16.06, lng: 108.2, label: 'Bưu cục Hải Châu' };
    const shipping = await patch({ status: 'shipping', location: loc }).expect(200);
    expect(shipping.body.courier).toMatchObject({ lat: 16.06, label: 'Bưu cục Hải Châu' });

    await http().post(`/api/v1/admin/orders/${orderId}/location`).set(auth(adminToken))
      .send({ location: { lat: 16.065, lng: 108.21, label: 'Cầu Rồng' }, note: 'Sắp tới' }).expect(200)
      .expect((r) => expect(r.body.courier.label).toBe('Cầu Rồng'));
    await http().post(`/api/v1/orders/${orderId}/cancel`).set(auth(accessToken)).expect(409)
      .expect((r) => expect(r.body.code).toBe('CANNOT_CANCEL'));

    const delivered = await patch({ status: 'delivered' }).expect(200);
    const o = delivered.body as OrderDto;
    expect(o.courier).toBeNull();
    expect(o.events.map((e) => e.status)).toEqual(['pending', 'processing', 'shipping', 'shipping', 'delivered']);
    expect(o.events[2].location).toMatchObject({ label: 'Bưu cục Hải Châu' });
    await http().post(`/api/v1/admin/orders/${orderId}/location`).set(auth(adminToken)).send({ location: loc }).expect(409);
    expect(mail.orderMails.length).toBeGreaterThanOrEqual(4);
  });

  it('khách nhận thông báo và đánh dấu đã đọc', async () => {
    const count = await http().get('/api/v1/notifications/unread-count').set(auth(accessToken)).expect(200);
    expect(count.body.count).toBeGreaterThanOrEqual(5);
    const list = await http().get('/api/v1/notifications?pageSize=50').set(auth(accessToken)).expect(200);
    const items = (list.body as Paginated<NotificationDto>).items;
    expect(items.some((n) => n.orderId === orderId && n.title === 'Giao hàng thành công')).toBe(true);
    await http().post(`/api/v1/notifications/${items[0].id}/read`).set(auth(accessToken)).expect(204);
    const after = await http().get('/api/v1/notifications/unread-count').set(auth(accessToken));
    expect(after.body.count).toBe(count.body.count - 1);
    await http().post('/api/v1/notifications/read-all').set(auth(accessToken)).expect(204);
    expect((await http().get('/api/v1/notifications/unread-count').set(auth(accessToken))).body.count).toBe(0);
    // thông báo của người khác không đọc được
    const adminList = await http().get('/api/v1/notifications').set(auth(adminToken)).expect(200);
    await http().post(`/api/v1/notifications/${adminList.body.items[0].id}/read`).set(auth(accessToken)).expect(404);
  });

  it('admin quản lý khách hàng: danh sách, chi tiết, khóa/mở khóa', async () => {
    const list = await http().get('/api/v1/admin/customers?q=e2e').set(auth(adminToken)).expect(200);
    expect(list.body.total).toBe(1);
    const c = list.body.items[0];
    expect(c).toMatchObject({ email, orderCount: 2, totalSpent: 230000, active: true });
    await http().get(`/api/v1/admin/customers/${c.id}/orders`).set(auth(adminToken)).expect(200)
      .expect((r) => expect(r.body.total).toBe(2));

    const stats = await http().get('/api/v1/admin/stats').set(auth(adminToken)).expect(200);
    expect(stats.body).toMatchObject({ orders: 2, revenue: 230000 });
    expect(stats.body.byStatus).toMatchObject({ delivered: 1, cancelled: 1 });

    await http().patch(`/api/v1/admin/customers/${c.id}/status`).set(auth(adminToken)).send({ active: false }).expect(200)
      .expect((r) => expect(r.body.active).toBe(false));
    await http().get('/api/v1/users/me').set(auth(accessToken)).expect(403);
    await http().post('/api/v1/auth/refresh').set('Cookie', refreshCookie).expect(401);
    const dis = await http().post('/api/v1/auth/login').send({ email, password }).expect(403);
    expect(dis.body.code).toBe('ACCOUNT_DISABLED');
    await http().patch(`/api/v1/admin/customers/${c.id}/status`).set(auth(adminToken)).send({ active: true }).expect(200);
    await http().post('/api/v1/auth/login').send({ email, password }).expect(200);

    const adminRow = (await ds.query(`SELECT id FROM users WHERE role = 'admin'`))[0];
    await http().patch(`/api/v1/admin/customers/${adminRow.id}/status`).set(auth(adminToken)).send({ active: false }).expect(403);
  });

  it('đổi mật khẩu thu hồi refresh token', async () => {
    const login = await http().post('/api/v1/auth/login').send({ email, password }).expect(200);
    const cookie = (login.headers['set-cookie'] as unknown as string[]).find((c) => c.startsWith('pj_rt='))!.split(';')[0];
    const t = login.body.accessToken;
    await http().post('/api/v1/users/me/change-password').set(auth(t)).send({ currentPassword: 'Sai@12345x', newPassword: 'Moi@12345678' }).expect(401);
    await http().post('/api/v1/users/me/change-password').set(auth(t)).send({ currentPassword: password, newPassword: 'Moi@12345678' }).expect(204);
    await http().post('/api/v1/auth/refresh').set('Cookie', cookie).expect(401);
    await http().post('/api/v1/auth/login').send({ email, password }).expect(401);
    await http().post('/api/v1/auth/login').send({ email, password: 'Moi@12345678' }).expect(200);
  });

  it('quên mật khẩu → OTP → đặt lại → phiên cũ bị thu hồi', async () => {
    const known = await http().post('/api/v1/auth/forgot-password').send({ email }).expect(200);
    const unknown = await http().post('/api/v1/auth/forgot-password').send({ email: 'khong.co@example.com' }).expect(200);
    expect(Object.keys(known.body).sort()).toEqual(Object.keys(unknown.body).sort());
    expect(mail.otps.some((o) => o.to === 'khong.co@example.com')).toBe(false);

    const before = mail.otps.filter((o) => o.to === email).length;
    await http().post('/api/v1/auth/forgot-password').send({ email }).expect(200); // trong 60s: không gửi thêm
    expect(mail.otps.filter((o) => o.to === email)).toHaveLength(before);

    const login = await http().post('/api/v1/auth/login').send({ email, password: 'Moi@12345678' }).expect(200);
    const oldCookie = (login.headers['set-cookie'] as unknown as string[]).find((c) => c.startsWith('pj_rt='))!.split(';')[0];

    const real = mail.lastOtp(email);
    const wrong = real === '000000' ? '111111' : '000000';
    await http().post('/api/v1/auth/reset-password').send({ email, otp: wrong, newPassword: 'Reset@12345678' }).expect(400)
      .expect((r) => expect(r.body.code).toBe('OTP_INVALID'));
    await http().post('/api/v1/auth/reset-password').send({ email, otp: real, newPassword: 'yeu' }).expect(400)
      .expect((r) => expect(r.body.code).toBe('VALIDATION_FAILED'));
    await http().post('/api/v1/auth/reset-password').send({ email: 'khong.co@example.com', otp: real, newPassword: 'Reset@12345678' }).expect(400);

    await http().post('/api/v1/auth/reset-password').send({ email, otp: real, newPassword: 'Reset@12345678' }).expect(204);
    expect(mail.passwordChanged).toContain(email);
    // mã dùng một lần
    await http().post('/api/v1/auth/reset-password').send({ email, otp: real, newPassword: 'Khac@12345678' }).expect(400);
    await http().post('/api/v1/auth/refresh').set('Cookie', oldCookie).expect(401);
    await http().post('/api/v1/auth/login').send({ email, password: 'Moi@12345678' }).expect(401);
    await http().post('/api/v1/auth/login').send({ email, password: 'Reset@12345678' }).expect(200);
  });

  it('chưa xác thực email thì quên mật khẩu không gửi OTP', async () => {
    const e = 'chua.xac.thuc@example.com';
    await http().post('/api/v1/auth/register').send({ fullName: 'Chưa xác thực', email: e, password }).expect(201);
    const sent = mail.otps.filter((o) => o.to === e).length;
    await http().post('/api/v1/auth/forgot-password').send({ email: e }).expect(200);
    expect(mail.otps.filter((o) => o.to === e)).toHaveLength(sent);
  });

  it('sổ địa chỉ: mặc định, đổi mặc định, xóa, giới hạn, cách ly giữa người dùng', async () => {
    const t = (await http().post('/api/v1/auth/login').send({ email, password: 'Reset@12345678' }).expect(200)).body.accessToken as string;
    const body = (n: number, extra: object = {}) => ({ label: 'Nhà', name: 'Nguyễn Văn A', phone: '0905123456', address: `${n} Bạch Đằng, Hải Châu, Đà Nẵng`, ...extra });

    await http().post('/api/v1/users/me/addresses').send(body(1)).expect(401);
    await http().post('/api/v1/users/me/addresses').set(auth(t)).send({ ...body(1), phone: '123' }).expect(400);

    const a1 = (await http().post('/api/v1/users/me/addresses').set(auth(t)).send(body(1)).expect(201)).body;
    expect(a1.isDefault).toBe(true); // địa chỉ đầu tiên tự động là mặc định
    const a2 = (await http().post('/api/v1/users/me/addresses').set(auth(t)).send(body(2, { label: 'Cơ quan' })).expect(201)).body;
    expect(a2.isDefault).toBe(false);

    await http().post(`/api/v1/users/me/addresses/${a2.id}/default`).set(auth(t)).expect(200);
    let list = (await http().get('/api/v1/users/me/addresses').set(auth(t)).expect(200)).body as { id: string; isDefault: boolean }[];
    expect(list.map((a) => [a.id, a.isDefault])).toEqual([[a2.id, true], [a1.id, false]]);

    const upd = await http().patch(`/api/v1/users/me/addresses/${a1.id}`).set(auth(t)).send({ address: '99 Lê Duẩn, Hải Châu, Đà Nẵng', lat: 16.07, lng: 108.22 }).expect(200);
    expect(upd.body).toMatchObject({ address: '99 Lê Duẩn, Hải Châu, Đà Nẵng', lat: 16.07, isDefault: false });

    // người dùng khác không thấy/sửa/xóa được
    const other = (await http().post('/api/v1/auth/login').send({ email: 'admin.e2e@example.com', password: 'Admin@12345' }).expect(200)).body.accessToken as string;
    await http().patch(`/api/v1/users/me/addresses/${a1.id}`).set(auth(other)).send({ label: 'X' }).expect(404);
    await http().delete(`/api/v1/users/me/addresses/${a1.id}`).set(auth(other)).expect(404);
    expect((await http().get('/api/v1/users/me/addresses').set(auth(other)).expect(200)).body).toHaveLength(0);

    // xóa địa chỉ mặc định → địa chỉ còn lại thành mặc định
    await http().delete(`/api/v1/users/me/addresses/${a2.id}`).set(auth(t)).expect(204);
    list = (await http().get('/api/v1/users/me/addresses').set(auth(t)).expect(200)).body;
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id: a1.id, isDefault: true });

    // giới hạn 10
    for (let i = 3; i <= 11; i++) await http().post('/api/v1/users/me/addresses').set(auth(t)).send(body(i)).expect(201);
    await http().post('/api/v1/users/me/addresses').set(auth(t)).send(body(12)).expect(400)
      .expect((r) => expect(r.body.code).toBe('ADDRESS_LIMIT'));
    const [{ n }] = await ds.query(`SELECT count(*)::int AS n FROM addresses WHERE "isDefault"`);
    expect(n).toBe(1);
  });

  it('admin quản lý sản phẩm: tạo, sửa phân loại, ẩn/hiện, xóa', async () => {
    const [cat] = await ds.query('SELECT id FROM categories LIMIT 1');
    const input = {
      name: 'Pate Đặc Biệt Cho Mèo',
      brand: 'PawJoy',
      type: 'product',
      species: 'cat',
      categoryId: cat.id,
      variants: [
        { label: '85 gr', price: 20000, stock: 10 },
        { label: '400 gr', price: 70000, oldPrice: 80000, stock: 5 },
      ],
    };
    const customer = (await http().post('/api/v1/auth/login').send({ email, password: 'Reset@12345678' }).expect(200)).body.accessToken as string;
    await http().get('/api/v1/admin/products').set(auth(customer)).expect(403);
    await http().post('/api/v1/admin/products').send(input).expect(401);
    await http().post('/api/v1/admin/products').set(auth(adminToken)).send({ ...input, variants: [] }).expect(400);
    await http().post('/api/v1/admin/products').set(auth(adminToken)).send({ ...input, categoryId: '00000000-0000-4000-8000-000000000000' }).expect(400)
      .expect((r) => expect(r.body.code).toBe('CATEGORY_NOT_FOUND'));
    await http().post('/api/v1/admin/products').set(auth(adminToken)).send({ ...input, variants: [{ label: 'A', price: 10 }, { label: 'a', price: 20 }] }).expect(400);
    await http().post('/api/v1/admin/products').set(auth(adminToken)).send({ ...input, variants: [{ label: 'A', price: 100, oldPrice: 50 }] }).expect(400);
    await http().post('/api/v1/admin/products').set(auth(adminToken)).send({ ...input, images: ['javascript:alert(1)'] }).expect(400);

    const created = (await http().post('/api/v1/admin/products').set(auth(adminToken)).send(input).expect(201)).body;
    expect(created).toMatchObject({ slug: 'pate-dac-biet-cho-meo', active: true, totalStock: 15, minPrice: 20000 });
    const dup = (await http().post('/api/v1/admin/products').set(auth(adminToken)).send(input).expect(201)).body;
    expect(dup.slug).toBe('pate-dac-biet-cho-meo-2');

    // công khai thấy; khi ẩn thì biến mất khỏi công khai nhưng admin vẫn thấy
    await http().get('/api/v1/products/pate-dac-biet-cho-meo').expect(200);
    const small = created.variants.find((v: { label: string }) => v.label === '85 gr');
    const upd = await http().patch(`/api/v1/admin/products/${created.id}`).set(auth(adminToken)).send({
      name: 'Pate Đặc Biệt Mới',
      active: false,
      variants: [
        { id: small.id, label: '85 gr', price: 22000, stock: 8 },
        { label: '1 kg', price: 150000, stock: 3 },
      ],
    }).expect(200);
    expect(upd.body).toMatchObject({ slug: 'pate-dac-biet-cho-meo', name: 'Pate Đặc Biệt Mới', active: false, totalStock: 11 });
    expect(upd.body.variants.map((v: { label: string }) => v.label)).toEqual(['85 gr', '1 kg']);
    expect(upd.body.variants[0].id).toBe(small.id);
    await http().get('/api/v1/products/pate-dac-biet-cho-meo').expect(404);
    const hidden = await http().get('/api/v1/admin/products?status=inactive&q=pate').set(auth(adminToken)).expect(200);
    expect(hidden.body.items.map((p: { id: string }) => p.id)).toEqual([created.id]);
    await http().patch(`/api/v1/admin/products/${created.id}`).set(auth(adminToken)).send({ variants: [{ id: '00000000-0000-4000-8000-000000000000', label: 'X', price: 1 }] }).expect(400)
      .expect((r) => expect(r.body.code).toBe('VARIANT_NOT_FOUND'));

    // đã có trong đơn hàng → không xóa được, chỉ ẩn
    await http().delete(`/api/v1/admin/products/${created.id}`).set(auth(adminToken)).expect(204);
    await http().get(`/api/v1/admin/products/${created.id}`).set(auth(adminToken)).expect(404);
    const used = await http().delete('/api/v1/admin/products/' + (await ds.query(`SELECT id FROM products WHERE slug = 'hat-test'`))[0].id).set(auth(adminToken));
    expect(used.status).toBe(409);
    expect(used.body.code).toBe('PRODUCT_HAS_ORDERS');
    await http().delete(`/api/v1/admin/products/${dup.id}`).set(auth(adminToken)).expect(204);
  });

  it('mã giảm giá + thanh toán: giảm đúng, webhook ngân hàng, hủy đơn đã trả thì chờ hoàn', async () => {
    const t = (await http().post('/api/v1/auth/login').send({ email, password: 'Reset@12345678' }).expect(200)).body.accessToken as string;
    await ds.query(
      `INSERT INTO promotions (code, name, type, value, "maxDiscount", "minOrderValue", "usageLimit", "startsAt", "endsAt")
       VALUES ('GIAM10', 'Giảm 10%', 'percent', 10, 50000, 100000, 1, now() - interval '1 day', now() + interval '1 day')`,
    );
    const used = async () => (await ds.query(`SELECT "usedCount" FROM promotions WHERE code = 'GIAM10'`))[0].usedCount as number;
    expect((await http().get('/api/v1/promotions/active').expect(200)).body[0].code).toBe('GIAM10');
    await http().post('/api/v1/orders').set(auth(t)).send({ ...orderBody(1), voucherCode: 'KHONGCO' }).expect(400)
      .expect((r) => expect(r.body.code).toBe('VOUCHER_INVALID'));

    const order = (await http().post('/api/v1/orders').set(auth(t)).send({ ...orderBody(1), paymentMethod: 'bank_transfer', voucherCode: 'giam10' }).expect(201)).body as OrderDto;
    expect(order).toMatchObject({ discount: 10000, total: 120000, voucherCode: 'GIAM10', paymentStatus: 'unpaid' });
    expect(await used()).toBe(1);
    await http().post('/api/v1/orders').set(auth(t)).send({ ...orderBody(1), voucherCode: 'GIAM10' }).expect(400);

    const info = await http().get(`/api/v1/orders/${order.id}/payment`).set(auth(t)).expect(200);
    expect(info.body.qr.content).toBe(order.code);
    await http().get(`/api/v1/orders/${order.id}/payment`).set(auth(adminToken)).expect(404);

    const hook = (secret: string, amount: number, transactionId = 'FT1') =>
      http().post('/api/v1/payments/webhook/bank').set('x-webhook-secret', secret)
        .send({ transactionId, amount, transferContent: order.code.replace('-', '') });
    await hook('sai', order.total).expect(401);
    await hook('e2e-secret', 1000).expect(400);
    await hook('e2e-secret', order.total).expect(204);
    await hook('e2e-secret', order.total).expect(204); // gửi lặp
    await hook('e2e-secret', order.total, 'FT2').expect(409);
    const paid = (await http().get(`/api/v1/orders/${order.id}`).set(auth(t)).expect(200)).body as OrderDto;
    expect(paid).toMatchObject({ status: 'processing', paymentStatus: 'paid' });

    const cancelled = (await http().post(`/api/v1/orders/${order.id}/cancel`).set(auth(t)).expect(200)).body as OrderDto;
    expect(cancelled.paymentStatus).toBe('refund_pending');
    expect(await used()).toBe(0);
  });

  it('nhắn tin tư vấn: khách gửi, nhân viên trả lời, phân quyền, ảnh lớn', async () => {
    const t = (await http().post('/api/v1/auth/login').send({ email, password: 'Reset@12345678' }).expect(200)).body.accessToken as string;
    await http().get('/api/v1/support/messages').expect(401);
    await http().post('/api/v1/support/messages').set(auth(t)).send({ body: '  ' }).expect(400);
    const image = `data:image/png;base64,${'A'.repeat(60_000)}`;
    await http().post('/api/v1/support/messages').set(auth(t)).send({ body: 'Chào shop', image }).expect(201);
    await http().get('/api/v1/support/staff/conversations').set(auth(t)).expect(403);

    const list = (await http().get('/api/v1/support/staff/conversations').set(auth(adminToken)).expect(200)).body;
    expect(list[0]).toMatchObject({ customerEmail: email, lastMessage: 'Chào shop', unread: 1 });
    await http().post(`/api/v1/support/staff/conversations/${list[0].id}/messages`).set(auth(adminToken)).send({ body: 'Shop nghe ạ' }).expect(201);
    const thread = (await http().get('/api/v1/support/messages?after=0').set(auth(t)).expect(200)).body;
    expect(thread.messages.map((m: { fromStaff: boolean }) => m.fromStaff)).toEqual([false, true]);
    expect(thread.unread).toBe(1);
    await http().post('/api/v1/support/read').set(auth(t)).send({ messageId: thread.messages[1].id }).expect(204);
    expect((await http().get('/api/v1/support/messages').set(auth(t))).body.unread).toBe(0);
  });

  it('tìm không dấu + gợi ý; chức năng chưa cấu hình không làm lỗi', async () => {
    const found = await http().get('/api/v1/products?q=hat thu').expect(200);
    expect(found.body.items[0].slug).toBe('hat-test');
    expect((await http().get('/api/v1/search/suggest?q=thu nghiem').expect(200)).body[0].slug).toBe('hat-test');
    const chat = await http().post('/api/v1/chatbot/message').send({ message: 'xin chào' }).expect(200);
    expect(chat.body.reply).toBeTruthy();
    await http().post('/api/v1/auth/google').send({ idToken: 'abc' }).expect(503);
    await http().post('/api/v1/payments/zalopay/callback').send({ data: '{}', mac: 'x' }).expect(200)
      .expect((r) => expect(r.body.return_code).toBe(-1));
  });

  it('admin quản lý danh mục: tạo, sửa, không xóa được danh mục đang có sản phẩm', async () => {
    const input = { name: 'Thuốc thú y', emoji: '💊', description: '' };
    await http().post('/api/v1/admin/categories').send(input).expect(401);
    const c = (await http().post('/api/v1/admin/categories').set(auth(adminToken)).send(input).expect(201)).body;
    expect(c.slug).toBe('thuoc-thu-y');
    await http().post('/api/v1/admin/categories').set(auth(adminToken)).send(input).expect(409)
      .expect((r) => expect(r.body.code).toBe('CATEGORY_EXISTS'));
    await http().patch(`/api/v1/admin/categories/${c.id}`).set(auth(adminToken)).send({ ...input, name: 'Thuốc' }).expect(200)
      .expect((r) => expect(r.body).toMatchObject({ name: 'Thuốc', slug: 'thuoc-thu-y' }));
    await http().delete(`/api/v1/admin/categories/${c.id}`).set(auth(adminToken)).expect(204);
    const [used] = await ds.query(`SELECT "categoryId" AS id FROM products LIMIT 1`);
    await http().delete(`/api/v1/admin/categories/${used.id}`).set(auth(adminToken)).expect(409);
  });

  it('schema do migration tạo ra khớp hoàn toàn với entity', async () => {
    const diff = await ds.driver.createSchemaBuilder().log();
    expect(diff.upQueries.map((q) => q.query)).toEqual([]);
  });

  it('giỏ hàng theo tài khoản + phí theo khu vực, giao nhanh + nhật ký kho', async () => {
    const t = (await http().post('/api/v1/auth/login').send({ email, password: 'Reset@12345678' }).expect(200)).body.accessToken as string;
    await http().get('/api/v1/cart').expect(401);
    const gone = '00000000-0000-4000-8000-000000000000';
    const put = await http().put('/api/v1/cart').set(auth(t))
      .send({ items: [{ variantId, quantity: 2 }, { variantId: gone, quantity: 1, selected: false }] }).expect(200);
    expect(put.body.items).toEqual([{ variantId, productSlug: 'hat-test', quantity: 2, selected: true }]);
    expect((await http().get('/api/v1/cart').set(auth(t)).expect(200)).body.items).toHaveLength(1);

    await ds.query('UPDATE product_variants SET stock = 5 WHERE id = $1', [variantId]);
    const order = (await http().post('/api/v1/orders').set(auth(t))
      .send({ ...orderBody(1), shippingZone: 'other-province', carrier: 'express' }).expect(201)).body as OrderDto;
    expect(order).toMatchObject({ shippingZone: 'other-province', carrier: 'express', shippingFee: 55000, total: 155000 });
    await http().post(`/api/v1/orders/${order.id}/cancel`).set(auth(t)).expect(200);
    const logs = await ds.query('SELECT change FROM inventory_logs WHERE "orderId" = $1 ORDER BY id', [order.id]);
    expect(logs.map((l: { change: number }) => l.change)).toEqual([-1, 1]);
  });

  it('nhân viên xử lý đơn; admin ghi nhận hoàn tiền; khách không được', async () => {
    const t = (await http().post('/api/v1/auth/login').send({ email, password: 'Reset@12345678' }).expect(200)).body.accessToken as string;
    await ds.query(
      `INSERT INTO users (email, "fullName", "passwordHash", role, "emailVerified") VALUES ('staff.e2e@example.com', 'Nhân viên', $1, 'staff', true)`,
      [await hashPassword('Staff@12345')],
    );
    const staff = (await http().post('/api/v1/auth/login').send({ email: 'staff.e2e@example.com', password: 'Staff@12345' }).expect(200)).body.accessToken as string;
    await ds.query('UPDATE product_variants SET stock = 5 WHERE id = $1', [variantId]);
    const id = ((await http().post('/api/v1/orders').set(auth(t)).send(orderBody(1)).expect(201)).body as OrderDto).id;
    await http().get('/api/v1/staff/orders').set(auth(t)).expect(403);
    await http().get('/api/v1/admin/stats').set(auth(staff)).expect(403);
    await http().get(`/api/v1/staff/orders/${id}`).set(auth(staff)).expect(200);
    await http().patch(`/api/v1/staff/orders/${id}/status`).set(auth(staff)).send({ status: 'processing' }).expect(200);
    await http().post(`/api/v1/admin/orders/${id}/refunded`).set(auth(adminToken)).expect(409);
    await ds.query(`UPDATE orders SET "paymentStatus" = 'refund_pending' WHERE id = $1`, [id]);
    await http().post(`/api/v1/admin/orders/${id}/refunded`).set(auth(staff)).expect(403);
    await http().post(`/api/v1/admin/orders/${id}/refunded`).set(auth(adminToken)).expect(200)
      .expect((r) => expect(r.body.paymentStatus).toBe('refunded'));
  });

  it('lọc, gõ sai, từ đồng nghĩa, thuộc tính sản phẩm, danh mục ẩn, gợi ý cá nhân', async () => {
    const t = (await http().post('/api/v1/auth/login').send({ email, password: 'Reset@12345678' }).expect(200)).body.accessToken as string;
    const slugs = async (qs: string) => (await http().get(`/api/v1/products?${qs}`).expect(200)).body.items.map((p: { slug: string }) => p.slug);
    await ds.query('UPDATE product_variants SET stock = 5 WHERE id = $1', [variantId]);
    expect(await slugs('brand=test&minPrice=50000&maxPrice=150000&inStock=true&sort=popular')).toContain('hat-test');
    expect(await slugs('maxPrice=1000')).toEqual([]);
    expect(await slugs('q=nghiemm')).toContain('hat-test');
    expect(await slugs('q=dog food')).toContain('hat-test');

    const age = (await http().post('/api/v1/admin/terms').set(auth(adminToken)).send({ kind: 'ageStage', name: 'Sơ sinh' }).expect(201)).body;
    const [{ id: productId, categoryId }] = await ds.query(`SELECT id, "categoryId" FROM products WHERE slug = 'hat-test'`);
    await http().patch(`/api/v1/admin/products/${productId}`).set(auth(adminToken)).send({ ageStage: 'Sơ sinh' }).expect(200);
    await http().patch(`/api/v1/admin/terms/${age.id}`).set(auth(adminToken)).send({ name: 'Con non' }).expect(200);
    expect(await slugs('ageStage=Con non')).toEqual(['hat-test']);
    await http().delete(`/api/v1/admin/terms/${age.id}`).set(auth(adminToken)).expect(409);
    expect((await http().get('/api/v1/catalog/facets').expect(200)).body.ageStages).toContain('Con non');

    const [prod2] = await ds.query(
      `INSERT INTO products (slug, name, brand, type, species, "categoryId", emoji) VALUES ('pate-test', 'Pate thử', 'Test', 'product', 'dog', $1, '🥫') RETURNING id`,
      [categoryId],
    );
    await ds.query(`INSERT INTO product_variants ("productId", label, price, stock) VALUES ($1, 'lon', 20000, 3)`, [prod2.id]);
    await http().post('/api/v1/product-views/hat-test').set(auth(t)).expect(204);
    const rec = (await http().get('/api/v1/recommendations').set(auth(t)).expect(200)).body as { slug: string }[];
    expect(rec.map((p) => p.slug)).toContain('pate-test');
    expect(rec.map((p) => p.slug)).not.toContain('hat-test');

    const parent = (await http().post('/api/v1/admin/categories').set(auth(adminToken)).send({ name: 'Nhóm cha', emoji: '📁' }).expect(201)).body;
    const cat = { name: 'Thức ăn', emoji: '🍖', parentId: parent.id };
    await http().patch(`/api/v1/admin/categories/${categoryId}`).set(auth(adminToken)).send(cat).expect(200);
    expect(await slugs('category=nhom-cha')).toContain('hat-test');
    await http().patch(`/api/v1/admin/categories/${parent.id}`).set(auth(adminToken)).send({ name: 'Nhóm cha', emoji: '📁', active: false }).expect(200);
    expect(await slugs('')).toEqual([]);
    await http().get('/api/v1/products/hat-test').expect(404);
    expect((await http().get('/api/v1/categories').expect(200)).body).toEqual([]);
    expect((await http().get('/api/v1/admin/categories').set(auth(adminToken)).expect(200)).body).toHaveLength(2);
    await http().patch(`/api/v1/admin/categories/${parent.id}`).set(auth(adminToken)).send({ name: 'Nhóm cha', emoji: '📁', active: true }).expect(200);
  });

  it('body quá lớn bị từ chối 413', async () => {
    const res = await http().post('/api/v1/auth/login').send({ email, password: 'x'.repeat(64_000) });
    expect(res.status).toBe(413);
    expect(res.body.code).toBe('PAYLOAD_TOO_LARGE');
  });
});
