校园二手交易平台
==================

一、GitHub 仓库地址
------------------
https://github.com/cbhXSQ1/webproject


二、Docker 启动
---------------

1. 加载镜像（需在 .tar 文件所在目录执行）：

   docker load -i webproject-backend.tar
   docker load -i webproject-frontend.tar

2. 启动所有服务：

   docker compose up -d

3. 停止：

   docker compose down

4. 首次启动后，进入后端容器生成演示数据：

   docker compose exec backend node seed.js

   演示账号：admin / admin123


三、数据库和资源文件挂载说明
----------------------------

docker-compose.yml 中已声明以下命名卷：

| 卷名称                                     | 容器内路径      |      用途           |
|-------------------------------------|------------------|------------------|
| webproject_backend-data       | /app/data       | SQLite 数据库  |
| webproject_backend-uploads  | /app/uploads  | 用户上传图片    |

容器删除后数据不丢失。如需彻底清除数据：docker compose down -v


四、公网访问
------------

无。本服务仅监听 localhost，前端 http://localhost:3000 ，后端 http://localhost:7001。


五、课程改进建议
---------------

即便有ai，在五天里入门这个web开发的相关技术的难度依然极大。能否简化教学任务，比如将前端，后端，通信与性能三部分拆分开来，只讲其中的一个，这样比全靠ai搓完所有的东西要好。
关于为什么要用ai，我个人的看法是因为听不懂，找不到从哪里开始就只能完全ai托管。我试过将ppt给ai进行罗列提纲，但是效果不尽人意，而且内容也相当繁杂庞大。这一点我觉得可否复用以前的提纲式PPT或者不要让ai生成，经过几门课程的洗礼发现ai生成的ppt在理解上就是灾难，容易把一整个技术栈的内容混在一起，只适合提升不适合入门。