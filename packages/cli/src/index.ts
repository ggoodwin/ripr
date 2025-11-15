#!/usr/bin/env node

import { Command } from 'commander';
import { DownloadQueue, MediaParser } from '@ripr/core';
import * as path from 'path';
import * as fs from 'fs';
import ora from 'ora';
import chalk from 'chalk';
import cliProgress from 'cli-progress';

const program = new Command();

program
  .name('ripr')
  .description('Cross-platform media downloader')
  .version('0.1.0');

/**
 * Download a single file
 */
program
  .command('download <url>')
  .description('Download a single file')
  .option('-o, --output <path>', 'Output directory', process.cwd())
  .option('-f, --filename <name>', 'Output filename')
  .option('--no-resume', 'Disable resume capability')
  .action(async (url: string, options) => {
    const spinner = ora('Starting download...').start();

    try {
      const queue = new DownloadQueue(1);
      const progressBar = new cliProgress.SingleBar({
        format: 'Progress |' + chalk.cyan('{bar}') + '| {percentage}% || {value}/{total} MB || Speed: {speed} MB/s',
        barCompleteChar: '\u2588',
        barIncompleteChar: '\u2591',
        hideCursor: true,
      });

      let progressStarted = false;

      queue.on('started', (item) => {
        spinner.stop();
        console.log(chalk.green(`Downloading: ${item.filename}`));
      });

      queue.on('progress', (item) => {
        if (!progressStarted && item.progress.totalBytes > 0) {
          progressBar.start(Math.round(item.progress.totalBytes / 1024 / 1024), 0);
          progressStarted = true;
        }

        if (progressStarted) {
          progressBar.update(Math.round(item.progress.downloadedBytes / 1024 / 1024), {
            speed: (item.progress.speed / 1024 / 1024).toFixed(2),
          });
        }
      });

      queue.on('completed', (item) => {
        if (progressStarted) {
          progressBar.stop();
        }
        spinner.stop();
        console.log(chalk.green(`✓ Download completed: ${item.filename}`));
        process.exit(0);
      });

      queue.on('failed', (item) => {
        if (progressStarted) {
          progressBar.stop();
        }
        spinner.stop();
        console.error(chalk.red(`✗ Download failed: ${item.error?.message}`));
        process.exit(1);
      });

      await queue.add({
        url,
        destination: options.output,
        filename: options.filename,
        resume: options.resume,
      });
    } catch (error) {
      spinner.stop();
      console.error(chalk.red(`Error: ${error}`));
      process.exit(1);
    }
  });

/**
 * Extract and download media from a page
 */
program
  .command('extract <url>')
  .description('Extract and download all media from a page')
  .option('-o, --output <path>', 'Output directory', process.cwd())
  .option('-t, --types <types>', 'Media types to download (comma-separated: image,video,audio)', 'image,video,audio')
  .option('-c, --concurrency <number>', 'Number of concurrent downloads', '3')
  .action(async (url: string, options) => {
    const spinner = ora('Extracting media from page...').start();

    try {
      const parser = new MediaParser();
      const types = options.types.split(',').map((t: string) => t.trim());

      const mediaItems = await parser.parse({
        url,
        includeTypes: types,
      });

      spinner.succeed(`Found ${mediaItems.length} media items`);

      if (mediaItems.length === 0) {
        console.log(chalk.yellow('No media found on this page.'));
        process.exit(0);
      }

      // Display found media
      console.log('\nMedia items:');
      mediaItems.forEach((item, index) => {
        console.log(`${index + 1}. [${item.type}] ${item.filename}`);
      });

      // Start downloads
      const downloadSpinner = ora('Starting downloads...').start();
      const queue = new DownloadQueue(parseInt(options.concurrency));

      let completed = 0;
      let failed = 0;

      queue.on('completed', (item) => {
        completed++;
        downloadSpinner.text = `Progress: ${completed + failed}/${mediaItems.length} (${completed} completed, ${failed} failed)`;

        if (completed + failed === mediaItems.length) {
          downloadSpinner.succeed(`Downloads complete! ${completed} succeeded, ${failed} failed`);
          process.exit(failed > 0 ? 1 : 0);
        }
      });

      queue.on('failed', (item) => {
        failed++;
        console.error(chalk.red(`✗ Failed: ${item.filename} - ${item.error?.message}`));

        if (completed + failed === mediaItems.length) {
          downloadSpinner.succeed(`Downloads complete! ${completed} succeeded, ${failed} failed`);
          process.exit(1);
        }
      });

      // Add all media items to queue
      for (const item of mediaItems) {
        await queue.add({
          url: item.url,
          destination: options.output,
          filename: item.filename,
        });
      }
    } catch (error) {
      spinner.fail('Failed to extract media');
      console.error(chalk.red(`Error: ${error}`));
      process.exit(1);
    }
  });

/**
 * List downloads in queue
 */
program
  .command('list')
  .description('List all downloads in queue')
  .action(() => {
    console.log(chalk.yellow('Queue management coming soon...'));
  });

program.parse(process.argv);
