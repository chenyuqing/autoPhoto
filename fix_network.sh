#!/bin/bash

echo "=== 轻量版图片浏览器网络诊断和修复工具 ==="
echo

# 配置参数
PORT=8787
HOST="0.0.0.0"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_message() {
    local color=$1
    local message=$2
    echo -e "${color}${message}${NC}"
}

# 获取本机IP地址
get_local_ip() {
    if command -v ifconfig >/dev/null 2>&1; then
        ifconfig | grep -E "inet.*broadcast" | awk '{print $2}' | head -1
    elif command -v hostname >/dev/null 2>&1; then
        hostname -I | awk '{print $1}'
    else
        python3 -c "import socket; print(socket.gethostbyname(socket.gethostname()))" 2>/dev/null || echo "127.0.0.1"
    fi
}

# 步骤1: 检查当前端口占用情况
print_message $BLUE "步骤1: 检查端口 $PORT 的占用情况"
if lsof -Pi :$PORT -sTCP:LISTEN -t >/dev/null 2>&1; then
    print_message $YELLOW "端口 $PORT 被以下进程占用："
    lsof -Pi :$PORT -sTCP:LISTEN
    echo
    
    # 显示进程详情
    local pids=$(lsof -ti:$PORT)
    for pid in $pids; do
        print_message $YELLOW "PID $pid 进程信息："
        ps -p $pid -o pid,ppid,cmd
        echo
    done
else
    print_message $GREEN "端口 $PORT 当前未被占用"
fi

echo

# 步骤2: 强制清理所有HTTP服务器进程
print_message $BLUE "步骤2: 清理所有Python HTTP服务器进程"
print_message $YELLOW "正在停止所有可能的服务器进程..."

# 停止通过start.sh启动的服务器
if [ -f "server.pid" ]; then
    local pid=$(cat server.pid)
    if [ -n "$pid" ] && ps -p "$pid" > /dev/null 2>&1; then
        print_message $YELLOW "停止PID $pid (start.sh启动的服务器)"
        kill "$pid" 2>/dev/null
        sleep 1
        if ps -p "$pid" > /dev/null 2>&1; then
            kill -9 "$pid" 2>/dev/null
        fi
    fi
    rm -f server.pid
fi

# 强制停止所有占用8787端口的进程
if lsof -Pi :$PORT -sTCP:LISTEN -t >/dev/null 2>&1; then
    local pids=$(lsof -ti:$PORT)
    for pid in $pids; do
        print_message $YELLOW "强制停止PID $pid"
        kill -9 "$pid" 2>/dev/null
    done
fi

# 等待端口释放
sleep 2

# 再次检查端口状态
if lsof -Pi :$PORT -sTCP:LISTEN -t >/dev/null 2>&1; then
    print_message $RED "错误: 端口 $PORT 仍被占用，无法继续"
    exit 1
else
    print_message $GREEN "✓ 端口 $PORT 已释放"
fi

echo

# 步骤3: 重新启动服务器（正确绑定IPv4）
print_message $BLUE "步骤3: 启动服务器（绑定到IPv4地址）"

if command -v python3 >/dev/null 2>&1; then
    PYTHON_CMD="python3"
elif command -v python >/dev/null 2>&1; then
    PYTHON_CMD="python"
else
    print_message $RED "错误: 找不到Python解释器"
    exit 1
fi

print_message $YELLOW "使用 $PYTHON_CMD 启动HTTP服务器..."
print_message $YELLOW "绑定地址: $HOST:$PORT"

# 启动服务器并保存PID
nohup $PYTHON_CMD -m http.server $PORT --bind $HOST > server.log 2>&1 &
server_pid=$!
echo $server_pid > server.pid

# 等待服务器启动
sleep 3

# 验证服务器启动状态
if ps -p $server_pid > /dev/null 2>&1; then
    print_message $GREEN "✓ 服务器启动成功 (PID: $server_pid)"
    
    # 检查服务器绑定地址
    if grep -q "Serving HTTP on $HOST" server.log; then
        print_message $GREEN "✓ 服务器正确绑定到IPv4地址: $HOST"
    elif grep -q "Serving HTTP on ::" server.log; then
        print_message $RED "⚠ 警告: 服务器绑定到IPv6地址，可能影响局域网访问"
    fi
else
    print_message $RED "✗ 服务器启动失败"
    if [ -f server.log ]; then
        print_message $YELLOW "错误日志:"
        tail -10 server.log
    fi
    exit 1
fi

echo

# 步骤4: 网络连接测试
print_message $BLUE "步骤4: 网络连接测试"

local_ip=$(get_local_ip)

# 测试本地访问
print_message $YELLOW "测试本地访问..."
if curl -s -I http://localhost:$PORT >/dev/null 2>&1; then
    print_message $GREEN "✓ 本地访问正常: http://localhost:$PORT"
else
    print_message $RED "✗ 本地访问失败"
fi

# 测试IPv4访问
print_message $YELLOW "测试IPv4访问..."
if curl -s -I http://127.0.0.1:$PORT >/dev/null 2>&1; then
    print_message $GREEN "✓ IPv4访问正常: http://127.0.0.1:$PORT"
else
    print_message $RED "✗ IPv4访问失败"
fi

# 测试局域网IP访问
print_message $YELLOW "测试局域网IP访问..."
if curl -s -I http://$local_ip:$PORT --connect-timeout 5 >/dev/null 2>&1; then
    print_message $GREEN "✓ 局域网访问正常: http://$local_ip:$PORT"
else
    print_message $RED "✗ 局域网访问失败: http://$local_ip:$PORT"
    print_message $YELLOW "可能的原因："
    print_message $YELLOW "1. 防火墙阻止了连接"
    print_message $YELLOW "2. 服务器未正确绑定到IPv4地址"
    print_message $YELLOW "3. 网络配置问题"
fi

echo

# 步骤5: 防火墙检查和建议
print_message $BLUE "步骤5: 系统配置检查"

# 检查macOS防火墙状态
if command -v /usr/libexec/ApplicationFirewall/socketfilterfw >/dev/null 2>&1; then
    fw_status=$(/usr/libexec/ApplicationFirewall/socketfilterfw --getglobalstate)
    if [[ "$fw_status" == *"enabled"* ]]; then
        print_message $YELLOW "⚠ macOS防火墙已启用，可能阻止局域网访问"
        print_message $YELLOW "建议: 在系统偏好设置 > 安全性与隐私 > 防火墙中允许Python"
    else
        print_message $GREEN "✓ macOS防火墙已禁用"
    fi
fi

echo

# 最终结果和访问信息
print_message $GREEN "=== 服务器访问信息 ==="
print_message $BLUE "本地访问: http://localhost:$PORT"
print_message $BLUE "本地访问: http://127.0.0.1:$PORT"
print_message $BLUE "局域网访问: http://$local_ip:$PORT"

echo
print_message $YELLOW "=== 故障排除建议 ==="
print_message $YELLOW "如果局域网设备仍无法访问，请尝试："
print_message $YELLOW "1. 在Mac上关闭防火墙（系统偏好设置 > 安全性与隐私 > 防火墙）"
print_message $YELLOW "2. 确认局域网设备和Mac在同一网段"
print_message $YELLOW "3. 尝试使用其他设备ping $local_ip 确认网络连通性"
print_message $YELLOW "4. 检查路由器是否有设备隔离设置"

echo
print_message $GREEN "修复脚本执行完成！"