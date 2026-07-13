import { Provide } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { Repository } from 'typeorm';
import { Favorite } from '../entity/favorite';
import { AppError } from '../error';

@Provide()
export class FavoriteService {
  @InjectEntityModel(Favorite)
  favoriteRepo: Repository<Favorite>;

  async add(userId: number, productId: number) {
    const existing = await this.favoriteRepo.findOne({ where: { userId, productId } });
    if (existing) {
      throw new AppError('已收藏', 409, 'ALREADY_FAVORITED');
    }
    const fav = this.favoriteRepo.create({ userId, productId });
    return this.favoriteRepo.save(fav);
  }

  async remove(userId: number, productId: number) {
    const result = await this.favoriteRepo.delete({ userId, productId });
    if (result.affected === 0) {
      throw new AppError('未收藏', 404, 'NOT_FAVORITED');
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
