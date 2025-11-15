# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ripr is a cross-platform media downloader with CLI, GUI (Electron + React), and browser extension components. The project uses npm workspaces as a monorepo with a shared core download engine (`@ripr/core`) that all other packages depend on.

**Key Design Principle**: ~70-80% code reuse across platforms. The core engine handles all download logic, HTTP streaming, resume capabilities, and media parsing. Platform-specific packages (CLI, GUI, extension) are thin wrappers around this core.

## Architecture

### Monorepo Structure

```
packages/
├── core/          # @ripr/core - Shared download engine (no platform dependencies)
├── cli/           # @ripr/cli - Command-line interface
├── gui/           # @ripr/gui - Electron + React desktop app
└── extension/     # @ripr/extension - Browser extension (Manifest V3)
```

### Core Package (`@ripr/core`)

The foundation for all platforms. Exports three main classes:

- **`Downloader`** (packages/core/src/downloader.ts): Single file download with HTTP range requests for resume capability. Uses axios with streaming and AbortController for cancellation.
- **`DownloadQueue`** (packages/core/src/queue.ts): Manages concurrent downloads using `p-queue`. Extends EventEmitter to broadcast download lifecycle events (added, started, progress, completed, failed, cancelled).
- **`MediaParser`** (packages/core/src/parser.ts): Extracts media URLs from HTML using cheerio. Detects images, videos, audio from `<img>`, `<video>`, `<audio>`, srcset attributes, and links with media file extensions.

All types are defined in packages/core/src/types.ts.

### GUI Package (`@ripr/gui`)

Electron architecture with strict process separation:

- **Main process** (packages/gui/src/main/index.ts): Creates BrowserWindow, instantiates DownloadQueue, handles IPC via `ipcMain.handle()`. Forwards download events to renderer via `webContents.send()`.
- **Preload script** (packages/gui/src/main/preload.ts): Security bridge using `contextBridge` to expose safe `window.ripr` API to renderer. Only whitelisted IPC channels are allowed.
- **Renderer process** (packages/gui/src/renderer/): React app that uses `window.ripr` API (typed in types.d.ts). Never directly accesses Node.js or Electron APIs.

**Important**: GUI has two separate TypeScript configs:
- `tsconfig.main.json`: For main process (CommonJS, Node.js APIs)
- `tsconfig.json`: For renderer (ESNext, DOM APIs, React JSX)

Vite is used only for the renderer build. Main process uses plain `tsc`.

### Extension Package (`@ripr/extension`)

Manifest V3 structure with three contexts:

- **Background service worker** (src/background/index.ts): Manages context menus, handles download requests via Chrome downloads API, routes messages between content scripts and popup.
- **Content script** (src/content/index.ts): Injected into web pages. Extracts media URLs on demand, adds visual hover indicators for downloadable media, supports Alt/Option+Click for instant downloads.
- **Popup** (src/popup/): Simple UI for extracting all media from current tab or downloading the page itself.

**Note**: Currently uses browser's native download API. Future enhancement: Native messaging bridge to communicate with CLI/GUI for advanced features (planned in roadmap).

## Development Commands

### Root Level (all packages)

```bash
npm install           # Install all workspace dependencies
npm run build         # Build all packages
npm run dev           # Watch mode for all packages (if available)
npm run clean         # Clean all build artifacts
npm run test          # Run tests in all packages
npm run lint          # Lint all packages
```

### Core Package

```bash
cd packages/core
npm run build         # Compile TypeScript to dist/
npm run dev           # Watch mode (tsc --watch)
npm run test          # Run Jest tests
npm run clean         # Remove dist/
```

### CLI Package

```bash
cd packages/cli
npm run build         # Compile TypeScript
npm run dev           # Watch mode
npm start             # Run the CLI (after build)

# Example usage:
npm start download https://example.com/video.mp4 -o ./downloads
npm start extract https://example.com -o ./downloads -t image,video -c 5
```

### GUI Package

GUI requires building both main and renderer processes separately:

```bash
cd packages/gui

# Development workflow (requires 3 terminals):
# Terminal 1: Build main process
npm run build:main    # Or: npm run dev:main for watch mode

# Terminal 2: Start Vite dev server for renderer
npm run dev           # Runs on localhost:5173

# Terminal 3: Launch Electron
npm start

# Production build:
npm run build         # Builds both main and renderer
npm start
```

