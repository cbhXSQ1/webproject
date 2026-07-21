import { Provide } from '@midwayjs/core';
import { InjectEntityModel, InjectDataSource } from '@midwayjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Order } from '../entity/order';
import { Product } from '../entity/product';
import { AppError } from '../error';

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
        throw new AppError('商品已售出或不存在', 409, 'PRODUCT_SOLD');
      }

      const order = manager.create(Order, {
        buyerId,
        productId,
        status: 'pending',
      });

      try {
        return await manager.save(order);
      } catch (e: unknown) {
        const err = e as { code?: string; message?: string };
        if (err.code === 'SQLITE_CONSTRAINT' || err.message?.includes('UNIQUE')) {
          throw new AppError('商品已售出', 409, 'PRODUCT_SOLD');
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
      throw new AppError('订单不存在', 404, 'ORDER_NOT_FOUND');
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
        throw new AppError('订单不存在', 404, 'ORDER_NOT_FOUND');
      }
      if (order.buyerId !== userId) {
        throw new AppError('无权取消', 403, 'FORBIDDEN');
      }
      if (order.status !== 'pending') {
        throw new AppError('订单状态不允许取消', 400, 'INVALID_STATUS');
      }

      await manager.update(Product, { id: order.productId }, { status: 'active' });
      await manager.delete(Order, { id });
      return { cancelled: true, productId: order.productId };
    });
  }

  async complete(id: number, userId: number) {
    const order = await this.orderRepo.findOne({ where: { id } });
    if (!order) {
      throw new AppError('订单不存在', 404, 'ORDER_NOT_FOUND');
    }
    if (order.buyerId !== userId) {
      throw new AppError('无权操作', 403, 'FORBIDDEN');
    }
    if (order.status !== 'pending') {
      throw new AppError('订单状态不允许此操作', 400, 'INVALID_STATUS');
    }
    order.status = 'completed';
    return this.orderRepo.save(order);
  }
}
