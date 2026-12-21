import { Injectable } from '@nestjs/common';
import { CatalogRepository } from './catalog.repository.js';

@Injectable()
export class CatalogService {
  constructor(private readonly catalog: CatalogRepository) {}

  async getMetadata() {
    const [categories, brands, petTypes, ageStages, usageNeeds] =
      await Promise.all([
        this.catalog.findCategories(),
        this.catalog.findBrands(),
        this.catalog.findPetTypes(),
        this.catalog.findAgeStages(),
        this.catalog.findUsageNeeds(),
      ]);

    return {
      categories: categories.map((item) => ({
        ...item,
        icon: item.parentId ? '🐾' : '📦',
        iconBg: item.parentId
          ? 'bg-orange-100 text-orange-600'
          : 'bg-amber-100 text-amber-600',
      })),
      brands,
      petTypes,
      ageStages,
      usageNeeds,
    };
  }
}