**Important**: Main process looks for `process.env.NODE_ENV === 'development'` to load from Vite dev server. In production, it loads from `dist/renderer/index.html`.

### Extension Package

```bash
cd packages/extension
npm run build         # Compile TS and copy manifest.json + HTML
npm run dev           # Watch mode (tsc --watch)
npm run clean         # Remove dist/

# To load in Chrome/Edge:
# 1. Go to chrome://extensions/
# 2. Enable "Developer mode"
# 3. Click "Load unpacked"
# 4. Select packages/extension/dist/
```

## Key Implementation Details

### Download Resume Logic

The `Downloader` class (packages/core/src/downloader.ts) implements HTTP range requests:
1. Checks if file exists and gets current size
2. Sends `Range: bytes=${downloadedBytes}-` header
3. Opens file stream with `flags: 'a'` (append) instead of 'w' (write)
4. Calculates total size from `Content-Range` or `Content-Length` headers
5. Retries with exponential backoff on failure

### Event-Driven Architecture

`DownloadQueue` uses EventEmitter pattern. All consumers (CLI, GUI main process) listen to these events:
- `added`: Download added to queue
- `started`: Download began executing
- `progress`: Progress update (throttled by response data chunks)
- `completed`: Download finished successfully
- `failed`: Download failed with error
- `cancelled`: Download cancelled by user

GUI main process forwards these events to renderer via IPC. CLI uses them to update progress bars and spinners.

### IPC Security Pattern (GUI)

Never expose Node.js/Electron APIs directly to renderer:
1. Preload script exposes limited `window.ripr` API via `contextBridge`
2. Renderer calls `window.ripr.download.add(options)` which invokes IPC
3. Main process receives via `ipcMain.handle('download:add', ...)`
4. Main process validates and executes, then sends result back
5. Events flow from main → renderer via `webContents.send()`

This prevents arbitrary IPC access from renderer (defense against XSS/code injection).

### Media Extraction Algorithm

`MediaParser.parse()` (packages/core/src/parser.ts):
1. Fetches HTML with axios
2. Parses with cheerio (jQuery-like API)
3. Queries DOM for: `img[src]`, `img[srcset]`, `video source`, `audio source`, `a[href]`
4. Resolves relative URLs to absolute using URL base
5. Detects media type by file extension (images: jpg/png/gif/webp, videos: mp4/webm/mov, audio: mp3/wav/m4a)
6. Deduplicates by URL
7. Returns array of `MediaItem[]` with url, type, filename

## Testing Strategy

Currently scaffolded but not implemented:
- Core package has Jest configured (packages/core/package.json)
- When writing tests, focus on core package (Downloader, DownloadQueue, MediaParser)
- GUI and CLI are thin wrappers - integration tests more valuable than unit tests
- Extension: Test in actual browser due to Chrome API dependencies

## Known Limitations & Future Work

From roadmap in README.md:
- No authentication support yet
- No site-wide crawling (only single page extraction)
- Extension uses browser download API only (native messaging bridge planned)
- No bandwidth throttling
- No video quality selection for streaming sites
- No torrent support

## TypeScript Configuration

- Root `tsconfig.json`: Base config with ES2020 target, strict mode, composite references
- Each package extends root config with package-specific paths
- GUI has split configs for main (CommonJS) vs renderer (ESNext)
- Extension includes `@types/chrome` for Chrome API types

## Dependencies to Know

- **axios**: HTTP client with streaming support for downloads
- **cheerio**: Fast HTML parser (jQuery API) for media extraction
- **p-queue**: Promise-based concurrent queue with rate limiting
- **commander**: CLI argument parsing
- **ora/cli-progress**: CLI progress indicators
- **electron**: Desktop app framework
- **react + vite**: GUI renderer UI and bundler

## Working with the Monorepo

- All packages reference `@ripr/core` via workspace protocol in package.json
- Root `npm install` installs all workspace dependencies
- Build order matters: Always build `core` before other packages
- `npm run build` from root handles this automatically
- TypeScript project references are configured for incremental builds
