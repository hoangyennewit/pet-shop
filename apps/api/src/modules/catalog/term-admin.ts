import { Body, Controller, Delete, Get, HttpCode, Inject, Injectable, Param, Patch, Post } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { createTermSchema, termNameSchema, type CreateTermInput, type TermDto } from '@pet-shop/shared';
import { DataSource } from 'typeorm';
import { z } from 'zod';
import { Roles } from '../../common/auth.js';
import { conflict, notFound } from '../../common/errors.js';
import { zod } from '../../common/zod.pipe.js';
import { CatalogTerm, Product } from '../../database/entities.js';

const uuid = z.string().uuid();
/** Cột của sản phẩm tương ứng từng loại thuộc tính. */
const COLUMN = { brand: 'brand', ageStage: 'ageStage', usageNeed: 'usageNeed' } as const;

@Injectable()
export class TermAdminService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  list(): Promise<TermDto[]> {
    return this.ds.getRepository(CatalogTerm).find({ order: { kind: 'ASC', name: 'ASC' } });
  }

  async create(input: CreateTermInput): Promise<TermDto> {
    const repo = this.ds.getRepository(CatalogTerm);
    if (await repo.exists({ where: input })) throw conflict('TERM_EXISTS', 'Mục này đã tồn tại');
    return repo.save(repo.create(input));
  }

  /** Đổi tên thì cập nhật luôn các sản phẩm đang dùng. */
  rename(id: string, name: string): Promise<TermDto> {
    return this.ds.transaction(async (m) => {
      const term = await m.findOne(CatalogTerm, { where: { id } });
      if (!term) throw notFound('TERM_NOT_FOUND', 'Không tìm thấy mục này');
      if (term.name !== name && (await m.exists(CatalogTerm, { where: { kind: term.kind, name } }))) {
        throw conflict('TERM_EXISTS', 'Mục này đã tồn tại');
      }
      await m.update(Product, { [COLUMN[term.kind]]: term.name }, { [COLUMN[term.kind]]: name });
      return m.save(CatalogTerm, Object.assign(term, { name }));
    });
  }

  async remove(id: string): Promise<void> {
    const repo = this.ds.getRepository(CatalogTerm);
    const term = await repo.findOne({ where: { id } });
    if (!term) throw notFound('TERM_NOT_FOUND', 'Không tìm thấy mục này');
    if (await this.ds.getRepository(Product).exists({ where: { [COLUMN[term.kind]]: term.name } })) {
      throw conflict('TERM_IN_USE', 'Đang có sản phẩm dùng mục này nên không thể xóa');
    }
    await repo.delete(id);
  }
}

@Roles('admin')
@Controller('admin/terms')
export class TermAdminController {
  constructor(@Inject(TermAdminService) private readonly service: TermAdminService) {}

  @Get()
  list() {
    return this.service.list();
  }

  @Post()
  create(@Body(zod(createTermSchema)) body: CreateTermInput) {
    return this.service.create(body);
  }

  @Patch(':id')
  rename(@Param('id', zod(uuid)) id: string, @Body(zod(termNameSchema)) body: { name: string }) {
    return this.service.rename(id, body.name);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', zod(uuid)) id: string): Promise<void> {
    await this.service.remove(id);
  }
}
