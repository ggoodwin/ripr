import PQueue from 'p-queue';
import { EventEmitter } from 'events';
import { Downloader } from './downloader';
import { DownloadItem, DownloadOptions, DownloadStatus } from './types';
import { randomUUID } from 'crypto';

/**
 * Download queue manager for handling concurrent downloads
 */
export class DownloadQueue extends EventEmitter {
  private queue: PQueue;
  private downloads: Map<string, DownloadItem>;
  private downloaders: Map<string, Downloader>;

  constructor(concurrency: number = 3) {
    super();
    this.queue = new PQueue({ concurrency });
    this.downloads = new Map();
    this.downloaders = new Map();
  }

  /**
   * Add a download to the queue
   */
  async add(options: DownloadOptions): Promise<string> {
    const id = randomUUID();
    const filename = options.filename || this.getFilenameFromUrl(options.url);

    const downloadItem: DownloadItem = {
      id,
      url: options.url,
      destination: options.destination,
      filename,
      status: DownloadStatus.PENDING,
      progress: {
        downloadedBytes: 0,
        totalBytes: 0,
        percentage: 0,
        speed: 0,
      },
      createdAt: new Date(),
    };

    this.downloads.set(id, downloadItem);
    this.emit('added', downloadItem);

    // Add to queue
    this.queue.add(() => this.executeDownload(id, options));

    return id;
  }

  /**
   * Execute a download
   */
  private async executeDownload(id: string, options: DownloadOptions): Promise<void> {
    const downloadItem = this.downloads.get(id);
    if (!downloadItem) return;

    const downloader = new Downloader();
    this.downloaders.set(id, downloader);

    try {
      downloadItem.status = DownloadStatus.DOWNLOADING;
      downloadItem.startedAt = new Date();
      this.emit('started', downloadItem);

      await downloader.download({
        ...options,
        onProgress: (progress) => {
          downloadItem.progress = progress;
          this.emit('progress', downloadItem);
        },
      });

      downloadItem.status = DownloadStatus.COMPLETED;
      downloadItem.completedAt = new Date();
      this.emit('completed', downloadItem);
    } catch (error) {
      downloadItem.status = DownloadStatus.FAILED;
      downloadItem.error = error as Error;
      this.emit('failed', downloadItem);
    } finally {
      this.downloaders.delete(id);
    }
  }

  /**
   * Cancel a download
   */
  cancel(id: string): void {
    const downloader = this.downloaders.get(id);
    if (downloader) {
      downloader.cancel();
    }

    const downloadItem = this.downloads.get(id);
    if (downloadItem) {
      downloadItem.status = DownloadStatus.CANCELLED;
      this.emit('cancelled', downloadItem);
    }
  }

  /**
   * Get download status
   */
  getDownload(id: string): DownloadItem | undefined {
    return this.downloads.get(id);
  }

  /**
   * Get all downloads
   */
  getAllDownloads(): DownloadItem[] {
    return Array.from(this.downloads.values());
  }

  /**
   * Clear completed downloads
   */
  clearCompleted(): void {
    for (const [id, item] of this.downloads.entries()) {
      if (item.status === DownloadStatus.COMPLETED) {
        this.downloads.delete(id);
      }
    }
  }

  /**
   * Get queue statistics
   */
  getStats() {
    const items = Array.from(this.downloads.values());
    return {
      total: items.length,
      pending: items.filter(i => i.status === DownloadStatus.PENDING).length,
      downloading: items.filter(i => i.status === DownloadStatus.DOWNLOADING).length,
      completed: items.filter(i => i.status === DownloadStatus.COMPLETED).length,
      failed: items.filter(i => i.status === DownloadStatus.FAILED).length,
      cancelled: items.filter(i => i.status === DownloadStatus.CANCELLED).length,
    };
  }

  /**
   * Extract filename from URL
   */
  private getFilenameFromUrl(url: string): string {
    try {
      const urlPath = new URL(url).pathname;
      return urlPath.split('/').pop() || 'download';
    } catch {
      return 'download';
    }
  }
}
