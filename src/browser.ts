/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import type {
  Browser,
  ChromeReleaseChannel,
  ConnectOptions,
  LaunchOptions,
  Target,
} from 'puppeteer-core';
import puppeteer from 'puppeteer-core';

let browser: Browser | undefined;

const ignoredPrefixes = new Set([
  'chrome://',
  'chrome-extension://',
  'chrome-untrusted://',
  'devtools://',
]);

function targetFilter(target: Target): boolean {
  if (target.url() === 'chrome://newtab/') {
    return true;
  }
  for (const prefix of ignoredPrefixes) {
    if (target.url().startsWith(prefix)) {
      return false;
    }
  }
  return true;
}

const connectOptions: ConnectOptions = {
  targetFilter,
  // We do not expect any single CDP command to take more than 10sec.
  protocolTimeout: 10_000,
};

/**
 * Ensures that a browser instance is connected, connecting if necessary.
 *
 * @param browserURL The URL of the browser to connect to.
 * @returns A promise that resolves to the browser instance.
 */
export async function ensureBrowserConnected(browserURL: string) {
  if (browser?.connected) {
    return browser;
  }
  browser = await puppeteer.connect({
    ...connectOptions,
    browserURL,
    defaultViewport: null,
  });
  return browser;
}

/**
 * Options for launching a browser instance.
 */
interface McpLaunchOptions {
  /**
   * Whether to accept insecure certificates.
   */
  acceptInsecureCerts?: boolean;
  /**
   * The path to the browser executable.
   */
  executablePath?: string;
  /**
   * The path to a custom DevTools frontend.
   */
  customDevTools?: string;
  /**
   * The Chrome release channel to use.
   */
  channel?: Channel;
  /**
   * The path to the user data directory.
   */
  userDataDir?: string;
  /**
   * Whether to launch the browser in headless mode.
   */
  headless: boolean;
  /**
   * Whether to use an isolated profile.
   */
  isolated: boolean;
  /**
   * A writable stream to pipe browser logs to.
   */
  logFile?: fs.WriteStream;
  /**
   * The viewport size.
   */
  viewport?: {
    width: number;
    height: number;
  };
  /**
   * Additional arguments to pass to the browser.
   */
  args?: string[];
}

/**
 * Launches a new browser instance.
 *
 * @param options The launch options.
 * @returns A promise that resolves to the browser instance.
 */
export async function launch(options: McpLaunchOptions): Promise<Browser> {
  const {channel, executablePath, customDevTools, headless, isolated} = options;
  const profileDirName =
    channel && channel !== 'stable'
      ? `chrome-profile-${channel}`
      : 'chrome-profile';

  let userDataDir = options.userDataDir;
  if (!isolated && !userDataDir) {
    userDataDir = path.join(
      os.homedir(),
      '.cache',
      'chrome-devtools-mcp',
      profileDirName,
    );
    await fs.promises.mkdir(userDataDir, {
      recursive: true,
    });
  }

  const args: LaunchOptions['args'] = [
    ...(options.args ?? []),
    '--hide-crash-restore-bubble',
  ];
  if (customDevTools) {
    args.push(`--custom-devtools-frontend=file://${customDevTools}`);
  }
  let puppeteerChannel: ChromeReleaseChannel | undefined;
  if (!executablePath) {
    puppeteerChannel =
      channel && channel !== 'stable'
        ? (`chrome-${channel}` as ChromeReleaseChannel)
        : 'chrome';
  }

  try {
    const browser = await puppeteer.launch({
      ...connectOptions,
      channel: puppeteerChannel,
      executablePath,
      defaultViewport: null,
      userDataDir,
      pipe: true,
      headless,
      args,
      acceptInsecureCerts: options.acceptInsecureCerts,
    });
    if (options.logFile) {
      // FIXME: we are probably subscribing too late to catch startup logs. We
      // should expose the process earlier or expose the getRecentLogs() getter.
      browser.process()?.stderr?.pipe(options.logFile);
      browser.process()?.stdout?.pipe(options.logFile);
    }
    if (options.viewport) {
      const [page] = await browser.pages();
      // @ts-expect-error internal API for now.
      await page?.resize({
        contentWidth: options.viewport.width,
        contentHeight: options.viewport.height,
      });
    }
    return browser;
  } catch (error) {
    if (
      userDataDir &&
      ((error as Error).message.includes('The browser is already running') ||
        (error as Error).message.includes('Target closed') ||
        (error as Error).message.includes('Connection closed'))
    ) {
      throw new Error(
        `The browser is already running for ${userDataDir}. Use --isolated to run multiple browser instances.`
      );
    }
    throw error;
  }
}

/**
 * Ensures that a browser instance is launched, launching one if necessary.
 *
 * @param options The launch options.
 * @returns A promise that resolves to the browser instance.
 */
export async function ensureBrowserLaunched(
  options: McpLaunchOptions,
): Promise<Browser> {
  if (browser?.connected) {
    return browser;
  }
  browser = await launch(options);
  return browser;
}

/**
 * The Chrome release channel.
 */
export type Channel = 'stable' | 'canary' | 'beta' | 'dev';
