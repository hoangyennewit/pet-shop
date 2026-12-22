import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PRODUCTS, productImage } from './seed-data.js';

describe('ảnh sản phẩm mẫu', () => {
  it('mỗi sản phẩm đều có file ảnh trong web/public', () => {
    const webPublic = new URL('../../../../web/public', import.meta.url);
    const missing = PRODUCTS.map((p) => productImage(p.slug)).filter((path) => !existsSync(fileURLToPath(webPublic) + path));
    expect(missing).toEqual([]);
  });
});
