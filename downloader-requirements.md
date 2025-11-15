# Requirements for ripr

## Prompt

I want to build a downloader that with work independant of a browser extension, but also work with extensions. This downloader will pull media or other downloadables from internet locations. It will support specific files or all media on a specific page, or all media on an entire site. This would help people download multiple media files at once or large files with resume capabilities. I would like there to be a GUI version as well as a CLI. I want the CLI and GUI to work on Mac, Windows, and Linux. Which tech stack, or combination of tech stacks, would you suggest to accomplish this? I am not ppposed to having multiple codebases with shared libraries and components if needed

## Response

Given your requirements for a cross-platform downloader with both CLI and GUI versions, plus browser extension integration, I'd recommend a **hybrid approach** that maximizes code reuse while playing to each platform's strengths:

## Recommended Architecture

### Core Download Engine (Shared)
**TypeScript/Node.js** - This should be your foundation:
- Write once, run everywhere (CLI, GUI, extension)
- Excellent HTTP/networking libraries (axios, got, undici)
- Native streaming and file system APIs
- Easy to package as both library and standalone
- Can handle resume capabilities with range requests
- Good for parsing HTML and extracting media URLs

**Key libraries:**
- `aria2` wrapper or native implementation for multi-threaded downloads
- `cheerio` or `jsdom` for DOM parsing
- `p-queue` for managing concurrent downloads
- `youtube-dl` wrapper for complex media extraction (optional)

### CLI Application
**Node.js TypeScript** - Direct use of your core engine:
- Minimal wrapper around the core library
- Use `commander` or `yargs` for argument parsing
- `ora` or `cli-progress` for progress indicators
- Distribute via npm or package as standalone executables with `pkg` or `esbuild`

### GUI Application
**Electron + React** - Best cross-platform option for your stack:
- Full access to Node.js APIs (file system, networking)
- Can directly import your TypeScript core engine
- React for the UI (matches your expertise)
- Native OS integration (system tray, notifications, file dialogs)
- Single codebase for Mac, Windows, Linux
- Can be packaged with `electron-builder`

**Alternative consideration:** Tauri (Rust + web frontend) if you want smaller binaries and better performance, but requires learning Rust for the backend.

### Browser Extension
**TypeScript** with shared utilities:
- Chrome Extension Manifest V3 compatible
- Works in Chrome, Edge, Firefox, Safari (with minor adjustments)
- **Architecture:** Extension acts as a "client" that communicates with either:
  - Your CLI/GUI app via native messaging
  - OR includes a lightweight version of your download engine (limited by browser security)
  
**Two integration patterns:**

1. **Native Messaging Bridge** (Recommended):
   - Extension detects downloadable media
   - Sends download requests to your local CLI/GUI via native messaging
   - Your app handles actual downloads with full capabilities

2. **Standalone Extension Mode**:
   - Extension includes simplified download logic
   - Uses browser's download API for basic functionality
   - Falls back to native app for advanced features

## Project Structure

```
downloader-project/
├── packages/
│   ├── core/                 # Shared TypeScript engine
│   │   ├── src/
│   │   │   ├── downloader.ts
│   │   │   ├── parser.ts
│   │   │   ├── queue.ts
│   │   │   └── resumable.ts
│   │   └── package.json
│   │
│   ├── cli/                  # Node.js CLI wrapper
│   │   ├── src/
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── gui/                  # Electron + React app
│   │   ├── src/
│   │   │   ├── main/        # Electron main process
│   │   │   └── renderer/    # React UI
│   │   └── package.json
│   │
│   └── extension/           # Browser extension
│       ├── src/
│       │   ├── background/
│       │   ├── content/
│       │   └── popup/
│       └── manifest.json
│
└── package.json            # Monorepo root (yarn workspaces/npm workspaces)
```

## Why This Stack?

**Pros:**
- ~70-80% code reuse across all platforms
- TypeScript everywhere = consistent development experience
- React expertise applies directly to GUI
- Node.js provides robust file and network handling
- Easy to distribute (npm for CLI, installers for GUI, web stores for extension)
- Active ecosystems with good tooling

**Cons:**
- Electron apps are larger (100-200MB)
- Not as "native feeling" as truly native apps
- Extension has security limitations (need native messaging for full features)

## Alternative Consideration

If binary size and performance are critical, consider:
- **Core engine:** Rust (cross-platform, fast, small)
- **CLI:** Rust binary
- **GUI:** Tauri + React
- **Extension:** TypeScript (same as above)

This would require learning Rust but gives you smaller, faster applications. The extension could still communicate with the Rust binary via native messaging.

**My recommendation:** Start with the TypeScript/Node.js + Electron approach. It leverages your existing skills and gets you to market faster. You can always rewrite performance-critical parts in Rust later if needed.

Would you like me to elaborate on any part of this architecture or help you set up the initial project structure?
