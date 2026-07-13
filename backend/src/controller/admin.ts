import { Controller, Get, Put, Param, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { AdminService } from '../service/admin';
import { AuthMiddleware } from '../middleware/auth';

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

  private ensureAdmin() {
    if (this.ctx.user.role !== 'admin') {
      const err = new Error('无权限，仅管理员可操作');
      (err as any).status = 403;
      (err as any).code = 'FORBIDDEN';
      throw err;
    }
  }
}