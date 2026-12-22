import {
  Controller,
  Get,
  Query,
  Req,
} from '@nestjs/common';

import { Public } from '../../common/auth.js';
import { SearchService } from './search.service.js';
import { SearchProductsQueryDto } from './dto/search-products.query.dto.js';
import { SuggestQueryDto } from './dto/suggest.query.dto.js';

@Controller('search')
export class SearchController {
  constructor(
    private readonly searchService: SearchService,
  ) {}

  @Public()
  @Get('products')
  async searchProducts(
    @Query() query: SearchProductsQueryDto,
    @Req() req: any,
  ) {
    const userId = req.user?.id;

    return this.searchService.search(
      {
        query: query.query,
        page: query.page,
        limit: query.limit,
        categoryId: query.categoryId,
        categorySlug: query.categorySlug,
        brandId: query.brandId,
        brandSlug: query.brandSlug,
        petTypeId: query.petTypeId,
        petTypeSlug: query.petTypeSlug,
        minPrice: query.minPrice,
        maxPrice: query.maxPrice,
        inStock: query.inStock,
        sortBy: query.sortBy,
      },
      userId,
    );
  }

  @Public()
  @Get('suggest')
  async suggest(@Query() query: SuggestQueryDto) {
    return {
      query: query.query,
      suggestions: await this.searchService.suggest(
        query.query,
        query.limit,
      ),
    };
  }

  @Get('recommendations')
  async recommendations(@Req() req: any) {
    const userId = req.user?.id;

    if (!userId) {
      return {
        items: [],
        message: 'Login is required for personalized recommendations.',
      };
    }

    return {
      items: await this.searchService.getPersonalizedRecommendations(
        userId,
      ),
    };
  }
}