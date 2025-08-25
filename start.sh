#!/bin/bash

# 轻量版图片浏览器启动脚本
# 支持启动、重启、停止和局域网访问

# 配置参数
PORT=8787
PID_FILE="server.pid"
LOG_FILE="server.log"
HOST="0.0.0.0"  # 监听所有网络接口，支持局域网访问

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 打印带颜色的消息
print_message() {
    local color=$1
    local message=$2
    echo -e "${color}${message}${NC}"
}

# 获取本机IP地址
get_local_ip() {
    # macOS
    if command -v ifconfig >/dev/null 2>&1; then
        ifconfig | grep -E "inet.*broadcast" | awk '{print $2}' | head -1
    # Linux
    elif command -v hostname >/dev/null 2>&1; then
        hostname -I | awk '{print $1}'
    # 备用方案
    else
        python3 -c "import socket; print(socket.gethostbyname(socket.gethostname()))" 2>/dev/null || echo "127.0.0.1"
    fi
}

# 检查端口是否被占用
check_port() {
    if lsof -Pi :$PORT -sTCP:LISTEN -t >/dev/null 2>&1; then
        return 0  # 端口被占用
    else
        return 1  # 端口可用
    fi
}

# 获取服务器进程PID
get_server_pid() {
    if [ -f "$PID_FILE" ]; then
        cat "$PID_FILE"
    else
        echo ""
    fi
}

# 检查服务器是否运行
is_server_running() {
    local pid=$(get_server_pid)
    # 首先检查PID文件记录的进程
    if [ -n "$pid" ] && ps -p "$pid" > /dev/null 2>&1; then
        return 0  # 服务器运行中
    # 如果PID文件不存在或进程不存在，检查端口是否被占用
    elif check_port; then
        # 检查是否是Python HTTP服务器占用端口
        local port_process=$(lsof -ti:$PORT)
        if [ -n "$port_process" ]; then
            local process_cmd=$(ps -p $port_process -o comm= 2>/dev/null)
            if [[ "$process_cmd" == *"python"* ]]; then
                # 更新PID文件
                echo $port_process > "$PID_FILE"
                return 0  # 找到Python HTTP服务器
            fi
        fi
    fi
    return 1  # 服务器未运行
}

# 启动服务器
start_server() {
    print_message $BLUE "正在启动图片浏览器服务器..."
    
    # 检查当前目录是否有必要文件
    if [ ! -f "index.html" ]; then
        print_message $RED "错误: 在当前目录中找不到 index.html 文件"
        print_message $YELLOW "请确保在项目根目录中运行此脚本"
        exit 1
    fi
    
    # 检查端口是否被占用
    if check_port; then
        print_message $YELLOW "警告: 端口 $PORT 已被占用"
        local pid=$(lsof -ti:$PORT)
        print_message $YELLOW "占用进程 PID: $pid"
        
        # 询问是否要停止占用进程
        read -p "是否要停止占用进程并继续启动? (y/N): " answer
        case $answer in
            [Yy]* )
                print_message $YELLOW "正在停止占用进程..."
                kill -9 $pid 2>/dev/null
                sleep 2
                ;;
            * )
                print_message $RED "启动已取消"
                exit 1
                ;;
        esac
    fi
    
    # 检查Python是否可用
    if command -v python3 >/dev/null 2>&1; then
        PYTHON_CMD="python3"
    elif command -v python >/dev/null 2>&1; then
        PYTHON_CMD="python"
    else
        print_message $RED "错误: 找不到 Python 解释器"
        print_message $YELLOW "请安装 Python 3.x"
        exit 1
    fi
    
    # 启动HTTP服务器
    print_message $BLUE "使用 $PYTHON_CMD 启动服务器..."
    nohup $PYTHON_CMD -m http.server $PORT --bind $HOST > "$LOG_FILE" 2>&1 &
    local server_pid=$!
    
    # 保存PID
    echo $server_pid > "$PID_FILE"
    
    # 等待服务器启动
    sleep 3
    
    # 验证服务器是否成功启动
    if is_server_running; then
        print_message $GREEN "✓ 服务器启动成功!"
        show_access_info
    else
        print_message $RED "✗ 服务器启动失败"
        if [ -f "$LOG_FILE" ]; then
            print_message $YELLOW "错误日志:"
            tail -10 "$LOG_FILE"
        fi
        cleanup_files
        exit 1
    fi
}

