import { Provide } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { Repository, Like, FindOptionsWhere } from 'typeorm';
import { Product } from '../entity/product';

@Provide()
export class ProductService {
  @InjectEntityModel(Product)
  productRepo: Repository<Product>;

  async list(query: {
    keyword?: string;
    category?: string;
    page?: number;
    pageSize?: number;
  }) {
    const { keyword, category, page = 1, pageSize = 20 } = query;
    const where: FindOptionsWhere<Product> = { status: 'active' };

    if (keyword) {
      where.title = Like(`%${keyword}%`);
    }
    if (category) {
      where.category = category;
    }

    const [items, total] = await this.productRepo.findAndCount({
      where,
      relations: ['seller'],
      select: {
        seller: { id: true, username: true },
      },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return { items, total, page, pageSize };
  }

  async detail(id: number) {
    const product = await this.productRepo.findOne({
      where: { id },
      relations: ['seller'],
      select: {
        seller: { id: true, username: true },
      },
    });
    if (!product) {
      const err = new Error('商品不存在');
      (err as any).status = 404;
      (err as any).code = 'PRODUCT_NOT_FOUND';
      throw err;
    }
    return product;
  }

  async create(data: { title: string; description?: string; price: number; category?: string; images?: string[] }, sellerId: number) {
    if (!data.title || data.price == null) {
      const err = new Error('标题和价格为必填项');
      (err as any).status = 400;
      (err as any).code = 'VALIDATION_ERROR';
      throw err;
    }
    const product = this.productRepo.create({
      ...data,
      sellerId,
      status: 'pending',
    });
    return this.productRepo.save(product);
  }

  async update(id: number, data: Partial<Product>, userId: number) {
    const product = await this.productRepo.findOne({ where: { id } });
    if (!product) {
      const err = new Error('商品不存在');
      (err as any).status = 404;
      (err as any).code = 'PRODUCT_NOT_FOUND';
      throw err;
    }
    if (product.sellerId !== userId) {
      const err = new Error('无权编辑此商品');
      (err as any).status = 403;
      (err as any).code = 'FORBIDDEN';
      throw err;
    }
    const allowed = ['title', 'description', 'price', 'category', 'images'];
    for (const key of allowed) {
      if (key in data) {
        (product as any)[key] = (data as any)[key];
      }
    }
    return this.productRepo.save(product);
  }

  async remove(id: number, userId: number, role: string) {
    const product = await this.productRepo.findOne({ where: { id } });
    if (!product) {
      const err = new Error('商品不存在');
      (err as any).status = 404;
      (err as any).code = 'PRODUCT_NOT_FOUND';
      throw err;
    }
    if (product.sellerId !== userId && role !== 'admin') {
      const err = new Error('无权下架此商品');
      (err as any).status = 403;
      (err as any).code = 'FORBIDDEN';
      throw err;
    }
    product.status = 'removed';
    return this.productRepo.save(product);
  }

  async addImages(id: number, paths: string[], userId: number) {
    const product = await this.productRepo.findOne({ where: { id } });
    if (!product) {
      const err = new Error('商品不存在');
      (err as any).status = 404;
      (err as any).code = 'PRODUCT_NOT_FOUND';
      throw err;
    }
    if (product.sellerId !== userId) {
      const err = new Error('无权操作');
      (err as any).status = 403;
      (err as any).code = 'FORBIDDEN';
      throw err;
    }
    product.images = [...(product.images || []), ...paths];
    return this.productRepo.save(product);
  }
}