import { Provide, Inject } from '@midwayjs/core';
import { InjectEntityModel, InjectDataSource } from '@midwayjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Order } from '../entity/order';
import { Product } from '../entity/product';

@Provide()
export class OrderService {
  @InjectEntityModel(Order)
  orderRepo: Repository<Order>;

  @InjectEntityModel(Product)
  productRepo: Repository<Product>;

  @InjectDataSource()
  dataSource: DataSource;

  async create(buyerId: number, productId: number) {
    return this.dataSource.transaction(async (manager) => {
      const result = await manager.update(
        Product,
        { id: productId, status: 'active' },
        { status: 'sold' },
      );

      if (result.affected === 0) {
        const err = new Error('商品已售出或不存在');
        (err as any).status = 409;
        (err as any).code = 'PRODUCT_SOLD';
        throw err;
      }

      const order = manager.create(Order, {
        buyerId,
        productId,
        status: 'pending',
      });

      try {
        return await manager.save(order);
      } catch (e: any) {
        if (e.code === 'SQLITE_CONSTRAINT' || e.message?.includes('UNIQUE')) {
          const err = new Error('商品已售出');
          (err as any).status = 409;
          (err as any).code = 'PRODUCT_SOLD';
          throw err;
        }
        throw e;
      }
    });
  }

  async listByUser(userId: number) {
    return this.orderRepo.find({
      where: { buyerId: userId },
      relations: ['product'],
      order: { createdAt: 'DESC' },
    });
  }

  async listBySeller(userId: number) {
    return this.orderRepo.find({
      where: { product: { sellerId: userId } },
      relations: ['product', 'buyer'],
      select: { buyer: { id: true, username: true } },
      order: { createdAt: 'DESC' },
    });
  }

  async detail(id: number) {
    const order = await this.orderRepo.findOne({
      where: { id },
      relations: ['product', 'buyer'],
      select: { buyer: { id: true, username: true } },
    });
    if (!order) {
      const err = new Error('订单不存在');
      (err as any).status = 404;
      (err as any).code = 'ORDER_NOT_FOUND';
      throw err;
    }
    return order;
  }

  async cancel(id: number, userId: number) {
    return this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, {
        where: { id },
        relations: ['product'],
      });
      if (!order) {
        const err = new Error('订单不存在');
        (err as any).status = 404;
        (err as any).code = 'ORDER_NOT_FOUND';
        throw err;
      }
      if (order.buyerId !== userId) {
        const err = new Error('无权取消');
        (err as any).status = 403;
        (err as any).code = 'FORBIDDEN';
        throw err;
      }
      if (order.status !== 'pending') {
        const err = new Error('订单状态不允许取消');
        (err as any).status = 400;
        (err as any).code = 'INVALID_STATUS';
        throw err;
      }

      const updateResult = await manager.update(
        Order,
        { id, status: 'pending' },
        { status: 'cancelled' },
      );
      if (updateResult.affected === 0) {
        const err = new Error('订单状态已变更，取消失败');
        (err as any).status = 409;
        (err as any).code = 'CONCURRENT_MODIFICATION';
        throw err;
      }

      order.status = 'cancelled';
      await manager.update(Product, { id: order.productId }, { status: 'active' });
      return order;
    });
  }
}