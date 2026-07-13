import { Provide } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entity/user';
import { AppError } from '../error';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';

@Provide()
export class AuthService {
  @InjectEntityModel(User)
  userRepo: Repository<User>;

  async register(username: string, password: string, role: 'user' | 'admin' = 'user') {
    const existing = await this.userRepo.findOne({ where: { username } });
    if (existing) {
      throw new AppError('用户名已存在', 409, 'USERNAME_EXISTS');
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = this.userRepo.create({ username, password: hashed, role });
    const saved = await this.userRepo.save(user);

    const token = jwt.sign(
      { userId: saved.id, username: saved.username, role: saved.role },
      'campus-market-jwt-secret',
      { expiresIn: '7d' },
    );

    return {
      token,
      user: { id: saved.id, username: saved.username, role: saved.role },
    };
  }

  async login(username: string, password: string) {
    const user = await this.userRepo.findOne({ where: { username } });
    if (!user) {
      throw new AppError('用户名或密码错误', 401, 'INVALID_CREDENTIALS');
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      throw new AppError('用户名或密码错误', 401, 'INVALID_CREDENTIALS');
    }

    const token = jwt.sign(
      { userId: user.id, username: user.username, role: user.role },
      'campus-market-jwt-secret',
      { expiresIn: '7d' },
    );

    return {
      token,
      user: { id: user.id, username: user.username, role: user.role },
    };
  }
}
