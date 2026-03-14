#!/bin/bash
set -e

# ──────────────────────────────────────────
# 環境配置
# ──────────────────────────────────────────
SERVER="${DEPLOY_HOST:-ecs@14.103.95.77}"
REMOTE_PATH="${DEPLOY_PATH:-/home/ecs/worldcraft}"

# 域名配置（內網，立即生效）
INTERNAL_DOMAIN="worldcraft.internal-app.imaginewithu.com"
PUBLIC_DOMAIN=""

# 鏡像配置
IMAGE_NAME="worldcraft:latest"

echo "=========================================="
echo "Worldcraft Traefik 一键部署"
echo "=========================================="
echo "配置信息:"
echo "  服务器: $SERVER"
echo "  远程路径: $REMOTE_PATH"
echo "  内网域名: $INTERNAL_DOMAIN"
[ -n "$PUBLIC_DOMAIN" ] && echo "  外网域名: $PUBLIC_DOMAIN"
echo ""
echo "构建策略: 在服务器上构建（避免 ARM/x86 跨平台问题）"
echo ""

# ──────────────────────────────────────────
# 步骤 1: 上传源码到服务器
# ──────────────────────────────────────────
echo "步骤 1/5: 上传源码到服务器..."
ssh "$SERVER" "mkdir -p $REMOTE_PATH/data/worlds $REMOTE_PATH/data/uploads"

rsync -az --progress \
  --exclude='.git' \
  --exclude='node_modules' \
  --exclude='dist' \
  --exclude='data' \
  --exclude='*.tar.gz' \
  --exclude='*.log' \
  --exclude='.env' \
  ./ "$SERVER:$REMOTE_PATH/src/"

# ──────────────────────────────────────────
# 步骤 2: 在服务器上构建镜像
# ──────────────────────────────────────────
echo "步骤 2/5: 在服务器上构建 Docker 镜像..."
ssh "$SERVER" << BUILDSSH
set -e
cd $REMOTE_PATH/src
docker build -t $IMAGE_NAME .
echo "✅ 镜像构建完成"
BUILDSSH

# ──────────────────────────────────────────
# 步骤 3: 复制 docker-compose 到数据目录
# ──────────────────────────────────────────
echo "步骤 3/5: 配置 docker-compose..."
ssh "$SERVER" "cp $REMOTE_PATH/src/docker-compose.yml $REMOTE_PATH/docker-compose.yml"

# ──────────────────────────────────────────
# 步骤 4: 启动服务
# ──────────────────────────────────────────
echo "步骤 4/5: 启动容器..."
ssh "$SERVER" << DEPLOYSSH
set -e
cd $REMOTE_PATH
docker compose down 2>/dev/null || true
docker compose up -d
sleep 3
docker compose ps
DEPLOYSSH

# ──────────────────────────────────────────
# 步骤 5: 完成
# ──────────────────────────────────────────
echo ""
echo "步骤 5/5: 部署完成 ✅"
echo ""

if [ -n "$INTERNAL_DOMAIN" ]; then
    echo "🌐 内网访问地址: http://$INTERNAL_DOMAIN"
fi

if [ -n "$PUBLIC_DOMAIN" ]; then
    echo "🌍 外网访问地址: http://$PUBLIC_DOMAIN"
    echo ""
    echo "⚠️  提醒：外网域名需运维同事配置 DNS + ALB 后才能访问"
fi

echo ""
echo "📋 常用运维命令："
echo "  查看日志:    ssh $SERVER 'docker logs -f worldcraft'"
echo "  重启服务:    ssh $SERVER 'cd $REMOTE_PATH && docker compose restart'"
echo "  查看状态:    ssh $SERVER 'cd $REMOTE_PATH && docker compose ps'"
echo "  查看数据:    ssh $SERVER 'ls $REMOTE_PATH/data/worlds'"
