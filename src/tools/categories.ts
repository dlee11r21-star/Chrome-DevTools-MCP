/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * The categories of tools available in the MCP server.
 */
export enum ToolCategories {
  /** Tools for automating user input, such as clicks and keyboard input. */
  INPUT_AUTOMATION = 'Input automation',
  /** Tools for controlling browser navigation. */
  NAVIGATION_AUTOMATION = 'Navigation automation',
  /** Tools for emulating device and network conditions. */
  EMULATION = 'Emulation',
  /** Tools for measuring and analyzing performance. */
  PERFORMANCE = 'Performance',
  /** Tools for inspecting and manipulating network requests. */
  NETWORK = 'Network',
  /** Tools for debugging and inspecting the page. */
  DEBUGGING = 'Debugging',
}
