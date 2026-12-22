import { Body, Controller, Delete, Get, HttpCode, Inject, Injectable, Param, Patch, Post } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { categoryInputSchema, type CategoryDto, type CategoryInput } from '@pet-shop/shared';
import { Repository } from 'typeorm';
import { z } from 'zod';
import { Roles } from '../../common/auth.js';
import { AppError, badRequest, notFound } from '../../common/errors.js';
import { slugify } from '../../common/utils/slug.js';
import { zod } from '../../common/zod.pipe.js';
import { Category, Product } from '../../database/entities.js';
import { toCategoryDto } from './catalog.service.js';

const uuid = z.string().uuid();
@Injectable()
export class CategoryAdminService {
  constructor(
    @InjectRepository(Category) private readonly categories: Repository<Category>,
    @InjectRepository(Product) private readonly products: Repository<Product>,
  ) {}

  /** Gồm cả danh mục đang ẩn. */
  async list(): Promise<CategoryDto[]> {
    return (await this.categories.find({ order: { position: 'ASC', name: 'ASC' } })).map(toCategoryDto);
  }

  /** Chỉ cho một cấp cha-con. */
  private async checkParent(parentId: string | null | undefined, id?: string): Promise<void> {
    if (!parentId) return;
    const parent = await this.categories.findOne({ where: { id: parentId } });
    const hasChildren = id ? await this.categories.exists({ where: { parentId: id } }) : false;
    if (!parent || parent.parentId || parentId === id || hasChildren) {
      throw badRequest('CATEGORY_PARENT_INVALID', 'Danh mục cha không hợp lệ (chỉ hỗ trợ một cấp)');
    }
  }

  async create(input: CategoryInput): Promise<CategoryDto> {
    await this.checkParent(input.parentId);
    const slug = slugify(input.name, 60);
    if (!slug || (await this.categories.exists({ where: { slug } }))) {
      throw new AppError(409, 'CATEGORY_EXISTS', 'Danh mục này đã tồn tại');
    }
    const last = await this.categories.maximum('position');
    return toCategoryDto(await this.categories.save({ ...input, slug, position: (last ?? 0) + 1 }));
  }

  /** Giữ nguyên slug để đường dẫn cửa hàng đã chia sẻ không bị hỏng. */
  async update(id: string, input: CategoryInput): Promise<CategoryDto> {
    const category = await this.categories.findOne({ where: { id } });
    if (!category) throw notFound('CATEGORY_NOT_FOUND', 'Không tìm thấy danh mục');
    await this.checkParent(input.parentId, id);
    return toCategoryDto(await this.categories.save(Object.assign(category, input)));
  }

  async remove(id: string): Promise<void> {
    if (await this.products.exists({ where: { categoryId: id } })) {
      throw new AppError(409, 'CATEGORY_IN_USE', 'Danh mục đang có sản phẩm nên không thể xóa');
    }
    const res = await this.categories.delete(id);
    if (!res.affected) throw notFound('CATEGORY_NOT_FOUND', 'Không tìm thấy danh mục');
  }
}

@Roles('admin')
@Controller('admin/categories')
export class CategoryAdminController {
  constructor(@Inject(CategoryAdminService) private readonly service: CategoryAdminService) {}

  @Get()
  list() {
    return this.service.list();
  }

  @Post()
  create(@Body(zod(categoryInputSchema)) body: CategoryInput) {
    return this.service.create(body);
  }

  @Patch(':id')
  update(@Param('id', zod(uuid)) id: string, @Body(zod(categoryInputSchema)) body: CategoryInput) {
    return this.service.update(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', zod(uuid)) id: string): Promise<void> {
    await this.service.remove(id);
  }
}
