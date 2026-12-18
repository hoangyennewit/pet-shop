import { loadEnv } from './env.js';

const prod = {
  NODE_ENV: 'production',
  DATABASE_URL: 'postgres://u:p@db:5432/x',
  JWT_SECRET: 'j'.repeat(40),
  OTP_SECRET: 'o'.repeat(40),
  WEB_ORIGIN: 'https://pawjoy.example',
  SMTP_HOST: 'smtp.example',
};

describe('cấu hình môi trường', () => {
  it('dev có mặc định', () => {
    const e = loadEnv({} as NodeJS.ProcessEnv);
    expect(e.isProduction).toBe(false);
    expect(e.port).toBe(3001);
    expect(e.otpSecret.length).toBeGreaterThanOrEqual(32);
  });

  it('production thiếu secret/origin thì fail fast', () => {
    expect(() => loadEnv({ NODE_ENV: 'production' } as NodeJS.ProcessEnv)).toThrow(/JWT_SECRET.*OTP_SECRET.*WEB_ORIGIN/);
    const { JWT_SECRET: _omit, ...rest } = prod;
    expect(() => loadEnv(rest as NodeJS.ProcessEnv)).toThrow(/JWT_SECRET/);
  });

  it('production đủ biến thì hợp lệ', () => {
    expect(loadEnv(prod as unknown as NodeJS.ProcessEnv).isProduction).toBe(true);
  });

  it('secret quá ngắn hoặc trùng nhau bị từ chối', () => {
    expect(() => loadEnv({ ...prod, OTP_SECRET: 'short' } as unknown as NodeJS.ProcessEnv)).toThrow(/OTP_SECRET/);
    expect(() => loadEnv({ ...prod, OTP_SECRET: prod.JWT_SECRET } as unknown as NodeJS.ProcessEnv)).toThrow(/khác nhau/);
  });

  it('WEB_ORIGIN bỏ dấu / cuối', () => {
    expect(loadEnv({ WEB_ORIGIN: 'http://localhost:3000/' } as unknown as NodeJS.ProcessEnv).webOrigin).toBe('http://localhost:3000');
  });
});
