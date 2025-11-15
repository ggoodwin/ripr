import React, { useState, useEffect } from 'react';
import './App.css';

interface DownloadItem {
  id: string;
  url: string;
  filename: string;
  status: string;
  progress: {
    downloadedBytes: number;
    totalBytes: number;
    percentage: number;
    speed: number;
  };
}

function App() {
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [url, setUrl] = useState('');
  const [destination, setDestination] = useState('');
  const [activeTab, setActiveTab] = useState<'single' | 'extract'>('single');

  useEffect(() => {
    // Load initial downloads
    loadDownloads();

    // Set up event listeners
    const unsubscribers = [
      window.ripr.on('download:added', handleDownloadUpdate),
      window.ripr.on('download:started', handleDownloadUpdate),
      window.ripr.on('download:progress', handleDownloadUpdate),
      window.ripr.on('download:completed', handleDownloadUpdate),
      window.ripr.on('download:failed', handleDownloadUpdate),
      window.ripr.on('download:cancelled', handleDownloadUpdate),
    ];

    return () => {
      unsubscribers.forEach(unsub => unsub && unsub());
    };
  }, []);

  const loadDownloads = async () => {
    const items = await window.ripr.download.getAll();
    setDownloads(items);
  };

  const handleDownloadUpdate = () => {
    loadDownloads();
  };

  const handleSingleDownload = async () => {
    if (!url) return;

    const result = await window.ripr.download.add({
      url,
      destination: destination || process.cwd(),
    });

    if (result.success) {
      setUrl('');
    } else {
      alert(`Error: ${result.error}`);
    }
  };

  const handleExtractDownload = async () => {
    if (!url) return;

    const result = await window.ripr.media.extract({ url });

    if (result.success) {
      // Add all extracted media to download queue
      for (const media of result.mediaItems) {
        await window.ripr.download.add({
          url: media.url,
          destination: destination || process.cwd(),
          filename: media.filename,
        });
      }
      setUrl('');
    } else {
      alert(`Error: ${result.error}`);
    }
  };

  const handleCancel = async (id: string) => {
    await window.ripr.download.cancel(id);
  };

  const handleClearCompleted = async () => {
    await window.ripr.download.clearCompleted();
    loadDownloads();
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  const formatSpeed = (bytesPerSecond: number) => {
    return `${formatBytes(bytesPerSecond)}/s`;
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>ripr</h1>
        <p>Cross-platform media downloader</p>
      </header>

      <div className="container">
        <div className="tabs">
          <button
            className={activeTab === 'single' ? 'active' : ''}
            onClick={() => setActiveTab('single')}
          >
            Single Download
          </button>
          <button
            className={activeTab === 'extract' ? 'active' : ''}
            onClick={() => setActiveTab('extract')}
          >
            Extract Media
          </button>
        </div>

        <div className="download-form">
          <input
            type="text"
            placeholder="Enter URL"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="url-input"
          />
          <input
            type="text"
            placeholder="Destination (optional)"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            className="destination-input"
          />
          <button
            onClick={activeTab === 'single' ? handleSingleDownload : handleExtractDownload}
            className="download-button"
          >
            {activeTab === 'single' ? 'Download' : 'Extract & Download'}
          </button>
        </div>

        <div className="downloads-header">
          <h2>Downloads</h2>
          <button onClick={handleClearCompleted} className="clear-button">
            Clear Completed
          </button>
        </div>

        <div className="downloads-list">
          {downloads.length === 0 ? (
            <div className="empty-state">No downloads yet</div>
          ) : (
            downloads.map((download) => (
              <div key={download.id} className="download-item">
                <div className="download-info">
                  <div className="download-filename">{download.filename}</div>
                  <div className="download-url">{download.url}</div>
                </div>
                <div className="download-progress">
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{ width: `${download.progress.percentage}%` }}
                    />
                  </div>
                  <div className="progress-text">
                    {download.progress.percentage.toFixed(1)}% -{' '}
                    {formatBytes(download.progress.downloadedBytes)} /{' '}
                    {formatBytes(download.progress.totalBytes)}
                    {download.status === 'downloading' && (
                      <> - {formatSpeed(download.progress.speed)}</>
                    )}
                  </div>
                </div>
                <div className="download-actions">
                  <span className={`status status-${download.status}`}>
                    {download.status}
                  </span>
                  {download.status === 'downloading' && (
                    <button
                      onClick={() => handleCancel(download.id)}
                      className="cancel-button"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
