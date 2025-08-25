@echo off
chcp 65001 >nul
echo 轻量版图片浏览器 - Windows启动脚本
echo =====================================
echo.

:: 检查当前目录是否有必要文件
if not exist "index.html" (
    echo [错误] 找不到 index.html 文件
    echo 请确保在项目根目录中运行此脚本
    pause
    exit /b 1
)

:: 设置端口
set PORT=8787

echo [信息] 正在检测可用的HTTP服务器...
echo.

:: 方法1: 检查Node.js
where node >nul 2>&1
if %errorlevel% == 0 (
    echo [检测] 找到 Node.js，使用 http-server
    echo [启动] 正在启动服务器...
    echo.
    echo 访问地址: http://localhost:%PORT%
    echo 按 Ctrl+C 停止服务器
    echo.
    npx http-server -p %PORT% --silent
    goto :end
)

:: 方法2: 检查Python 3
where python >nul 2>&1
if %errorlevel% == 0 (
    python --version 2>&1 | find "Python 3" >nul
    if %errorlevel% == 0 (
        echo [检测] 找到 Python 3，使用内置HTTP服务器
        echo [启动] 正在启动服务器...
        echo.
        echo 访问地址: http://localhost:%PORT%
        echo 按 Ctrl+C 停止服务器
        echo.
        python -m http.server %PORT%
        goto :end
    )
)

:: 方法3: 检查Python (可能是Python 2)
where python >nul 2>&1
if %errorlevel% == 0 (
    echo [检测] 找到 Python，尝试使用HTTP服务器
    echo [启动] 正在启动服务器...
    echo.
    echo 访问地址: http://localhost:%PORT%
    echo 按 Ctrl+C 停止服务器
    echo.
    python -m SimpleHTTPServer %PORT% 2>nul || python -m http.server %PORT%
    goto :end
)

:: 方法4: 直接用浏览器打开
echo [信息] 未检测到 Node.js 或 Python
echo [建议] 直接在浏览器中打开文件
echo.
echo 选择以下方式之一:
echo.
echo 1. 双击 index.html 文件直接打开
echo 2. 安装 Python 3 (推荐): https://python.org
echo 3. 安装 Node.js: https://nodejs.org
echo.
echo [提示] 直接打开文件也可以使用所有功能
echo [提示] 只有需要局域网访问时才需要HTTP服务器
echo.

set /p choice="是否直接用默认浏览器打开 index.html? (y/N): "
if /i "%choice%"=="y" (
    echo [启动] 正在打开浏览器...
    start index.html
) else (
    echo [提示] 您可以手动双击 index.html 文件开始使用
)

:end
echo.
pause