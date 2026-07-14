const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'data.db'));

// 创建表
db.exec(`
  CREATE TABLE IF NOT EXISTS user (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(10) DEFAULT 'user',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS product (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    images TEXT,
    category VARCHAR(50),
    status VARCHAR(20) DEFAULT 'pending',
    sellerId INTEGER REFERENCES user(id),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS "order" (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    buyerId INTEGER REFERENCES user(id),
    productId INTEGER REFERENCES product(id) UNIQUE,
    status VARCHAR(20) DEFAULT 'pending',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS favorite (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER REFERENCES user(id),
    productId INTEGER REFERENCES product(id),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(userId, productId)
  );
`);

const hash = (pw) => bcrypt.hashSync(pw, 10);

// 用户
const insertUser = db.prepare('INSERT INTO user (username, password, role) VALUES (?, ?, ?)');
insertUser.run('admin', hash('admin123'), 'admin');
insertUser.run('seller', hash('123456'), 'user');
insertUser.run('buyer', hash('123456'), 'user');

// 商品
const insertProduct = db.prepare(
  'INSERT INTO product (title, description, price, category, status, sellerId) VALUES (?, ?, ?, ?, ?, ?)'
);
// 已上架的商品
insertProduct.run('高等数学第七版', '几乎全新，只用了一学期', 25, '书籍', 'active', 2);
insertProduct.run('机械键盘 Cherry MX', '青轴，用了半年，键帽有点打油', 150, '电子', 'active', 2);
insertProduct.run('宿舍用小冰箱', '50L，制冷正常，毕业出', 200, '生活', 'active', 2);
insertProduct.run('iPad Air 4 64G', '屏幕完好，电池健康 85%，带充电器', 1800, '电子', 'active', 2);
insertProduct.run('考研英语真题 2024', '只做了前三套，后面全新', 15, '书籍', 'active', 2);
insertProduct.run('吉他 Yamaha F310', '入门神器，琴弦新换的', 400, '其他', 'active', 2);

// 待审核的商品
insertProduct.run('待审核商品示例', '这个商品需要管理员审核后才能上架', 99, '其他', 'pending', 2);

// 已售出的商品
insertProduct.run('二手自行车', '已售出，仅作展示', 300, '生活', 'sold', 2);

console.log('演示数据已写入 data.db');
console.log('  admin / admin123');
console.log('  seller / 123456');
console.log('  buyer / 123456');
console.log('  6 个已上架商品 + 1 个待审核 + 1 个已售出');
db.close();