import { slugify } from './slug.js';

describe('slugify', () => {
  it('bỏ dấu tiếng Việt và thay ký tự lạ bằng gạch ngang', () => {
    expect(slugify('Hạt Royal Canin Đặc Biệt 2kg!')).toBe('hat-royal-canin-dac-biet-2kg');
  });
  it('luôn trả về giá trị không rỗng', () => {
    expect(slugify('***')).toBe('san-pham');
  });
  it('cắt theo độ dài tối đa mà không để lại gạch ngang cuối', () => {
    const s = slugify('a'.repeat(50) + ' ' + 'b'.repeat(50), 51);
    expect(s.length).toBeLessThanOrEqual(51);
    expect(s.endsWith('-')).toBe(false);
  });
});
