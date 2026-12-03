# 智能知识库系统（Knowledge Hub）

面向企业资料分散、新人培训周期长的问题，构建统一的知识库与 AI 问答平台：以 RBAC 权限体系为核心划分文档可见范围，串联文档上传解析、审核发布、全文与向量检索、AI 问答的完整链路。

> 背景：一家千人规模的装修集团，资料散落在 ERP、官网、各部门电脑与纸质文档中，销售新人需要两周才能熟悉业务。

## 技术栈

| 层 | 技术 |
| --- | --- |
| 前端 | React 19 / TypeScript / Vite / Ant Design / React Router |
| 后端 | NestJS 11 / TypeORM / Passport / class-validator / Nodemailer |
| 数据 | PostgreSQL（pgvector）/ MongoDB / Redis |
| 检索与存储 | Elasticsearch（IK 分词）/ Neo4j / RustFS（S3 兼容对象存储） |
| 消息与编排 | RabbitMQ / Docker Compose |

## 功能进度

- [x] 五表 RBAC 权限模型（用户 / 角色 / 权限 / 角色权限 / 用户权限），权限树区分菜单、按钮、接口三类
- [x] 双 Token 鉴权（accessToken + refreshToken），全局 JwtAuthGuard + `@Public` + `@RequirePermission` 守卫链
- [x] 注册与邮箱激活（Redis 短效令牌，消费即删），bcrypt 密码哈希，DTO 全局校验
- [x] 组织架构（团队 / 成员表），登录时计算可访问的 teamIds 作为数据范围
- [x] 文档元数据与审核记录表设计，正文与元数据分库存放
- [x] Docker Compose 编排 PG / Mongo / Redis / RabbitMQ / ES / Kibana / Neo4j / RustFS / pgAdmin
- [ ] 文档上传解析（PDF / Markdown 切片、图片抽取入对象存储）
- [ ] RabbitMQ 异步索引管线（向量化 → pgvector / ES / Neo4j）
- [ ] 混合检索与 Rerank、AI 问答（SSE 流式 + 引用溯源）
- [ ] 后台管理前端页面（文档、用户、角色、团队）

## 目录结构

```
backend/                NestJS 服务端
  src/auth/             登录、双 Token、守卫与装饰器
  src/user/             用户、角色、权限实体与服务
  src/team/             团队与成员、可访问范围计算
  src/document/         文档上传与解析（进行中）
  src/storage/          RustFS 对象存储封装
  src/redis/            Redis 封装
  init-scripts/         PostgreSQL / MongoDB 初始化脚本与种子数据
  docker-compose.yml    本地中间件编排
frontend/               React + TypeScript 后台管理系统
docs/design-notes.md    需求、权限模型、鉴权方案的原始设计笔记
```

## 快速开始

```bash
# 1. 启动中间件
cd backend && docker compose up -d

# 2. 后端
cd backend && pnpm install
cp .env.example .env        # 按需填写数据库、邮箱、对象存储配置
pnpm start:dev              # http://localhost:3000

# 3. 前端
cd frontend && pnpm install && pnpm dev
```

PostgreSQL 首次启动会执行 `init-scripts/postgresql/init.sql`，自动建表并写入测试数据（默认账号 `admin` / `reviewer` / `user`，密码均为 `123456`）。

## 说明

- 仓库中不含任何真实密钥，`.env` 已加入 `.gitignore`，配置项参考 `backend/.env.example`。
- `docker-compose.yml` 中的密码均为本地开发默认值，部署到服务器前请替换。
