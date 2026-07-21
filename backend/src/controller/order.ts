import { Controller, Get, Post, Put, Body, Param, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { OrderService } from '../service/order';
import { AuthMiddleware } from '../middleware/auth';

@Controller('/api/orders')
export class OrderController {
  @Inject()
  orderService: OrderService;

  @Inject()
  ctx: Context;

  @Post('/', { middleware: [AuthMiddleware] })
  async create(@Body() body: { productId: number }) {
    const result = await this.orderService.create(this.ctx.user.id, body.productId);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Get('/', { middleware: [AuthMiddleware] })
  async list() {
    const asBuyer = await this.orderService.listByUser(this.ctx.user.id);
    const asSeller =
      this.ctx.user.role === 'admin' ? [] : await this.orderService.listBySeller(this.ctx.user.id);
    return { success: true, data: { asBuyer, asSeller }, requestId: this.ctx.requestId };
  }

  @Get('/:id', { middleware: [AuthMiddleware] })
  async detail(@Param('id') id: string) {
    const result = await this.orderService.detail(parseInt(id));
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Put('/:id/cancel', { middleware: [AuthMiddleware] })
  async cancel(@Param('id') id: string) {
    const result = await this.orderService.cancel(parseInt(id), this.ctx.user.id);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Put('/:id/complete', { middleware: [AuthMiddleware] })
  async complete(@Param('id') id: string) {
    const result = await this.orderService.complete(parseInt(id), this.ctx.user.id);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }
}
