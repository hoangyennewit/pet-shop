import {
  Controller,
  Post,
} from '@nestjs/common';

import { Roles } from '../../common/auth.js';
import { SearchReindexService } from './indexing/search-reindex.service.js';

@Roles('admin')
@Controller('admin/search')
export class SearchAdminController {
  constructor(
    private readonly searchReindexService: SearchReindexService,
  ) {}

  @Post('reindex')
  async reindex() {
    await this.searchReindexService.reindexAll();

    return {
      success: true,
      message: 'Search indexes refreshed successfully.',
    };
  }
}