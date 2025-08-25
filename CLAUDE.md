# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a lightweight web-based image viewer application called "轻量版图片浏览器" (Lightweight Image Viewer). It's a pure frontend application that allows users to select local image folders and view them with automatic slideshow functionality.

## Architecture

### Core Components

- **`index.html`** - Main HTML structure with Chinese interface elements
- **`script.js`** - Main application logic implemented as `ImageViewer` class
- **`styles.css`** - CSS styling with responsive design and fullscreen support
- **`start.sh`** - Bash script for local server management and LAN access

### Key Features

The application implements:
- Local folder selection using File API (`webkitdirectory`)
- Automatic slideshow with customizable intervals
- Touch gesture support for mobile devices
- Dual fullscreen modes (web fullscreen vs desktop fullscreen)
- Natural sorting algorithm for proper numeric filename ordering
- LAN access support via Python HTTP server

### Application Structure

The `ImageViewer` class manages:
- Image loading and display with fade transitions
- Touch gesture handling (`touchStartX/Y`, `touchEndX/Y`)
- Fullscreen state management (`isFullscreen`, `isWebFullscreen`)
- Progress tracking and interval management
- Error handling and resource cleanup

## Development Commands

### Local Server Management

```bash
# Start local Python HTTP server (default action)
./start.sh
./start.sh start

# Stop server
./start.sh stop

# Restart server  
./start.sh restart

# Check server status
./start.sh status

# View server logs
./start.sh logs

# Show help
./start.sh help
```

The server runs on port 8787 and binds to `0.0.0.0` for LAN access.

### File Permissions

```bash
# Make start script executable (run once)
chmod +x start.sh
```

## Technical Architecture

### File API Integration

The application uses modern browser APIs:
- `webkitdirectory` attribute for folder selection
- `URL.createObjectURL()` for image rendering
- File API for local file access without server uploads

### Natural Sorting Implementation

Custom sorting algorithm handles filenames like:
- `image-1.jpg`, `image-12.jpg`, `image-112.jpg` (correct numeric order)
- Prevents standard string sorting issues where "112" appears before "12"

### Responsive Design Breakpoints

- **Desktop (1200px+)**: Three-column control layout
- **Tablet (768px-1024px)**: Optimized button sizes (50px)
- **Mobile (320px-768px)**: Single-column vertical layout with touch gestures

### Memory Management

The application implements proper resource cleanup:
- URL object management with `URL.revokeObjectURL()`
- Event listener cleanup in `boundHandlers`
- Interval clearing on component destruction

## Browser Compatibility

Requires modern browsers supporting:
- File API and `webkitdirectory`
- ES6+ class syntax
- Touch Events API
- CSS3 animations and transforms

Recommended: Chrome 88+, Firefox 85+, Safari 14+, Edge 88+

## Localization

All user-facing text is in Chinese:
- Interface labels and buttons
- Error messages and help text
- File path display and status messages