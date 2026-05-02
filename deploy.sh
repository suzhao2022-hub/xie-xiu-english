#!/bin/bash
set -e

APP_DIR="/var/www/xiexiu-english"
BACKUP_DIR="$APP_DIR/data/backups"

echo "=== 邪修英语 部署脚本 ==="

# 1. 拉取最新代码
echo "[1/5] 拉取最新代码..."
cd "$APP_DIR"
git pull origin main

# 2. 安装依赖
echo "[2/5] 安装依赖..."
npm install --production=false

# 3. 构建
echo "[3/5] 构建前端+后端..."
npm run build:all

# 4. 备份数据库
echo "[4/5] 备份数据库..."
mkdir -p "$BACKUP_DIR"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
cp data/xiexiu.db "$BACKUP_DIR/xiexiu.db.$TIMESTAMP" 2>/dev/null || true

# 5. 重启服务
echo "[5/5] 重启服务..."
if pm2 describe xiexiu-english > /dev/null 2>&1; then
  pm2 restart xiexiu-english
else
  pm2 start ecosystem.config.cjs
fi
pm2 save

echo "=== 部署完成! ==="
echo "服务运行在 http://localhost:3001"
echo "通过 Nginx 访问: http://your-domain.com"
