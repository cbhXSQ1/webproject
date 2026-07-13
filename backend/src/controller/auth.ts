import { Controller, Post, Body, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { AuthService } from '../service/auth';

@Controller('/api/auth')
export class AuthController {
  @Inject()
  authService: AuthService;

  @Inject()
  ctx: Context;

  @Post('/register')
  async register(@Body() body: { username: string; password: string }) {
    const result = await this.authService.register(body.username, body.password);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Post('/login')
  async login(@Body() body: { username: string; password: string }) {
    const result = await this.authService.login(body.username, body.password);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }
}