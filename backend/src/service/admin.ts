import { Provide } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../entity/product';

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
      const err = new Error('商品不存在或状态不允许审核');
      (err as any).status = 404;
      (err as any).code = 'PRODUCT_NOT_FOUND';
      throw err;
    }
    product.status = 'active';
    return this.productRepo.save(product);
  }

  async reject(id: number) {
    const product = await this.productRepo.findOne({ where: { id, status: 'pending' } });
    if (!product) {
      const err = new Error('商品不存在或状态不允许审核');
      (err as any).status = 404;
      (err as any).code = 'PRODUCT_NOT_FOUND';
      throw err;
    }
    product.status = 'removed';
    return this.productRepo.save(product);
  }
}