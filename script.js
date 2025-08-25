class ImageViewer {
    constructor() {
        this.images = [];
        this.currentIndex = 0;
        this.isPlaying = false;
        this.slideInterval = null;
        this.intervalDuration = 3000; // 默认3秒
        this.progressInterval = null;
        this.startTime = 0;
        
        // 全屏模式相关
        this.isFullscreen = false;          // 桌面全屏状态
        this.isWebFullscreen = false;       // 网页内全屏状态
        this.fullscreenTimeout = null;      // 桌面全屏提示超时器
        this.webFullscreenTimeout = null;   // 网页内全屏提示超时器
        
        // 触摸手势相关
        this.touchStartX = 0;
        this.touchStartY = 0;
        this.touchEndX = 0;
        this.touchEndY = 0;
        this.lastTouchTime = 0;
        this.minSwipeDistance = 50; // 最小滑动距离
        
        this.initElements();
        this.bindEvents();
        this.setupFullscreenListener();
    }

    initElements() {
        // 获取DOM元素，添加存在性检查
        this.folderInput = document.getElementById('folderInput');
        this.selectFolderBtn = document.getElementById('selectFolderBtn');
        this.imageContainer = document.getElementById('imageContainer');
        this.imageControls = document.getElementById('imageControls');
        this.prevBtn = document.getElementById('prevBtn');
        this.playPauseBtn = document.getElementById('playPauseBtn');
        this.nextBtn = document.getElementById('nextBtn');
        this.webFullscreenBtn = document.getElementById('webFullscreenBtn');
        this.fullscreenBtn = document.getElementById('fullscreenBtn');
        this.intervalInput = document.getElementById('intervalInput');
        this.imageIndex = document.getElementById('imageIndex');
        this.imageName = document.getElementById('imageName');
        this.progressBar = document.getElementById('progressBar');
        this.progressFill = document.getElementById('progressFill');
        this.loading = document.getElementById('loading');
        this.errorMessage = document.getElementById('errorMessage');
        this.dismissError = document.getElementById('dismissError');
        this.fullscreenHint = document.getElementById('fullscreenHint');
        this.container = document.querySelector('.container');
        
        // 文件夹路径相关元素
        this.folderPath = document.getElementById('folderPath');
        this.folderPathText = document.getElementById('folderPathText');
        this.changeFolderBtn = document.getElementById('changeFolderBtn');
        
        // 检查关键元素是否存在
        const requiredElements = [
            'folderInput', 'selectFolderBtn', 'imageContainer', 'imageControls',
            'prevBtn', 'playPauseBtn', 'nextBtn', 'webFullscreenBtn', 'fullscreenBtn',
            'intervalInput', 'imageIndex', 'imageName', 'progressBar', 'progressFill',
            'loading', 'errorMessage', 'dismissError', 'fullscreenHint', 'container'
        ];
        
        const missingElements = requiredElements.filter(name => !this[name]);
        if (missingElements.length > 0) {
            console.error('缺少必要的DOM元素:', missingElements);
            throw new Error(`初始化失败：缺少DOM元素: ${missingElements.join(', ')}`);
        }
    }

    bindEvents() {
        // 保存事件处理器引用以便清理
        this.boundHandlers = {
            selectFolder: () => this.selectFolder(),
            handleFolderSelect: (e) => this.handleFolderSelect(e),
            previousImage: () => this.previousImage(),
            nextImage: () => this.nextImage(),
            togglePlayPause: () => this.togglePlayPause(),
            toggleWebFullscreen: () => this.toggleWebFullscreen(),
            toggleFullscreen: () => this.toggleFullscreen(),
            updateInterval: (e) => this.updateInterval(e),
            hideError: () => this.hideError(),
            handleKeyPress: (e) => this.handleKeyPress(e),
            handleTouchStart: (e) => this.handleTouchStart(e),
            handleTouchMove: (e) => this.handleTouchMove(e),
            handleTouchEnd: (e) => this.handleTouchEnd(e),
            handleImageClick: (e) => this.handleImageClick(e),
            handleFullscreenChange: () => this.handleFullscreenChange()
        };
        
        // 绑定事件监听器
        this.selectFolderBtn.addEventListener('click', this.boundHandlers.selectFolder);
        this.folderInput.addEventListener('change', this.boundHandlers.handleFolderSelect);
        this.prevBtn.addEventListener('click', this.boundHandlers.previousImage);
        this.nextBtn.addEventListener('click', this.boundHandlers.nextImage);
        this.playPauseBtn.addEventListener('click', this.boundHandlers.togglePlayPause);
        this.webFullscreenBtn.addEventListener('click', this.boundHandlers.toggleWebFullscreen);
        this.fullscreenBtn.addEventListener('click', this.boundHandlers.toggleFullscreen);
        this.intervalInput.addEventListener('change', this.boundHandlers.updateInterval);
        this.dismissError.addEventListener('click', this.boundHandlers.hideError);
        
        // 文件夹路径相关事件
        if (this.changeFolderBtn) {
            this.changeFolderBtn.addEventListener('click', this.boundHandlers.selectFolder);
        }

        // 键盘快捷键
        document.addEventListener('keydown', this.boundHandlers.handleKeyPress);
        
        // 移动端触摸手势
        this.bindTouchEvents();
    }

    selectFolder() {
        this.folderInput.click();
    }

    // 自然排序方法，正确处理文件名中的数字
    naturalSort(str1, str2) {
        // 将字符串分解为数字和非数字部分
        const splitAlphaNum = (str) => {
            // 使用正则表达式将数字和非数字部分分开
            return str.match(/\d+|\D+/g) || [];
        };
        
        const parts1 = splitAlphaNum(str1.toLowerCase());
        const parts2 = splitAlphaNum(str2.toLowerCase());
        
        const maxLength = Math.max(parts1.length, parts2.length);
        
        for (let i = 0; i < maxLength; i++) {
            const part1 = parts1[i] || '';
            const part2 = parts2[i] || '';
            
            // 检查是否为数字
            const isNum1 = /^\d+$/.test(part1);
            const isNum2 = /^\d+$/.test(part2);
            
            if (isNum1 && isNum2) {
                // 两个都是数字，按数值比较
                const num1 = parseInt(part1, 10);
                const num2 = parseInt(part2, 10);
                if (num1 !== num2) {
                    return num1 - num2;
                }
            } else if (isNum1) {
                // 只有第一个是数字，数字排在字母前
                return -1;
            } else if (isNum2) {
                // 只有第二个是数字，数字排在字母前
                return 1;
            } else {
                // 两个都是字母，按字符串比较
                const result = part1.localeCompare(part2);
                if (result !== 0) {
                    return result;
                }
            }
        }
        
        return 0;
    }

    async handleFolderSelect(event) {
        const files = Array.from(event.target.files);
        
        if (files.length === 0) {
            this.showError('未选择任何文件');
            return;
        }

        this.showLoading(true);
        
        try {
            // 获取文件夹路径并显示
            const folderPath = this.extractFolderPath(files[0]);
            this.showFolderPath(folderPath);
            
            // 过滤图片文件，优化检测逻辑
            const supportedExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'];
            const imageFiles = files.filter(file => {
                // 优先检查MIME类型
                if (file.type && file.type.startsWith('image/')) {
                    return true;
                }
                
                // 如果MIME类型不可用或不准确，再检查文件扩展名
                const extension = file.name.toLowerCase().split('.').pop();
                return supportedExtensions.includes(extension);
            });

            if (imageFiles.length === 0) {
                throw new Error('所选文件夹中未找到支持的图片文件');
            }

            // 按文件名自然排序（支持数字正确排序）
            imageFiles.sort((a, b) => this.naturalSort(a.name, b.name));

            // 预加载图片
            this.images = await this.preloadImages(imageFiles);
            
            if (this.images.length === 0) {
                throw new Error('无法加载任何图片文件');
            }

            this.currentIndex = 0;
            this.showImageControls();
            this.displayCurrentImage();
            this.updateImageInfo();
            this.startSlideshow();

        } catch (error) {
            this.showError(error.message);
        } finally {
            this.showLoading(false);
        }
    }

    async preloadImages(files) {
        const loadedImages = [];
        
        for (let i = 0; i < files.length; i++) {
            try {
                const imageData = await this.loadImage(files[i]);
                loadedImages.push(imageData);
            } catch (error) {
                console.warn(`无法加载图片 ${files[i].name}:`, error);
            }
        }
        
        return loadedImages;
    }

    loadImage(file) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            const url = URL.createObjectURL(file);
            
            // 创建清理函数
            const cleanup = () => {
                URL.revokeObjectURL(url);
            };
            
            // 设置超时机制防止长时间挂起
            const timeout = setTimeout(() => {
                cleanup();
                reject(new Error(`图片加载超时: ${file.name}`));
            }, 30000); // 30秒超时
            
            img.onload = () => {
                clearTimeout(timeout);
                resolve({
                    element: img,
                    name: file.name,
                    url: url,
                    size: file.size,
                    cleanup: cleanup
                });
            };
            
            img.onerror = () => {
                clearTimeout(timeout);
                cleanup();  // 立即清理
                reject(new Error(`无法加载图片: ${file.name}`));
            };
            
            img.src = url;
        });
    }

    displayCurrentImage() {
        if (this.images.length === 0) return;

        const currentImage = this.images[this.currentIndex];
        this.displayImageWithFadeEffect(currentImage);
        this.updateImageInfo();
    }

    displayImageWithFadeEffect(currentImage) {
        const existingImg = this.imageContainer.querySelector('img');
        
        if (existingImg) {
            // 添加淡出效果
            existingImg.classList.add('fade-transition');
            existingImg.style.opacity = '0';
            
            setTimeout(() => {
                existingImg.src = currentImage.url;
                existingImg.alt = currentImage.name;
                existingImg.style.opacity = '1';
            }, 250);
        } else {
            // 首次显示图片
            this.imageContainer.innerHTML = '';
            const img = document.createElement('img');
            img.src = currentImage.url;
            img.alt = currentImage.name;
            img.classList.add('fade-transition');
            img.style.opacity = '0';
            this.imageContainer.appendChild(img);
            
            // 淡入效果
            setTimeout(() => {
                img.style.opacity = '1';
            }, 100);
        }
    }

    updateImageInfo() {
        if (this.images.length === 0) return;

        const current = this.currentIndex + 1;
        const total = this.images.length;
        const currentImage = this.images[this.currentIndex];

        this.imageIndex.textContent = `${current} / ${total}`;
        this.imageName.textContent = currentImage.name;
    }

    previousImage() {
        if (this.images.length === 0) return;
        
        this.currentIndex = this.currentIndex === 0 ? this.images.length - 1 : this.currentIndex - 1;
        this.displayCurrentImage();
        this.resetProgress();
    }

    nextImage() {
        if (this.images.length === 0) return;
        
        this.currentIndex = (this.currentIndex + 1) % this.images.length;
        this.displayCurrentImage();
        this.resetProgress();
    }

    togglePlayPause() {
        if (this.isPlaying) {
            this.pauseSlideshow();
        } else {
            this.startSlideshow();
        }
    }

    startSlideshow() {
        if (this.images.length <= 1) return;

        this.isPlaying = true;
        this.playPauseBtn.textContent = '⏸';
        this.progressBar.style.display = 'block';
        
        // 开始轮播后进入网页内全屏模式
        this.enterWebFullscreen();
        
        this.startTime = Date.now();
        this.updateProgress();
        
        this.slideInterval = setInterval(() => {
            this.nextImage();
        }, this.intervalDuration);
    }

    pauseSlideshow() {
        this.isPlaying = false;
        this.playPauseBtn.textContent = '▶';
        this.progressBar.style.display = 'none';
        
        // 暂停轮播后退出网页内全屏模式
        this.exitWebFullscreen();
        
        if (this.slideInterval) {
            clearInterval(this.slideInterval);
            this.slideInterval = null;
        }
        
        if (this.progressInterval) {
            clearInterval(this.progressInterval);
            this.progressInterval = null;
        }
    }

    updateProgress() {
        if (!this.isPlaying) return;

        // 优化更新频率，减少性能开销
        const updateInterval = Math.max(100, this.intervalDuration / 50); // 最小100ms，最多50个更新点
        
        this.progressInterval = setInterval(() => {
            if (!this.isPlaying) {
                clearInterval(this.progressInterval);
                return;
            }
            
            const elapsed = Date.now() - this.startTime;
            const progress = Math.min((elapsed / this.intervalDuration) * 100, 100);
            this.progressFill.style.width = `${progress}%`;
        }, updateInterval);
    }

    resetProgress() {
        this.startTime = Date.now();
        this.progressFill.style.width = '0%';
        
        if (this.progressInterval) {
            clearInterval(this.progressInterval);
        }
        
        if (this.isPlaying) {
            this.updateProgress();
        }
    }

    updateInterval(event) {
        const newInterval = parseFloat(event.target.value) * 1000;
        if (newInterval >= 1000 && newInterval <= 30000) {
            this.intervalDuration = newInterval;
            
            if (this.isPlaying) {
                this.pauseSlideshow();
                this.startSlideshow();
            }
        }
    }

    toggleFullscreen() {
        if (this.images.length === 0) return;
        
        if (this.isFullscreen) {
            this.exitFullscreen();
        } else {
            this.enterFullscreen();
        }
    }

    toggleWebFullscreen() {
        if (this.images.length === 0) return;
        
        if (this.isWebFullscreen) {
            this.exitWebFullscreen();
        } else {
            this.enterWebFullscreen();
        }
    }

    showImageControls() {
        this.imageControls.style.display = 'flex';
        // 初始化全屏按钮状态
        this.updateFullscreenButton();
        this.updateWebFullscreenButton();
    }

    hideImageControls() {
        this.imageControls.style.display = 'none';
        this.progressBar.style.display = 'none';
    }

    showLoading(show) {
        this.loading.style.display = show ? 'flex' : 'none';
    }

    showError(message) {
        this.errorMessage.querySelector('p').textContent = message;
        this.errorMessage.style.display = 'block';
        
        // 自动隐藏错误消息
        setTimeout(() => {
            this.hideError();
        }, 5000);
    }

    hideError() {
        this.errorMessage.style.display = 'none';
    }

    // 文件夹路径管理
    extractFolderPath(file) {
        // 从文件路径中提取文件夹路径
        if (file.webkitRelativePath) {
            const pathParts = file.webkitRelativePath.split('/');
            // 移除文件名，只保留文件夹路径
            pathParts.pop();
            const relativePath = pathParts.join('/') || '根目录';
            
            // 尝试构建绝对路径
            // 注意：由于浏览器安全限制，无法直接获取真实的绝对路径
            // 这里显示选择的文件夹名称作为路径信息
            return relativePath === '根目录' ? '选择的根目录' : `所选文件夹: ${relativePath}`;
        }
        return '未知文件夹';
    }

    showFolderPath(folderPath) {
        if (this.folderPath && this.folderPathText) {
            // 显示文件夹路径
            this.folderPathText.textContent = folderPath;
            this.folderPath.style.display = 'flex';
            
            // 隐藏选择按钮（可选）
            // this.selectFolderBtn.style.display = 'none';
        }
    }

    hideFolderPath() {
        if (this.folderPath) {
            this.folderPath.style.display = 'none';
            // 显示选择按钮
            // this.selectFolderBtn.style.display = 'block';
        }
    }

    // DOM结构清理和重置
    cleanImageContainer() {
        // 清空所有内容
        this.imageContainer.innerHTML = '';
        
        // 重置容器样式
        this.imageContainer.style.opacity = '1';
        
        // 移除可能残留的类
        this.imageContainer.classList.remove('fade-transition');
    }

    handleKeyPress(event) {
        if (this.images.length === 0) return;

        switch (event.key) {
            case 'ArrowLeft':
                event.preventDefault();
                this.previousImage();
                break;
            case 'ArrowRight':
                event.preventDefault();
                this.nextImage();
                break;
            case ' ':
                event.preventDefault();
                // 空格键始终用于暂停/播放，无论是否在全屏模式
                this.togglePlayPause();
                break;
            case 'Escape':
                event.preventDefault();
                if (this.isFullscreen) {
                    this.exitFullscreen();
                } else if (this.isWebFullscreen) {
                    this.exitWebFullscreen();
                } else {
                    this.pauseSlideshow();
                }
                break;
            case 'f':
            case 'F':
                event.preventDefault();
                if (this.images.length > 0) {
                    if (this.isFullscreen) {
                        this.exitFullscreen();
                    } else {
                        this.enterFullscreen();
                    }
                }
                break;
        }
    }

    // 移动端触摸手势支持
    bindTouchEvents() {
        // 在图片容器上绑定触摸事件，使用boundHandlers以便清理
        this.imageContainer.addEventListener('touchstart', this.boundHandlers.handleTouchStart, { passive: true });
        this.imageContainer.addEventListener('touchmove', this.boundHandlers.handleTouchMove, { passive: true });
        this.imageContainer.addEventListener('touchend', this.boundHandlers.handleTouchEnd, { passive: true });
        
        // 双击暂停/播放
        this.imageContainer.addEventListener('click', this.boundHandlers.handleImageClick);
    }

    handleTouchStart(event) {
        if (event.touches.length !== 1) return;
        
        const touch = event.touches[0];
        this.touchStartX = touch.clientX;
        this.touchStartY = touch.clientY;
        // 初始化touchEnd坐标为touchStart坐标，防止默认倄0值
        this.touchEndX = touch.clientX;
        this.touchEndY = touch.clientY;
        this.touchStartTime = Date.now();
    }

    handleTouchMove(event) {
        if (event.touches.length !== 1) return;
        
        const touch = event.touches[0];
        this.touchEndX = touch.clientX;
        this.touchEndY = touch.clientY;
    }

    handleTouchEnd(event) {
        if (this.images.length === 0) return;
        
        const deltaX = this.touchEndX - this.touchStartX;
        const deltaY = this.touchEndY - this.touchStartY;
        const absDeltaX = Math.abs(deltaX);
        const absDeltaY = Math.abs(deltaY);
        const touchDuration = Date.now() - this.touchStartTime;
        
        // 检查是否为有效的水平滑动（需要满足距离和时间条件）
        if (absDeltaX > this.minSwipeDistance && 
            absDeltaX > absDeltaY && 
            touchDuration < 1000) { // 限制滑动时间在1秒内
            
            if (deltaX > 0) {
                // 向右滑动 - 上一张
                this.previousImage();
            } else {
                // 向左滑动 - 下一张
                this.nextImage();
            }
        }
        
        // 重置触摸状态
        this.touchStartX = 0;
        this.touchStartY = 0;
        this.touchEndX = 0;
        this.touchEndY = 0;
        this.touchStartTime = 0;
    }

    handleImageClick(event) {
        if (this.images.length === 0) return;
        
        const currentTime = Date.now();
        const timeDiff = currentTime - this.lastTouchTime;
        
        // 在全屏模式下，单击退出全屏
        if (this.isFullscreen || this.isWebFullscreen) {
            // 检查是否为双击（300ms内的第二次点击）
            if (timeDiff < 300 && timeDiff > 0) {
                // 双击：播放/暂停，但不退出全屏
                event.preventDefault();
                this.togglePlayPause();
                this.lastTouchTime = 0; // 重置时间戳防止连续触发
                return;
            } else {
                // 单击：退出全屏
                event.preventDefault();
                if (this.isFullscreen) {
                    this.exitFullscreen();
                } else if (this.isWebFullscreen) {
                    this.exitWebFullscreen();
                }
                // 不更新lastTouchTime，防止与后续点击形成双击
                return;
            }
        }
        
        // 非全屏模式下的双击检测
        if (timeDiff < 300 && timeDiff > 0) {
            event.preventDefault();
            this.togglePlayPause();
            this.lastTouchTime = 0; // 重置时间戳
        } else {
            // 更新时间戳用于双击检测
            this.lastTouchTime = currentTime;
        }
    }

    // 设置全屏状态变化监听器
    setupFullscreenListener() {
        // 监听浏览器全屏状态变化
        this.fullscreenChangeEvents = [
            'fullscreenchange',
            'webkitfullscreenchange', 
            'mozfullscreenchange',
            'MSFullscreenChange'
        ];
        
        this.fullscreenChangeEvents.forEach(event => {
            document.addEventListener(event, this.boundHandlers.handleFullscreenChange);
        });
    }
    
    // 处理全屏状态变化
    handleFullscreenChange() {
        const isCurrentlyFullscreen = !!(document.fullscreenElement || 
                                        document.webkitFullscreenElement || 
                                        document.mozFullScreenElement || 
                                        document.msFullscreenElement);
        
        if (isCurrentlyFullscreen !== this.isFullscreen) {
            this.isFullscreen = isCurrentlyFullscreen;
            
            if (this.isFullscreen) {
                // 进入桌面全屏时，退出网页内全屏防止冲突
                if (this.isWebFullscreen) {
                    this.isWebFullscreen = false;
                    this.container.classList.remove('web-fullscreen-mode');
                    this.updateWebFullscreenButton();
                }
                
                this.container.classList.add('fullscreen-mode');
                this.showFullscreenHint();
                this.hideMouseCursor();
            } else {
                this.container.classList.remove('fullscreen-mode');
                this.showMouseCursor();
                if (this.fullscreenTimeout) {
                    clearTimeout(this.fullscreenTimeout);
                    this.fullscreenTimeout = null;
                }
            }
            
            this.updateFullscreenButton();
        }
    }

    // 全屏模式管理
    async enterFullscreen() {
        if (this.isFullscreen) return;
        
        // 如果已经在网页内全屏模式，先退出网页内全屏
        if (this.isWebFullscreen) {
            this.exitWebFullscreen();
        }
        
        try {
            // 使用浏览器Fullscreen API进入真正的桌面全屏
            if (document.documentElement.requestFullscreen) {
                await document.documentElement.requestFullscreen();
            } else if (document.documentElement.webkitRequestFullscreen) {
                await document.documentElement.webkitRequestFullscreen();
            } else if (document.documentElement.mozRequestFullScreen) {
                await document.documentElement.mozRequestFullScreen();
            } else if (document.documentElement.msRequestFullscreen) {
                await document.documentElement.msRequestFullscreen();
            } else {
                // 浏览器不支持全屏API，显示错误提示
                this.showError('您的浏览器不支持桌面全屏功能，请尝试使用网页内全屏');
                return;
            }
            
            // 状态更新将由 handleFullscreenChange 处理
            
        } catch (error) {
            console.warn('进入桌面全屏模式失败:', error);
            this.showError('进入桌面全屏失败，请尝试使用网页内全屏');
        }
    }
    
    async exitFullscreen() {
        if (!this.isFullscreen) return;
        
        try {
            // 使用浏览器Fullscreen API退出真正的桌面全屏
            if (document.exitFullscreen) {
                await document.exitFullscreen();
            } else if (document.webkitExitFullscreen) {
                await document.webkitExitFullscreen();
            } else if (document.mozCancelFullScreen) {
                await document.mozCancelFullScreen();
            } else if (document.msExitFullscreen) {
                await document.msExitFullscreen();
            }
            
            // 状态更新将由 handleFullscreenChange 处理
            
        } catch (error) {
            console.warn('退出桌面全屏模式失败:', error);
            // 手动更新状态作为回退
            this.isFullscreen = false;
            this.container.classList.remove('fullscreen-mode');
            this.updateFullscreenButton();
            this.showMouseCursor();
            if (this.fullscreenTimeout) {
                clearTimeout(this.fullscreenTimeout);
                this.fullscreenTimeout = null;
            }
        }
    }

    // 网页内全屏模式管理
    enterWebFullscreen() {
        if (this.isWebFullscreen) return;
        
        // 如果已经在桌面全屏模式，先退出桌面全屏
        if (this.isFullscreen) {
            this.exitFullscreen();
        }
        
        this.isWebFullscreen = true;
        this.container.classList.add('web-fullscreen-mode');
        
        // 更新网页内全屏按钮状态
        this.updateWebFullscreenButton();
        
        // 显示退出提示
        this.showWebFullscreenHint();
    }
    
    exitWebFullscreen() {
        if (!this.isWebFullscreen) return;
        
        this.isWebFullscreen = false;
        this.container.classList.remove('web-fullscreen-mode');
        
        // 更新网页内全屏按钮状态
        this.updateWebFullscreenButton();
        
        // 清除提示定时器
        if (this.webFullscreenTimeout) {
            clearTimeout(this.webFullscreenTimeout);
            this.webFullscreenTimeout = null;
        }
    }
    
    updateFullscreenButton() {
        if (this.fullscreenBtn) {
            this.fullscreenBtn.textContent = this.isFullscreen ? '📺' : '🖥';
            this.fullscreenBtn.title = this.isFullscreen ? '退出桌面全屏' : '桌面全屏';
        }
    }

    updateWebFullscreenButton() {
        if (this.webFullscreenBtn) {
            this.webFullscreenBtn.textContent = this.isWebFullscreen ? '⛷' : '⛶';
            this.webFullscreenBtn.title = this.isWebFullscreen ? '退出网页内全屏' : '网页内全屏';
        }
    }
    
    showFullscreenHint() {
        // 显示桌面全屏提示
        this.fullscreenHint.textContent = '点击图片、按Esc键或点击全屏按钮退出桌面全屏';
        this.fullscreenHint.style.opacity = '1';
        
        // 3秒后自动隐藏提示，使用单独的超时器
        if (this.fullscreenTimeout) {
            clearTimeout(this.fullscreenTimeout);
        }
        
        this.fullscreenTimeout = setTimeout(() => {
            this.fullscreenHint.style.opacity = '0';
        }, 3000);
    }

    showWebFullscreenHint() {
        // 显示网页内全屏提示
        this.fullscreenHint.textContent = '点击图片或网页内全屏按钮退出网页内全屏';
        this.fullscreenHint.style.opacity = '1';
        
        // 3秒后自动隐藏提示，使用单独的超时器
        if (this.webFullscreenTimeout) {
            clearTimeout(this.webFullscreenTimeout);
        }
        
        this.webFullscreenTimeout = setTimeout(() => {
            this.fullscreenHint.style.opacity = '0';
        }, 3000);
    }
    
    hideMouseCursor() {
        this.imageContainer.style.cursor = 'none';
    }
    
    showMouseCursor() {
        this.imageContainer.style.cursor = 'pointer';
    }
    adjustForMobile() {
        // 检查是否为移动设备
        const isMobile = window.innerWidth <= 768 || 
                        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        
        if (isMobile) {
            // 优化viewport设置，但不直接修改现有元素
            let viewport = document.querySelector('meta[name="viewport"]');
            if (!viewport) {
                // 如果不存在viewport元素，创建一个
                viewport = document.createElement('meta');
                viewport.name = 'viewport';
                document.head.appendChild(viewport);
            }
            
            // 保存原始设置
            if (!viewport.dataset.original) {
                viewport.dataset.original = viewport.getAttribute('content') || '';
            }
            
            viewport.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
            
            // 防止页面弹跳
            if (document.body) {
                document.body.style.overscrollBehavior = 'contain';
                document.body.style.touchAction = 'pan-y';
            }
        }
    }
    
    // 恢复桌面设置
    restoreDesktopSettings() {
        const viewport = document.querySelector('meta[name="viewport"]');
        if (viewport && viewport.dataset.original !== undefined) {
            viewport.setAttribute('content', viewport.dataset.original);
        }
        
        if (document.body) {
            document.body.style.overscrollBehavior = '';
            document.body.style.touchAction = '';
        }
    }

    // 清理资源
    destroy() {
        this.pauseSlideshow();
        
        // 退出全屏模式
        if (this.isFullscreen) {
            this.exitFullscreen();
        }
        if (this.isWebFullscreen) {
            this.exitWebFullscreen();
        }
        
        // 清理事件监听器
        if (this.boundHandlers) {
            if (this.selectFolderBtn) {
                this.selectFolderBtn.removeEventListener('click', this.boundHandlers.selectFolder);
            }
            if (this.folderInput) {
                this.folderInput.removeEventListener('change', this.boundHandlers.handleFolderSelect);
            }
            if (this.prevBtn) {
                this.prevBtn.removeEventListener('click', this.boundHandlers.previousImage);
            }
            if (this.nextBtn) {
                this.nextBtn.removeEventListener('click', this.boundHandlers.nextImage);
            }
            if (this.playPauseBtn) {
                this.playPauseBtn.removeEventListener('click', this.boundHandlers.togglePlayPause);
            }
            if (this.webFullscreenBtn) {
                this.webFullscreenBtn.removeEventListener('click', this.boundHandlers.toggleWebFullscreen);
            }
            if (this.fullscreenBtn) {
                this.fullscreenBtn.removeEventListener('click', this.boundHandlers.toggleFullscreen);
            }
            if (this.intervalInput) {
                this.intervalInput.removeEventListener('change', this.boundHandlers.updateInterval);
            }
            if (this.dismissError) {
                this.dismissError.removeEventListener('click', this.boundHandlers.hideError);
            }
            if (this.changeFolderBtn) {
                this.changeFolderBtn.removeEventListener('click', this.boundHandlers.selectFolder);
            }
            
            // 清理全局事件监听器
            document.removeEventListener('keydown', this.boundHandlers.handleKeyPress);
            
            // 清理触摸事件监听器
            if (this.imageContainer) {
                this.imageContainer.removeEventListener('touchstart', this.boundHandlers.handleTouchStart);
                this.imageContainer.removeEventListener('touchmove', this.boundHandlers.handleTouchMove);
                this.imageContainer.removeEventListener('touchend', this.boundHandlers.handleTouchEnd);
                this.imageContainer.removeEventListener('click', this.boundHandlers.handleImageClick);
            }
            
            // 清理全屏事件监听器
            if (this.fullscreenChangeEvents) {
                this.fullscreenChangeEvents.forEach(event => {
                    document.removeEventListener(event, this.boundHandlers.handleFullscreenChange);
                });
            }
        }
        
        // 清理定时器
        if (this.fullscreenTimeout) {
            clearTimeout(this.fullscreenTimeout);
            this.fullscreenTimeout = null;
        }
        if (this.webFullscreenTimeout) {
            clearTimeout(this.webFullscreenTimeout);
            this.webFullscreenTimeout = null;
        }
        
        // 清理 URL 对象，使用新的cleanup函数
        this.images.forEach(image => {
            if (image.cleanup && typeof image.cleanup === 'function') {
                image.cleanup();
            } else if (image.url) {
                // 兼容旧版本
                URL.revokeObjectURL(image.url);
            }
        });
        
        this.images = [];
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    let viewer;
    
    try {
        viewer = new ImageViewer();
        
        // 移动端适配
        viewer.adjustForMobile();
        
        // 窗口大小改变时重新适配
        const handleResize = () => {
            viewer.adjustForMobile();
        };
        
        window.addEventListener('resize', handleResize);
        
        // 设备方向改变时也要重新适配
        if (window.screen && window.screen.orientation) {
            window.screen.orientation.addEventListener('change', handleResize);
        } else {
            // 兼容旧浏览器
            window.addEventListener('orientationchange', handleResize);
        }
        
        // 页面卸载时清理资源
        window.addEventListener('beforeunload', () => {
            if (viewer) {
                viewer.destroy();
            }
        });
        
    } catch (error) {
        console.error('初始化图片浏览器失败:', error);
        
        // 显示错误信息给用户
        const errorElement = document.getElementById('errorMessage');
        if (errorElement) {
            const errorText = errorElement.querySelector('p');
            if (errorText) {
                errorText.textContent = '初始化失败：' + error.message;
            }
            errorElement.style.display = 'block';
        }
    }
});