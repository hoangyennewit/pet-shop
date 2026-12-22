import { existsSync } from 'node:fs';
import { z } from 'zod';

/** Giá trị mặc định CHỈ dùng khi phát triển/kiểm thử; production bắt buộc đặt biến môi trường. */
const DEV_JWT_SECRET = 'dev-only-jwt-secret-change-me-0123456789abcdef';
const DEV_OTP_SECRET = 'dev-only-otp-secret-change-me-0123456789abcdef';

const boolFromString = z.enum(['true', 'false']).transform((v) => v === 'true');

const rawSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  DATABASE_URL: z.string().min(1).optional(),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET cần tối thiểu 32 ký tự').optional(),
  OTP_SECRET: z.string().min(32, 'OTP_SECRET cần tối thiểu 32 ký tự').optional(),
  WEB_ORIGIN: z.string().url().optional(),
  SMTP_HOST: z.string().min(1).optional(),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(1025),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().default('PawJoy <no-reply@pawjoy.vn>'),
  SEED_ADMIN_PASSWORD: z.string().optional(),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  THROTTLE_LIMIT: z.coerce.number().int().min(1).default(120),
  AUTH_THROTTLE_LIMIT: z.coerce.number().int().min(1).default(20),
  MIGRATIONS_RUN: boolFromString.default(true),
  // Tùy chọn: để trống thì chức năng tương ứng tắt, phần còn lại vẫn chạy.
  GOOGLE_CLIENT_IDS: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().optional(),
  BANK_ID: z.string().optional(),
  BANK_ACCOUNT_NO: z.string().optional(),
  BANK_ACCOUNT_NAME: z.string().optional(),
  PAYMENT_WEBHOOK_SECRET: z.string().optional(),
  ZALOPAY_APP_ID: z.string().optional(),
  ZALOPAY_KEY1: z.string().optional(),
  ZALOPAY_KEY2: z.string().optional(),
  ZALOPAY_ENDPOINT: z.string().optional(),
  ZALOPAY_CALLBACK_URL: z.string().optional(),
});

export interface Env {
  nodeEnv: 'development' | 'test' | 'production';
  isProduction: boolean;
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  otpSecret: string;
  webOrigin: string;
  smtp: { host: string; port: number; user?: string; pass?: string };
  mailFrom: string;
  seedAdminPassword?: string;
  trustProxy: number;
  throttleLimit: number;
  authThrottleLimit: number;
  migrationsRun: boolean;
  googleClientIds: string[];
  gemini: { apiKey?: string; model: string };
  bank: { id: string; accountNo: string; accountName: string } | null;
  paymentWebhookSecret?: string;
  zalopay: { appId: number; key1: string; key2: string; endpoint: string; callbackUrl?: string } | null;
}

/** Đọc + kiểm tra biến môi trường. Thiếu biến bắt buộc ở production thì ném lỗi ngay (fail fast). */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = rawSchema.safeParse(source);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Cấu hình môi trường không hợp lệ: ${msg}`);
  }
  const e = parsed.data;
  const isProduction = e.NODE_ENV === 'production';
  if (isProduction) {
    const missing = (['DATABASE_URL', 'JWT_SECRET', 'OTP_SECRET', 'WEB_ORIGIN', 'SMTP_HOST'] as const).filter((k) => !e[k]);
    if (missing.length) throw new Error(`Thiếu biến môi trường bắt buộc ở production: ${missing.join(', ')}`);
    if (e.JWT_SECRET === e.OTP_SECRET) throw new Error('JWT_SECRET và OTP_SECRET phải khác nhau');
  }
  return {
    nodeEnv: e.NODE_ENV,
    isProduction,
    port: e.PORT,
    databaseUrl: e.DATABASE_URL ?? 'postgres://petshop:petshop@localhost:5432/petshop',
    jwtSecret: e.JWT_SECRET ?? DEV_JWT_SECRET,
    otpSecret: e.OTP_SECRET ?? DEV_OTP_SECRET,
    webOrigin: (e.WEB_ORIGIN ?? 'http://localhost:3000').replace(/\/+$/, ''),
    smtp: { host: e.SMTP_HOST ?? 'localhost', port: e.SMTP_PORT, user: e.SMTP_USER, pass: e.SMTP_PASS },
    mailFrom: e.MAIL_FROM,
    seedAdminPassword: e.SEED_ADMIN_PASSWORD,
    trustProxy: e.TRUST_PROXY,
    throttleLimit: e.THROTTLE_LIMIT,
    authThrottleLimit: e.AUTH_THROTTLE_LIMIT,
    migrationsRun: e.MIGRATIONS_RUN,
    googleClientIds: (e.GOOGLE_CLIENT_IDS ?? '').split(',').map((id) => id.trim()).filter(Boolean),
    gemini: { apiKey: e.GEMINI_API_KEY || undefined, model: e.GEMINI_MODEL || 'gemini-2.5-flash' },
    bank:
      e.BANK_ID && e.BANK_ACCOUNT_NO && e.BANK_ACCOUNT_NAME
        ? { id: e.BANK_ID, accountNo: e.BANK_ACCOUNT_NO, accountName: e.BANK_ACCOUNT_NAME }
        : null,
    paymentWebhookSecret: e.PAYMENT_WEBHOOK_SECRET || undefined,
    zalopay:
      e.ZALOPAY_APP_ID && e.ZALOPAY_KEY1 && e.ZALOPAY_KEY2
        ? {
            appId: Number(e.ZALOPAY_APP_ID),
            key1: e.ZALOPAY_KEY1,
            key2: e.ZALOPAY_KEY2,
            endpoint: (e.ZALOPAY_ENDPOINT || 'https://sb-openapi.zalopay.vn/v2').replace(/\/+$/, ''),
            callbackUrl: e.ZALOPAY_CALLBACK_URL || undefined,
          }
        : null,
  };
}

let cached: Env | undefined;

/** Nạp file .env (nếu có, không ghi đè biến đã đặt) rồi trả cấu hình đã kiểm tra. */
export function getEnv(): Env {
  if (!cached) {
    if (existsSync('.env')) process.loadEnvFile('.env');
    cached = loadEnv();
  }
  return cached;
}

export function resetEnvCache(): void {
  cached = undefined;
}
