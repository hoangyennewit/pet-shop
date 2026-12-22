// Tạo các file môi trường còn thiếu để chạy dự án trên máy mới. Không ghi đè file đã có.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(join(root, file), 'utf8');

function create(file, content) {
  if (existsSync(join(root, file))) return console.log(`giữ nguyên  ${file}`);
  writeFileSync(join(root, file), content);
  console.log(`đã tạo      ${file}`);
}

const set = (text, key, value) => text.replace(new RegExp(`^${key}=.*$`, 'm'), () => `${key}=${value}`);
const get = (text, key) => new RegExp(`^${key}=(.*)$`, 'm').exec(text)?.[1].trim();

create('.env', set(read('.env.example'), 'POSTGRES_PASSWORD', randomBytes(16).toString('hex')));

const rootEnv = read('.env');
const user = get(rootEnv, 'POSTGRES_USER') || 'petstore';
const password = get(rootEnv, 'POSTGRES_PASSWORD');
const database = get(rootEnv, 'POSTGRES_DB') || 'petstore_database';
if (!password) throw new Error('.env đang thiếu POSTGRES_PASSWORD');

let apiEnv = read('apps/api/.env.example');
apiEnv = set(apiEnv, 'DATABASE_URL', `postgresql://${user}:${encodeURIComponent(password)}@localhost:5434/${database}`);
apiEnv = set(apiEnv, 'JWT_ACCESS_SECRET', randomBytes(32).toString('hex'));
apiEnv = set(apiEnv, 'GEMINI_API_KEY', '');
create('apps/api/.env', apiEnv);

create('apps/web/.env.local', read('apps/web/.env.example'));
