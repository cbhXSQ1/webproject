import { join } from 'path';

export default {
  midwayLogger: {
    default: {
      disableConsole: true,
    },
  },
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
