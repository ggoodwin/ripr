# ripr

Cross-platform media downloader with CLI, GUI, and browser extension support.

## Overview

ripr is a powerful downloader that works independently of browser extensions while also supporting extension integration. It can download:

- Single files with resume capability
- All media from a specific page
- All media from an entire site
- Large files with automatic resume on connection interruption

## Project Structure

This is a monorepo containing multiple packages:

```
ripr/
├── packages/
│   ├── core/          # Shared TypeScript download engine
│   ├── cli/           # Command-line interface
│   ├── gui/           # Electron + React desktop application
│   └── extension/     # Browser extension
└── package.json       # Workspace configuration
```

## Features

### Core Engine (`@ripr/core`)
- Resume capability for interrupted downloads
- Multi-threaded concurrent downloads
- Progress tracking with speed calculation
- Media URL extraction from web pages
- Support for images, videos, and audio files

### CLI (`@ripr/cli`)
- Download single files
- Extract and download all media from a page
- Progress indicators and status updates
- Configurable concurrency

### GUI (`@ripr/gui`)
- Modern Electron + React interface
- Real-time download progress
- Queue management
- Cross-platform (Mac, Windows, Linux)

### Browser Extension (`@ripr/extension`)
- Chrome/Edge/Firefox compatible (Manifest V3)
- Context menu integration
- Alt/Option + Click for quick downloads
- Extract all media from current page

## Getting Started

### Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd ripr
```

2. Install dependencies for all packages:
```bash
npm install
```

3. Build all packages:
```bash
npm run build
```

## Usage

### Core Library

```typescript
import { DownloadQueue, MediaParser } from '@ripr/core';

// Create a download queue with 3 concurrent downloads
const queue = new DownloadQueue(3);

// Listen to events
queue.on('progress', (item) => {
  console.log(`${item.filename}: ${item.progress.percentage}%`);
});

queue.on('completed', (item) => {
  console.log(`Completed: ${item.filename}`);
});

// Add a download
await queue.add({
  url: 'https://example.com/video.mp4',
  destination: './downloads',
});

// Extract media from a page
const parser = new MediaParser();
const mediaItems = await parser.parse({
  url: 'https://example.com',
  includeTypes: ['image', 'video'],
});
```

### CLI

```bash
# Download a single file
npx @ripr/cli download <url> -o ./downloads

# Download with custom filename
npx @ripr/cli download <url> -o ./downloads -f myfile.mp4

# Extract and download all media from a page
npx @ripr/cli extract <url> -o ./downloads

# Extract specific media types
npx @ripr/cli extract <url> -o ./downloads -t image,video

# Set concurrency
npx @ripr/cli extract <url> -c 5
```

### GUI

```bash
# Development mode
cd packages/gui
npm run dev:main    # Build main process
npm run dev         # Start Vite dev server
npm start           # Launch Electron

# Production build
npm run build
npm start
```

### Browser Extension

```bash
# Build the extension
cd packages/extension
npm run build

# Load in Chrome/Edge:
# 1. Go to chrome://extensions/
# 2. Enable "Developer mode"
# 3. Click "Load unpacked"
# 4. Select the packages/extension/dist folder
```

## Development

### Project Scripts

```bash
# Build all packages
npm run build

# Run development mode (where available)
npm run dev

# Clean build artifacts
npm run clean

# Run tests
npm run test

# Run linting
npm run lint
```

### Package-specific Development

#### Core Package
```bash
cd packages/core
npm run dev      # Watch mode
npm run test     # Run tests
```

#### CLI Package
```bash
cd packages/cli
npm run dev      # Watch mode
npm start        # Run the CLI
```

#### GUI Package
```bash
cd packages/gui
npm run dev:main      # Watch main process
npm run dev           # Vite dev server
npm start             # Launch app
```

#### Extension Package
```bash
cd packages/extension
npm run dev      # Watch mode
npm run build    # Build for production
```

## Architecture

### Core Download Engine

The core package provides:
- `Downloader`: Single file download with resume capability
- `DownloadQueue`: Manages concurrent downloads with events
- `MediaParser`: Extracts media URLs from web pages

### CLI Application

Built with:
- `commander` for argument parsing
- `ora` for spinners
- `cli-progress` for progress bars

### GUI Application

Built with:
- Electron for cross-platform desktop app
- React for UI
- Vite for fast development
- IPC for secure main/renderer communication

### Browser Extension

Built with:
- Manifest V3 for modern browser compatibility
- Background service worker
- Content scripts for page interaction
- Context menus for quick access

## Tech Stack

- **Language**: TypeScript
- **Runtime**: Node.js
- **Build**: TypeScript Compiler, Vite
- **UI Framework**: React (GUI)
- **Desktop**: Electron
- **Package Manager**: npm workspaces
- **Key Libraries**:
  - `axios` - HTTP client
  - `cheerio` - HTML parsing
  - `p-queue` - Concurrent queue management

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

[License information to be added]

## Roadmap

- [ ] Add support for authentication
- [ ] Implement site-wide crawling
- [ ] Add torrent support
- [ ] Integrate with cloud storage providers
- [ ] Add download scheduling
- [ ] Implement bandwidth throttling
- [ ] Add video quality selection
- [ ] Native messaging bridge between extension and desktop app

## Support

For issues and questions, please open an issue on the GitHub repository.
