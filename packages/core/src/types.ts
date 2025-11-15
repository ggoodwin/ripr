/**
 * Download progress information
 */
export interface DownloadProgress {
  downloadedBytes: number;
  totalBytes: number;
  percentage: number;
  speed: number; // bytes per second
  remainingTime?: number; // seconds
}

/**
 * Download options
 */
export interface DownloadOptions {
  url: string;
  destination: string;
  filename?: string;
  resume?: boolean;
  maxRetries?: number;
  onProgress?: (progress: DownloadProgress) => void;
  headers?: Record<string, string>;
}

/**
 * Download status
 */
export enum DownloadStatus {
  PENDING = 'pending',
  DOWNLOADING = 'downloading',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

/**
 * Download item in queue
 */
export interface DownloadItem {
  id: string;
  url: string;
  destination: string;
  filename: string;
  status: DownloadStatus;
  progress: DownloadProgress;
  error?: Error;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

/**
 * Media extraction result
 */
export interface MediaItem {
  url: string;
  type: 'image' | 'video' | 'audio' | 'other';
  size?: number;
  filename?: string;
}

/**
 * Page parsing options
 */
export interface ParseOptions {
  url: string;
  recursive?: boolean;
  maxDepth?: number;
  includeTypes?: Array<'image' | 'video' | 'audio' | 'other'>;
}