# 停止服务器
stop_server() {
    print_message $BLUE "正在停止服务器..."
    
    local pid=$(get_server_pid)
    if [ -n "$pid" ]; then
        if ps -p "$pid" > /dev/null 2>&1; then
            kill "$pid" 2>/dev/null
            sleep 2
            
            # 强制杀死进程如果还在运行
            if ps -p "$pid" > /dev/null 2>&1; then
                kill -9 "$pid" 2>/dev/null
                sleep 1
            fi
            
            print_message $GREEN "✓ 服务器已停止"
        else
            print_message $YELLOW "服务器进程已不存在"
        fi
    else
        print_message $YELLOW "未找到运行中的服务器"
    fi
    
    cleanup_files
}

# 重启服务器
restart_server() {
    print_message $BLUE "正在重启服务器..."
    stop_server
    sleep 2
    start_server
}

# 显示服务器状态
show_status() {
    if is_server_running; then
        local pid=$(get_server_pid)
        print_message $GREEN "✓ 服务器运行中 (PID: $pid)"
        show_access_info
    else
        print_message $RED "✗ 服务器未运行"
    fi
}

# 显示访问信息
show_access_info() {
    local local_ip=$(get_local_ip)
    
    print_message $GREEN "\n=== 访问地址 ==="
    print_message $BLUE "本地访问: http://localhost:$PORT"
    print_message $BLUE "本地访问: http://127.0.0.1:$PORT"
    
    if [ "$local_ip" != "127.0.0.1" ] && [ -n "$local_ip" ]; then
        print_message $YELLOW "局域网访问: http://$local_ip:$PORT"
        print_message $GREEN "✓ 局域网设备可通过上述地址访问"
    else
        print_message $RED "✗ 无法获取局域网IP地址"
    fi
    
    print_message $GREEN "\n=== 使用提示 ==="
    print_message $NC "• 点击 '选择图片文件夹' 开始使用"
    print_message $NC "• 支持 JPEG、PNG、GIF、WebP 等格式"
    print_message $NC "• 移动端支持滑动切换和双击控制"
    print_message $NC "• 按 Ctrl+C 可在终端中停止服务器"
    echo
}

# 清理临时文件
cleanup_files() {
    [ -f "$PID_FILE" ] && rm -f "$PID_FILE"
}

# 显示帮助信息
show_help() {
    print_message $BLUE "轻量版图片浏览器管理脚本"
    echo
    print_message $NC "用法: $0 [选项]"
    echo
    print_message $NC "选项:"
    print_message $NC "  start     启动服务器"
    print_message $NC "  stop      停止服务器"
    print_message $NC "  restart   重启服务器"
    print_message $NC "  status    显示服务器状态"
    print_message $NC "  logs      显示服务器日志"
    print_message $NC "  help      显示此帮助信息"
    echo
    print_message $NC "示例:"
    print_message $YELLOW "  $0 start     # 启动服务器"
    print_message $YELLOW "  $0 restart   # 重启服务器"
    print_message $YELLOW "  $0 status    # 查看状态"
    echo
}

# 显示日志
show_logs() {
    if [ -f "$LOG_FILE" ]; then
        print_message $BLUE "服务器日志 (最近20行):"
        tail -20 "$LOG_FILE"
    else
        print_message $YELLOW "日志文件不存在"
    fi
}

# 信号处理
trap 'print_message $YELLOW "\n接收到中断信号，正在停止服务器..."; stop_server; exit 0' INT TERM

# 主逻辑
case "${1:-start}" in
    "start")
        if is_server_running; then
            print_message $YELLOW "服务器已在运行中"
            show_access_info
        else
            start_server
        fi
        ;;
    "stop")
        stop_server
        ;;
    "restart")
        restart_server
        ;;
    "status")
        show_status
        ;;
    "logs")
        show_logs
        ;;
    "help"|"-h"|"--help")
        show_help
        ;;
    *)
        print_message $RED "无效的选项: $1"
        show_help
        exit 1
        ;;
esac

# 如果是启动模式，保持脚本运行并监控服务器
if [ "${1:-start}" = "start" ] && is_server_running; then
    print_message $BLUE "\n按 Ctrl+C 停止服务器..."
    
    # 监控服务器状态
    while true; do
        if ! is_server_running; then
            print_message $RED "检测到服务器意外停止"
            cleanup_files
            break
        fi
        sleep 5
    done
fi