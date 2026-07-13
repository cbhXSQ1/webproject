import { Provide } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { Repository } from 'typeorm';
import { Favorite } from '../entity/favorite';

@Provide()
export class FavoriteService {
  @InjectEntityModel(Favorite)
  favoriteRepo: Repository<Favorite>;

  async add(userId: number, productId: number) {
    const existing = await this.favoriteRepo.findOne({ where: { userId, productId } });
    if (existing) {
      const err = new Error('已收藏');
      (err as any).status = 409;
      (err as any).code = 'ALREADY_FAVORITED';
      throw err;
    }
    const fav = this.favoriteRepo.create({ userId, productId });
    return this.favoriteRepo.save(fav);
  }

  async remove(userId: number, productId: number) {
    const result = await this.favoriteRepo.delete({ userId, productId });
    if (result.affected === 0) {
      const err = new Error('未收藏');
      (err as any).status = 404;
      (err as any).code = 'NOT_FAVORITED';
      throw err;
    }
    return { deleted: true };
  }

  async list(userId: number) {
    return this.favoriteRepo.find({
      where: { userId },
      relations: ['product'],
      order: { createdAt: 'DESC' },
    });
  }
}