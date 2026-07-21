import { Provide } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { Repository, Like, FindOptionsWhere } from 'typeorm';
import { Product } from '../entity/product';
import { AppError } from '../error';

interface UpdateProductData {
  title?: string;
  description?: string;
  price?: number;
  category?: string;
  images?: string[];
}

@Provide()
export class ProductService {
  @InjectEntityModel(Product)
  productRepo: Repository<Product>;

  async list(query: { keyword?: string; category?: string; page?: number; pageSize?: number }) {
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

  async detail(id: number): Promise<Product> {
    const product = await this.productRepo.findOne({
      where: { id, status: 'active' },
      relations: ['seller'],
      select: {
        seller: { id: true, username: true },
      },
    });
    if (!product) {
      throw new AppError('商品不存在', 404, 'PRODUCT_NOT_FOUND');
    }
    return product;
  }

  async create(
    data: {
      title: string;
      description?: string;
      price: number;
      category?: string;
      images?: string[];
    },
    sellerId: number,
  ) {
    if (!data.title || data.price == null) {
      throw new AppError('标题和价格为必填项', 400, 'VALIDATION_ERROR');
    }
    const product = this.productRepo.create({
      ...data,
      sellerId,
      status: 'pending',
    });
    return this.productRepo.save(product);
  }

  async update(id: number, data: UpdateProductData, userId: number) {
    const product = await this.productRepo.findOne({ where: { id } });
    if (!product) {
      throw new AppError('商品不存在', 404, 'PRODUCT_NOT_FOUND');
    }
    if (product.sellerId !== userId) {
      throw new AppError('无权编辑此商品', 403, 'FORBIDDEN');
    }
    const allowed = ['title', 'description', 'price', 'category', 'images'] as const;
    for (const key of allowed) {
      if (key in data) {
        (product as unknown as Record<string, unknown>)[key] = data[key];
      }
    }
    return this.productRepo.save(product);
  }

  async remove(id: number, userId: number, role: string) {
    const product = await this.productRepo.findOne({ where: { id } });
    if (!product) {
      throw new AppError('商品不存在', 404, 'PRODUCT_NOT_FOUND');
    }
    if (product.sellerId !== userId && role !== 'admin') {
      throw new AppError('无权下架此商品', 403, 'FORBIDDEN');
    }
    product.status = 'removed';
    return this.productRepo.save(product);
  }

  async addImages(id: number, paths: string[], userId: number) {
    const product = await this.productRepo.findOne({ where: { id } });
    if (!product) {
      throw new AppError('商品不存在', 404, 'PRODUCT_NOT_FOUND');
    }
    if (product.sellerId !== userId) {
      throw new AppError('无权操作', 403, 'FORBIDDEN');
    }
    product.images = [...(product.images || []), ...paths];
    return this.productRepo.save(product);
  }
}
