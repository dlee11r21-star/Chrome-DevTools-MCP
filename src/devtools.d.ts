/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * A type representing CSS-in-JS, which is a string with a unique tag.
 */
type CSSInJS = string & {_tag: 'CSS-in-JS'};
/**
 * A module declaration for CSS-in-JS files.
 */
declare module '*.css.js' {
  /**
   * The CSS-in-JS styles.
   */
  const styles: CSSInJS;
  export default styles;
}
