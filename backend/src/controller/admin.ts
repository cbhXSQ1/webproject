import { Controller, Get, Put, Param, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { AdminService } from '../service/admin';
import { AuthMiddleware } from '../middleware/auth';
import { AppError } from '../error';

@Controller('/api/admin', { middleware: [AuthMiddleware] })
export class AdminController {
  @Inject()
  adminService: AdminService;

  @Inject()
  ctx: Context;

  @Get('/products')
  async pendingProducts() {
    this.ensureAdmin();
    const result = await this.adminService.pendingProducts();
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Put('/products/:id/approve')
  async approve(@Param('id') id: string) {
    this.ensureAdmin();
    const result = await this.adminService.approve(parseInt(id));
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Put('/products/:id/reject')
  async reject(@Param('id') id: string) {
    this.ensureAdmin();
    const result = await this.adminService.reject(parseInt(id));
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Get('/products/active')
  async activeProducts() {
    this.ensureAdmin();
    const result = await this.adminService.activeProducts();
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Put('/products/:id/delist')
  async delist(@Param('id') id: string) {
    this.ensureAdmin();
    const result = await this.adminService.delist(parseInt(id));
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  private ensureAdmin() {
    if (this.ctx.user.role !== 'admin') {
      throw new AppError('无权限，仅管理员可操作', 403, 'FORBIDDEN');
    }
  }
}
