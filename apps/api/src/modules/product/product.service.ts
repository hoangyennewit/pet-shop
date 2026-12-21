import { Injectable } from '@nestjs/common';
import { ProductRepository } from './product.repository.js';
import type { ProductRow } from './interfaces/product-row.interface.js';

type PetType = 'Chó' | 'Mèo' | 'Chó & Mèo' | 'Khác';
type AgeStage = 'Nhỏ (< 1 tuổi)' | 'Trưởng thành' | 'Lớn tuổi' | 'Mọi độ tuổi';
type UsageNeed = 'Dinh dưỡng' | 'Vệ sinh' | 'Đồ chơi' | 'Phụ kiện';
type CategoryColor = 'orange' | 'purple' | 'blue' | 'teal' | 'amber';

@Injectable()
export class ProductService {
  constructor(private readonly products: ProductRepository) {}

  async findAll(includeHidden = false) {
    const rows = await this.products.findActiveProducts(includeHidden);
    return rows.map((row, index) => this.toProduct(row, index));
  }

  private toProduct(row: ProductRow, index: number) {
    const petType = this.getPetType(row.petTypeSlugs);

    return {
      id: row.id,
      variantId: row.variantId,
      sku: row.sku,
      name: row.name,
      category: row.category,
      categoryColor: this.getCategoryColor(petType),
      brand: row.brand ?? 'Thương hiệu khác',
      petType,
      ageStage: this.getAgeStage(row.ageStageSlugs),
      usageNeed: this.getUsageNeed(row),
      price: Number(row.price),
      ...(row.originalPrice ? { originalPrice: Number(row.originalPrice) } : {}),
      stock: row.stock,
      status: row.status,
      image: this.getImage(row.image, row.categorySlug),
      isFeatured: index < 8,
      ...(row.variantLabel !== 'Mặc định'
        ? { variantLabel: row.variantLabel }
        : {}),
    };
  }

  private getPetType(slugs: string[] | null): PetType {
    const hasDog = slugs?.includes('cho') ?? false;
    const hasCat = slugs?.includes('meo') ?? false;
    if (hasDog && hasCat) return 'Chó & Mèo';
    if (hasDog) return 'Chó';
    if (hasCat) return 'Mèo';
    return 'Khác';
  }

  private getAgeStage(slugs: string[] | null): AgeStage {
    if (!slugs?.length || slugs.includes('moi-lua-tuoi')) return 'Mọi độ tuổi';
    if (slugs.includes('con-non')) return 'Nhỏ (< 1 tuổi)';
    if (slugs.includes('truong-thanh')) return 'Trưởng thành';
    return 'Lớn tuổi';
  }

  private getUsageNeed(row: ProductRow): UsageNeed {
    const groups = row.usageNeedGroups ?? [];
    if (groups.includes('Dinh dưỡng')) return 'Dinh dưỡng';
    if (groups.includes('Vệ sinh')) return 'Vệ sinh';
    if (groups.some((group) => group.toLocaleLowerCase('vi').includes('vui chơi'))) {
      return 'Đồ chơi';
    }

    if (/thuc-an|pate|banh-thuong/.test(row.categorySlug)) return 'Dinh dưỡng';
    if (/ve-sinh|cat-ve-sinh|sua-tam/.test(row.categorySlug)) return 'Vệ sinh';
    if (/do-choi/.test(row.categorySlug)) return 'Đồ chơi';
    return 'Phụ kiện';
  }

  private getCategoryColor(petType: PetType): CategoryColor {
    if (petType === 'Mèo') return 'purple';
    if (petType === 'Chó & Mèo') return 'teal';
    if (petType === 'Khác') return 'blue';
    return 'orange';
  }

  private getImage(image: string | null, categorySlug: string): string {
    if (image && !image.includes('cdn.example.com')) return image;
    if (categorySlug.includes('pate')) return '/products/pate-whiskas-ca-ngu-400g.png';
    if (categorySlug.includes('banh-thuong')) return '/products/banh-thuong-ga-100g.png';
    if (categorySlug.includes('do-choi')) return '/products/bong-cao-su-gam-cho-m.png';
    if (/ve-sinh|cat-ve-sinh|sua-tam/.test(categorySlug)) {
      return '/products/khay-ve-sinh-makar-medium.png';
    }
    if (/chuong|nem/.test(categorySlug)) return '/products/nha-cay-meo-3-tang.png';
    return '/products/hat-kho-royal-canin-2kg.png';
  }
}
