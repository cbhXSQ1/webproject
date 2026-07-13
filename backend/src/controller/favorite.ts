import { Controller, Get, Post, Del, Body, Param, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { FavoriteService } from '../service/favorite';
import { AuthMiddleware } from '../middleware/auth';

@Controller('/api/favorites', { middleware: [AuthMiddleware] })
export class FavoriteController {
  @Inject()
  favoriteService: FavoriteService;

  @Inject()
  ctx: Context;

  @Post('/')
  async add(@Body() body: { productId: number }) {
    const result = await this.favoriteService.add(this.ctx.user.id, body.productId);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Del('/:productId')
  async remove(@Param('productId') productId: string) {
    const result = await this.favoriteService.remove(this.ctx.user.id, parseInt(productId));
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Get('/')
  async list() {
    const result = await this.favoriteService.list(this.ctx.user.id);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }
}
