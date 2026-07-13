import { Configuration, App } from '@midwayjs/core';
import * as koa from '@midwayjs/koa';
import * as typeorm from '@midwayjs/typeorm';
import * as upload from '@midwayjs/upload';
import * as staticFile from '@midwayjs/static-file';
import { join } from 'path';
import { Application } from '@midwayjs/koa';
import { RequestIdMiddleware } from './middleware/requestId';
import { GlobalErrorFilter } from './filter/error';

@Configuration({
  imports: [koa, typeorm, upload, staticFile],
  importConfigs: [join(__dirname, './config')],
})
export class MainConfiguration {
  @App('koa')
  app!: Application;

  async onReady() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.app.useMiddleware([RequestIdMiddleware] as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.app.useFilter([GlobalErrorFilter] as any);
  }
}
