import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class SearchProductsQueryDto {
  @IsString()
  @MaxLength(200)
  query!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsString()
  categorySlug?: string;

  @IsOptional()
  @IsUUID()
  brandId?: string;

  @IsOptional()
  @IsString()
  brandSlug?: string;

  @IsOptional()
  @IsUUID()
  petTypeId?: string;

  @IsOptional()
  @IsString()
  petTypeSlug?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice?: number;

  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true ? true : value === "false" || value === false ? false : value)
  @IsBoolean()
  inStock?: boolean;

  @IsOptional()
  @IsIn(['relevance', 'price_asc', 'price_desc', 'popular', 'newest'])
  sortBy: 'relevance' | 'price_asc' | 'price_desc' | 'popular' | 'newest' =
    'relevance';
}