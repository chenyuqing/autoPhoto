@echo off
chcp 65001 >nul
title 轻量版图片浏览器 - 安装向导

echo.
echo ╔══════════════════════════════════════════════╗
echo ║          轻量版图片浏览器 - 安装向导          ║
echo ║                                              ║
echo ║  🖼️  简洁轻量的在线图片浏览器                ║
echo ║  🚀  支持自动轮播和手动控制                  ║
echo ║  📱  完美适配移动端和桌面端                  ║
echo ╚══════════════════════════════════════════════╝
echo.

:: 检查文件完整性
echo [1/4] 正在检查文件完整性...
set "missing_files="

if not exist "index.html" (
    set "missing_files=%missing_files% index.html"
)
if not exist "styles.css" (
    set "missing_files=%missing_files% styles.css"
)
if not exist "script.js" (
    set "missing_files=%missing_files% script.js"
)
if not exist "start.bat" (
    set "missing_files=%missing_files% start.bat"
)

if not "%missing_files%"=="" (
    echo [错误] 缺少必要文件:%missing_files%
    echo.
    echo 请确保所有文件都已正确解压到当前目录
    pause
    exit /b 1
)

echo ✅ 文件完整性检查通过
echo.

:: 检测运行环境
echo [2/4] 正在检测运行环境...

set "has_node=0"
set "has_python3=0" 
set "has_python=0"

where node >nul 2>&1
if %errorlevel% == 0 (
    set "has_node=1"
    echo ✅ 检测到 Node.js
)

where python >nul 2>&1
if %errorlevel% == 0 (
    python --version 2>&1 | find "Python 3" >nul
    if %errorlevel% == 0 (
        set "has_python3=1"
        echo ✅ 检测到 Python 3
    ) else (
        set "has_python=1"
        echo ⚠️  检测到 Python (可能是2.x版本)
    )
)

if %has_node%==0 if %has_python3%==0 if %has_python==0 (
    echo ⚠️  未检测到 Node.js 或 Python 环境
    echo 💡 不用担心，仍可直接在浏览器中使用
)

echo.

:: 创建桌面快捷方式
echo [3/4] 是否创建桌面快捷方式？
set /p create_shortcut="创建桌面快捷方式? (y/N): "

if /i "%create_shortcut%"=="y" (
    echo 正在创建桌面快捷方式...
    
    :: 获取当前路径
    set "current_path=%cd%"
    
    :: 创建启动快捷方式
    echo Set WshShell = WScript.CreateObject("WScript.Shell") > "%temp%\create_shortcut.vbs"
    echo Set Shortcut = WshShell.CreateShortcut("%userprofile%\Desktop\图片浏览器.lnk") >> "%temp%\create_shortcut.vbs"
    echo Shortcut.TargetPath = "%current_path%\start.bat" >> "%temp%\create_shortcut.vbs"
    echo Shortcut.WorkingDirectory = "%current_path%" >> "%temp%\create_shortcut.vbs"
    echo Shortcut.IconLocation = "%current_path%\index.html,0" >> "%temp%\create_shortcut.vbs"
    echo Shortcut.Description = "轻量版图片浏览器" >> "%temp%\create_shortcut.vbs"
    echo Shortcut.Save >> "%temp%\create_shortcut.vbs"
    
    cscript //nologo "%temp%\create_shortcut.vbs"
    del "%temp%\create_shortcut.vbs"
    
    echo ✅ 桌面快捷方式创建成功
) else (
    echo ⏭️  跳过创建桌面快捷方式
)

echo.

:: 完成安装
echo [4/4] 安装完成！
echo.
echo ╔══════════════════════════════════════════════╗
echo ║                  安装成功！                  ║
echo ╚══════════════════════════════════════════════╝
echo.
echo 🎉 轻量版图片浏览器已安装完成
echo.
echo 📖 使用方法：
echo    1. 双击运行 start.bat（推荐）
echo    2. 双击打开 index.html
if /i "%create_shortcut%"=="y" (
echo    3. 使用桌面快捷方式「图片浏览器」
)
echo.
echo 📚 使用说明：
echo    - 查看「Windows使用说明.md」获取详细说明
echo    - 查看「README.md」了解完整功能
echo.
echo 🔧 环境建议：
if %has_node%==1 (
echo    ✅ Node.js 已安装 - 推荐使用
) else if %has_python3%==1 (
echo    ✅ Python 3 已安装 - 推荐使用
) else if %has_python==1 (
echo    ⚠️  建议升级到 Python 3 以获得最佳体验
) else (
echo    💡 如需局域网访问，建议安装 Python 3 或 Node.js
echo       Python 3: https://python.org
echo       Node.js:  https://nodejs.org
)
echo.

set /p start_now="现在启动图片浏览器? (y/N): "
if /i "%start_now%"=="y" (
    echo.
    echo 🚀 正在启动...
    start.bat
) else (
    echo.
    echo 💡 稍后可双击 start.bat 或桌面快捷方式启动
)

echo.
echo 按任意键退出安装程序...
pause >nul