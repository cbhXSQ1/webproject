import { Controller, Get, Post, Put, Del, Body, Query, Param, Inject, Files } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { ProductService } from '../service/product';
import { AuthMiddleware } from '../middleware/auth';
import { join } from 'path';
import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { v4 as uuid } from 'uuid';

const uploadDir = join(__dirname, '../../uploads');

interface UploadedFile {
  filename: string;
  data: Buffer;
}

@Controller('/api/products')
export class ProductController {
  @Inject()
  productService: ProductService;

  @Inject()
  ctx: Context;

  @Get('/')
  async list(
    @Query('keyword') keyword?: string,
    @Query('category') category?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const result = await this.productService.list({
      keyword,
      category,
      page: page ? parseInt(page) : 1,
      pageSize: pageSize ? parseInt(pageSize) : 20,
    });
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Get('/:id')
  async detail(@Param('id') id: string) {
    const result = await this.productService.detail(parseInt(id));
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Post('/', { middleware: [AuthMiddleware] })
  async create(
    @Body() body: { title: string; description?: string; price: number; category?: string },
  ) {
    const result = await this.productService.create(body, this.ctx.user.id);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Put('/:id', { middleware: [AuthMiddleware] })
  async update(
    @Param('id') id: string,
    @Body() body: { title?: string; description?: string; price?: number; category?: string },
  ) {
    const result = await this.productService.update(parseInt(id), body, this.ctx.user.id);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Del('/:id', { middleware: [AuthMiddleware] })
  async remove(@Param('id') id: string) {
    const result = await this.productService.remove(
      parseInt(id),
      this.ctx.user.id,
      this.ctx.user.role,
    );
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Post('/:id/images', { middleware: [AuthMiddleware] })
  async uploadImages(@Param('id') id: string, @Files() files: UploadedFile[]) {
    if (!files || files.length === 0) {
      return {
        success: false,
        message: '请上传至少一个文件',
        code: 'NO_FILE',
        requestId: this.ctx.requestId,
      };
    }
    if (!existsSync(uploadDir)) {
      mkdirSync(uploadDir, { recursive: true });
    }

    const paths: string[] = [];
    for (const file of files) {
      const ext = file.filename.split('.').pop();
      const filename = `${uuid()}.${ext}`;
      const filepath = join(uploadDir, filename);
      writeFileSync(filepath, file.data);
      paths.push(`/uploads/${filename}`);
    }

    const result = await this.productService.addImages(parseInt(id), paths, this.ctx.user.id);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }
}
