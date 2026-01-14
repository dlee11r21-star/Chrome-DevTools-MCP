/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type {Dialog, ElementHandle, Page} from 'puppeteer-core';
import z from 'zod';

import type {TraceResult} from '../trace-processing/parse.js';

import type {ToolCategories} from './categories.js';

/**
 * Defines the structure of a tool that can be used by the MCP server.
 *
 * @template Schema The Zod schema for the tool's parameters.
 */
export interface ToolDefinition<Schema extends z.ZodRawShape = z.ZodRawShape> {
  /** The name of the tool. */
  name: string;
  /** A description of what the tool does. */
  description: string;
  /** Annotations for the tool, such as its category and whether it's
   * read-only. */
  annotations: {
    title?: string;
    category: ToolCategories;
    /**
     * If true, the tool does not modify its environment.
     */
    readOnlyHint: boolean;
  };
  /** The Zod schema for the tool's parameters. */
  schema: Schema;
  /** The handler function that implements the tool's logic. */
  handler: (
    request: Request<Schema>,
    response: Response,
    context: Context,
  ) => Promise<void>;
}

/**
 * Represents a request to a tool.
 *
 * @template Schema The Zod schema for the tool's parameters.
 */
export interface Request<Schema extends z.ZodRawShape> {
  /** The parameters for the tool, parsed from the request. */
  params: z.objectOutputType<Schema, z.ZodTypeAny>;
}

/**
 * Represents image content to be attached to a response.
 */
export interface ImageContentData {
  /** The base64-encoded image data. */
  data: string;
  /** The MIME type of the image. */
  mimeType: string;
}

/**
 * Represents a response from a tool.
 */
export interface Response {
  /** Appends a line of text to the response. */
  appendResponseLine(value: string): void;
  /** Sets whether to include the list of pages in the response. */
  setIncludePages(value: boolean): void;
  /** Sets whether to include network requests in the response. */
  setIncludeNetworkRequests(
    value: boolean,
    options?: {pageSize?: number; pageIdx?: number; resourceTypes?: string[]},
  ): void;
  /** Sets whether to include console data in the response. */
  setIncludeConsoleData(value: boolean): void;
  /** Sets whether to include a snapshot of the page content in the response. */
  setIncludeSnapshot(value: boolean): void;
  /** Attaches an image to the response. */
  attachImage(value: ImageContentData): void;
  /** Attaches a network request to the response. */
  attachNetworkRequest(url: string): void;
}

/**
 * Only add methods required by tools/*.
 */
export type Context = Readonly<{
  isRunningPerformanceTrace(): boolean;
  setIsRunningPerformanceTrace(x: boolean): void;
  recordedTraces(): TraceResult[];
  storeTraceRecording(result: TraceResult): void;
  getSelectedPage(): Page;
  getDialog(): Dialog | undefined;
  clearDialog(): void;
  getPageByIdx(idx: number): Page;
  newPage(): Promise<Page>;
  closePage(pageIdx: number): Promise<void>;
  setSelectedPageIdx(idx: number): void;
  getElementByUid(uid: string): Promise<ElementHandle<Element>>;
  setNetworkConditions(conditions: string | null): void;
  setCpuThrottlingRate(rate: number): void;
  saveTemporaryFile(
    data: Uint8Array<ArrayBufferLike>,
    mimeType: 'image/png' | 'image/jpeg' | 'image/webp',
  ): Promise<{filename: string}>;
  saveFile(
    data: Uint8Array<ArrayBufferLike>,
    filename: string,
  ): Promise<{filename: string}>;
  waitForEventsAfterAction(action: () => Promise<unknown>): Promise<void>;
}>;

/**
 * A helper function for defining a tool with a Zod schema.
 *
 * @param definition The tool definition.
 * @returns The tool definition.
 */
export function defineTool<Schema extends z.ZodRawShape>(
  definition: ToolDefinition<Schema>,
) {
  return definition;
}

export const CLOSE_PAGE_ERROR =
  'The last open page cannot be closed. It is fine to keep it open.';

export const timeoutSchema = {
  timeout: z
    .number()
    .int()
    .optional()
    .describe(
      `Maximum wait time in milliseconds. If set to 0, the default timeout will be used.`,
    )
    .transform(value => {
      return value && value <= 0 ? undefined : value;
    }),
};
