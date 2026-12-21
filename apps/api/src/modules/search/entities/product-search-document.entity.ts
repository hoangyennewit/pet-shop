import {
  Column,
  Entity,
  PrimaryColumn,
} from 'typeorm';

@Entity({ name: 'product_search_docs' })
export class ProductSearchDocumentEntity {
  @PrimaryColumn('uuid', { name: 'product_id' })
  productId!: string;

  @Column()
  slug!: string;

  @Column()
  name!: string;

  @Column('uuid', { name: 'category_id' })
  categoryId!: string;

  @Column({ name: 'category_name' })
  categoryName!: string;

  @Column({ name: 'category_slug' })
  categorySlug!: string;

  @Column('uuid', {
    name: 'brand_id',
    nullable: true,
  })
  brandId!: string | null;

  @Column('varchar', { name: 'brand_name', nullable: true })
  brandName!: string | null;

  @Column('varchar', { name: 'brand_slug', nullable: true })
  brandSlug!: string | null;

  @Column('numeric', { name: 'min_price' })
  minPrice!: number;

  @Column('numeric', { name: 'max_price' })
  maxPrice!: number;

  @Column('boolean', { name: 'in_stock' })
  inStock!: boolean;

  @Column('text', { name: 'thumbnail_url', nullable: true })
  thumbnailUrl!: string | null;

  @Column('numeric', { name: 'avg_rating' })
  avgRating!: number;

  @Column('integer', { name: 'review_count' })
  reviewCount!: number;

  @Column('integer', { name: 'sold_count' })
  soldCount!: number;

  @Column('text', { name: 'name_norm' })
  nameNorm!: string;

  @Column('text', { name: 'search_text' })
  searchText!: string;
}