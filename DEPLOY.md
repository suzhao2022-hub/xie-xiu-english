# 邪修英语 - 部署指南

## 前置要求

服务器需要安装：
- Node.js >= 18
- npm
- nginx
- pm2 (`npm install -g pm2`)
- git

## 首次部署

### 1. 服务器准备

```bash
# 安装 Node.js (如果没有)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash -
sudo apt-get install -y nodejs

# 安装 pm2 和 nginx
npm install -g pm2
sudo apt-get install -y nginx

# 创建项目目录
sudo mkdir -p /var/www/xiexiu-english
sudo chown $USER:$USER /var/www/xiexiu-english
```

### 2. 拉取代码

```bash
cd /var/www/xiexiu-english
git clone <你的仓库地址> .
```

### 3. 安装依赖 & 构建

```bash
npm install
npm run build:all
```

### 4. 创建数据目录

```bash
mkdir -p data/audio
```

### 5. 配置 Nginx

```bash
# 复制 Nginx 配置
sudo cp nginx.conf.example /etc/nginx/sites-available/xiexiu
sudo ln -sf /etc/nginx/sites-available/xiexiu /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# 修改域名
sudo nano /etc/nginx/sites-available/xiexiu
# 将 your-domain.com 替换为你的实际域名

# 测试并重载
sudo nginx -t
sudo systemctl reload nginx
```

### 6. 启动服务

```bash
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup  # 按提示执行，设置开机自启
```

### 7. 验证

浏览器访问 `http://你的域名`，应该能看到邪修英语首页。

- 用户端: `http://你的域名/`
- 管理后台: `http://你的域名/admin.html`
- 默认管理员: `admin` / `admin123` （登录后请立即修改密码）

## 更新部署

以后每次更新代码，只需在服务器上执行：

```bash
cd /var/www/xiexiu-english
bash deploy.sh
```

或手动：

```bash
git pull
npm install
npm run build:all
pm2 restart xiexiu-english
```

## 常用命令

```bash
pm2 status                  # 查看服务状态
pm2 logs xiexiu-english     # 查看日志
pm2 restart xiexiu-english  # 重启服务
pm2 stop xiexiu-english     # 停止服务
pm2 monit                   # 实时监控
```

## 数据库备份

数据库文件位于 `/var/www/xiexiu-english/data/xiexiu.db`

`deploy.sh` 每次部署会自动备份到 `data/backups/` 目录。

手动备份：

```bash
cp data/xiexiu.db data/backups/xiexiu.db.$(date +%Y%m%d)
```

## 后续: 配置 HTTPS

```bash
# 安装 certbot
sudo apt-get install -y certbot python3-certbot-nginx

# 自动获取并配置证书
sudo certbot --nginx -d your-domain.com

# 证书自动续期已自动配置，也可手动测试：
sudo certbot renew --dry-run
```
