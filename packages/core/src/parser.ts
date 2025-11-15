import axios from 'axios';
import * as cheerio from 'cheerio';
import { MediaItem, ParseOptions } from './types';

/**
 * Media parser for extracting downloadable content from web pages
 */
export class MediaParser {
  /**
   * Parse a page and extract media URLs
   */
  async parse(options: ParseOptions): Promise<MediaItem[]> {
    const { url, includeTypes = ['image', 'video', 'audio'] } = options;
    const mediaItems: MediaItem[] = [];

    try {
      const response = await axios.get(url);
      const $ = cheerio.load(response.data);
      const baseUrl = new URL(url);

      // Extract images
      if (includeTypes.includes('image')) {
        $('img').each((_, element) => {
          const src = $(element).attr('src');
          if (src) {
            const absoluteUrl = this.resolveUrl(src, baseUrl);
            if (absoluteUrl) {
              mediaItems.push({
                url: absoluteUrl,
                type: 'image',
                filename: this.getFilenameFromUrl(absoluteUrl),
              });
            }
          }
        });

        // Also check for images in srcset
        $('img[srcset]').each((_, element) => {
          const srcset = $(element).attr('srcset');
          if (srcset) {
            const urls = this.parseSrcset(srcset, baseUrl);
            urls.forEach(url => {
              mediaItems.push({
                url,
                type: 'image',
                filename: this.getFilenameFromUrl(url),
              });
            });
          }
        });
      }

      // Extract videos
      if (includeTypes.includes('video')) {
        $('video source, video').each((_, element) => {
          const src = $(element).attr('src');
          if (src) {
            const absoluteUrl = this.resolveUrl(src, baseUrl);
            if (absoluteUrl) {
              mediaItems.push({
                url: absoluteUrl,
                type: 'video',
                filename: this.getFilenameFromUrl(absoluteUrl),
              });
            }
          }
        });
      }

      // Extract audio
      if (includeTypes.includes('audio')) {
        $('audio source, audio').each((_, element) => {
          const src = $(element).attr('src');
          if (src) {
            const absoluteUrl = this.resolveUrl(src, baseUrl);
            if (absoluteUrl) {
              mediaItems.push({
                url: absoluteUrl,
                type: 'audio',
                filename: this.getFilenameFromUrl(absoluteUrl),
              });
            }
          }
        });
      }

      // Extract links to media files
      $('a').each((_, element) => {
        const href = $(element).attr('href');
        if (href) {
          const absoluteUrl = this.resolveUrl(href, baseUrl);
          if (absoluteUrl) {
            const type = this.detectMediaType(absoluteUrl);
            if (type && includeTypes.includes(type)) {
              mediaItems.push({
                url: absoluteUrl,
                type,
                filename: this.getFilenameFromUrl(absoluteUrl),
              });
            }
          }
        }
      });

      // Remove duplicates
      return this.deduplicateMediaItems(mediaItems);
    } catch (error) {
      throw new Error(`Failed to parse page: ${error}`);
    }
  }

  /**
   * Resolve relative URL to absolute
   */
  private resolveUrl(url: string, baseUrl: URL): string | null {
    try {
      if (url.startsWith('data:')) {
        return null; // Skip data URLs
      }
      return new URL(url, baseUrl.href).href;
    } catch {
      return null;
    }
  }

  /**
   * Parse srcset attribute
   */
  private parseSrcset(srcset: string, baseUrl: URL): string[] {
    return srcset
      .split(',')
      .map(part => part.trim().split(/\s+/)[0])
      .map(url => this.resolveUrl(url, baseUrl))
      .filter((url): url is string => url !== null);
  }

  /**
   * Detect media type from URL
   */
  private detectMediaType(url: string): 'image' | 'video' | 'audio' | 'other' | null {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp', '.ico'];
    const videoExtensions = ['.mp4', '.webm', '.ogg', '.mov', '.avi', '.mkv', '.flv', '.wmv'];
    const audioExtensions = ['.mp3', '.wav', '.ogg', '.m4a', '.flac', '.aac', '.wma'];

    const urlLower = url.toLowerCase();

    if (imageExtensions.some(ext => urlLower.includes(ext))) {
      return 'image';
    }
    if (videoExtensions.some(ext => urlLower.includes(ext))) {
      return 'video';
    }
    if (audioExtensions.some(ext => urlLower.includes(ext))) {
      return 'audio';
    }

    return null;
  }

  /**
   * Get filename from URL
   */
  private getFilenameFromUrl(url: string): string {
    try {
      const urlPath = new URL(url).pathname;
      return urlPath.split('/').pop() || 'download';
    } catch {
      return 'download';
    }
  }

  /**
   * Remove duplicate media items
   */
  private deduplicateMediaItems(items: MediaItem[]): MediaItem[] {
    const seen = new Set<string>();
    return items.filter(item => {
      if (seen.has(item.url)) {
        return false;
      }
      seen.add(item.url);
      return true;
    });
  }
}
