校园二手交易平台
==================

一、GitHub 仓库地址
------------------

[填写仓库地址]
私有仓库需邀请：sunshinezxf@hotmail.com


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


四、Web 服务公网访问地址
------------------------

（无）