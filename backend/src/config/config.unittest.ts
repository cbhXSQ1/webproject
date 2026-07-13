import { join } from 'path';

export default {
  typeorm: {
    dataSource: {
      default: {
        type: 'better-sqlite3',
        database: join(__dirname, '../../data-test.db'),
        synchronize: true,
        logging: false,
        entities: ['**/entity/*.ts'],
      },
    },
  },
};
