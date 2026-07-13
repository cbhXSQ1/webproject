import { Provide } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entity/user';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';

@Provide()
export class AuthService {
  @InjectEntityModel(User)
  userRepo: Repository<User>;

  async register(username: string, password: string) {
    const existing = await this.userRepo.findOne({ where: { username } });
    if (existing) {
      const err = new Error('用户名已存在');
      (err as any).status = 409;
      (err as any).code = 'USERNAME_EXISTS';
      throw err;
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = this.userRepo.create({ username, password: hashed, role: 'user' });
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
      const err = new Error('用户名或密码错误');
      (err as any).status = 401;
      (err as any).code = 'INVALID_CREDENTIALS';
      throw err;
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      const err = new Error('用户名或密码错误');
      (err as any).status = 401;
      (err as any).code = 'INVALID_CREDENTIALS';
      throw err;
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