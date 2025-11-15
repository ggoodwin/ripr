import axios, { AxiosResponse } from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { createWriteStream, existsSync, statSync } from 'fs';
import { DownloadOptions, DownloadProgress, DownloadStatus } from './types';

/**
 * Single file downloader with resume capability
 */
export class Downloader {
  private abortController?: AbortController;

  /**
   * Download a file with progress tracking and resume support
   */
  async download(options: DownloadOptions): Promise<void> {
    const {
      url,
      destination,
      filename,
      resume = true,
      maxRetries = 3,
      onProgress,
      headers = {},
    } = options;

    // Ensure destination directory exists
    if (!existsSync(destination)) {
      fs.mkdirSync(destination, { recursive: true });
    }

    // Determine filename
    const finalFilename = filename || this.getFilenameFromUrl(url);
    const filePath = path.join(destination, finalFilename);

    // Check if file exists and get current size for resume
    let downloadedBytes = 0;
    if (resume && existsSync(filePath)) {
      downloadedBytes = statSync(filePath).size;
    }

    // Set up headers for resume
    if (downloadedBytes > 0) {
      headers['Range'] = `bytes=${downloadedBytes}-`;
    }

    let retries = 0;
    while (retries < maxRetries) {
      try {
        this.abortController = new AbortController();

        const response = await axios({
          url,
          method: 'GET',
          headers,
          responseType: 'stream',
          signal: this.abortController.signal,
        });

        const totalBytes = this.getTotalSize(response, downloadedBytes);
        const writeStream = createWriteStream(filePath, {
          flags: downloadedBytes > 0 ? 'a' : 'w',
        });

        let currentBytes = downloadedBytes;
        const startTime = Date.now();

        response.data.on('data', (chunk: Buffer) => {
          currentBytes += chunk.length;

          if (onProgress) {
            const elapsedTime = (Date.now() - startTime) / 1000;
            const speed = (currentBytes - downloadedBytes) / elapsedTime;
            const remainingBytes = totalBytes - currentBytes;
            const remainingTime = speed > 0 ? remainingBytes / speed : undefined;

            onProgress({
              downloadedBytes: currentBytes,
              totalBytes,
              percentage: (currentBytes / totalBytes) * 100,
              speed,
              remainingTime,
            });
          }
        });

        await new Promise<void>((resolve, reject) => {
          response.data.pipe(writeStream);
          writeStream.on('finish', resolve);
          writeStream.on('error', reject);
          response.data.on('error', reject);
        });

        return;
      } catch (error) {
        retries++;
        if (retries >= maxRetries) {
          throw error;
        }
        // Wait before retry with exponential backoff
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, retries) * 1000));
      }
    }
  }

  /**
   * Cancel ongoing download
   */
  cancel(): void {
    if (this.abortController) {
      this.abortController.abort();
    }
  }

  /**
   * Extract filename from URL
   */
  private getFilenameFromUrl(url: string): string {
    const urlPath = new URL(url).pathname;
    const filename = path.basename(urlPath);
    return filename || 'download';
  }

  /**
   * Get total file size from response headers
   */
  private getTotalSize(response: AxiosResponse, downloadedBytes: number): number {
    const contentLength = response.headers['content-length'];
    const contentRange = response.headers['content-range'];

    if (contentRange) {
      const match = contentRange.match(/bytes \d+-\d+\/(\d+)/);
      if (match) {
        return parseInt(match[1], 10);
      }
    }

    if (contentLength) {
      return parseInt(contentLength, 10) + downloadedBytes;
    }

    return downloadedBytes;
  }
}
