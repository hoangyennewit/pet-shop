export class QueryNormalizer {
  static normalize(input: string): string {
    return input
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');
  }

  static tokenize(input: string): string[] {
    return this.normalize(input)
      .split(' ')
      .filter((word) => word.length > 0);
  }

  static isValidQuery(input: string): boolean {
    return this.normalize(input).length > 0;
  }
}