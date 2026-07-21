校园二手交易平台
==================

一、GitHub 仓库地址
------------------

https://github.com/cbhXSQ1/webproject


二、Docker 启动
---------------

构建并启动：
  docker compose up -d --build

停止：
  docker compose down


三、数据库和资源文件挂载说明
----------------------------

docker-compose.yml 中已配置以下数据卷：

| 卷 | 容器路径 | 说明 |
|----|----------|------|
| backend-data | /app/data | SQLite 数据库文件 data.db |
| backend-uploads | /app/uploads | 商品图片上传目录 |

首次启动后，进入容器生成演示数据：
  docker compose exec backend node seed.js

演示账号：admin / admin123
