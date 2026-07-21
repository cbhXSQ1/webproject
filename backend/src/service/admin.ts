import { Provide } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../entity/product';
import { AppError } from '../error';

@Provide()
export class AdminService {
  @InjectEntityModel(Product)
  productRepo: Repository<Product>;

  async pendingProducts() {
    return this.productRepo.find({
      where: { status: 'pending' },
      relations: ['seller'],
      select: { seller: { id: true, username: true } },
      order: { createdAt: 'DESC' },
    });
  }

  async approve(id: number) {
    const product = await this.productRepo.findOne({ where: { id, status: 'pending' } });
    if (!product) {
      throw new AppError('商品不存在或状态不允许审核', 404, 'PRODUCT_NOT_FOUND');
    }
    product.status = 'active';
    return this.productRepo.save(product);
  }

  async reject(id: number) {
    const product = await this.productRepo.findOne({ where: { id, status: 'pending' } });
    if (!product) {
      throw new AppError('商品不存在或状态不允许审核', 404, 'PRODUCT_NOT_FOUND');
    }
    product.status = 'removed';
    return this.productRepo.save(product);
  }

  async activeProducts() {
    return this.productRepo.find({
      where: { status: 'active' },
      relations: ['seller'],
      select: { seller: { id: true, username: true } },
      order: { createdAt: 'DESC' },
    });
  }

  async delist(id: number) {
    const product = await this.productRepo.findOne({ where: { id, status: 'active' } });
    if (!product) {
      throw new AppError('商品不存在或已下架', 404, 'PRODUCT_NOT_FOUND');
    }
    product.status = 'removed';
    return this.productRepo.save(product);
  }
}
