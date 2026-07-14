import { join } from 'path';

export default {
  keys: 'campus-market-secret-key-2024',
  koa: {
    port: 7001,
  },
  typeorm: {
    dataSource: {
      default: {
        type: 'better-sqlite3',
        database: join(__dirname, '../../data.db'),
        synchronize: true,
        logging: false,
        entities: ['**/entity/*.ts', '**/entity/*.js'],
      },
    },
  },
  upload: {
    mode: 'file',
    fileSize: '10mb',
    whitelist: ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
    tmpdir: join(__dirname, '../../uploads/tmp'),
    cleanTimeout: 5 * 60 * 1000,
  },
  staticFile: {
    dirs: {
      default: {
        prefix: '/uploads/',
        dir: join(__dirname, '../../uploads'),
      },
    },
  },
  jwt: {
    secret: 'campus-market-jwt-secret',
    expiresIn: '7d',
  },
};
