import { formatJsonString } from './json-util';
import type { FormatJsonStringOptions } from './json-util';

const HTML_TOKEN = /(<!--[\s\S]*?-->|<[^>]*>|&(?:#\d+|#x[\da-f]+|\w+);)/i;

const HTML_ESCAPE_CHARS: Record<string, string> = {
  '"': '&quot;',
  '&': '&amp;',
  '\'': '&#39;',
  '<': '&lt;',
  '>': '&gt;'
};

const escapeHtml = (str: string): string => str.replace(/["&'<>]/g, (c) => HTML_ESCAPE_CHARS[c]);

/**
 * 文字列をWEB表示用にフォーマットする
 * オプションのhtmlにより、入力文字列がHTMLなのかプレーンテキストなのかを指定可能
 *
 * @param {string | null | undefined} str
 * @param {*} [options]
 *   ├ html boolean trueを指定した場合、入力された文字列をHTMLとして扱う
 * @returns {string}
 */
export function formatStringForWeb(str: string | null | undefined, options?: {
  html?: boolean;
}): string {
  if (!str) {
    return '';
  }

  const formatText = (text: string): string => text
    .replace(/\r\n|\r|\n/g, '<br>')
    .replace(/\t/g, '&nbsp;&nbsp;')
    .replace(/ /g, '&nbsp;');

  if (options?.html) {
    // 奇数番目がタグ・コメント・文字参照。偶数番目のテキスト部分だけをフォーマットする
    return str
      .split(HTML_TOKEN)
      .map((segment, i) => i % 2 === 1 ? segment : formatText(segment))
      .join('');
  }

  return formatText(escapeHtml(str));
}

/**
 * 値を整形したJSON文字列にしてWEB表示用にフォーマットする
 * formatJsonStringで整形した文字列をformatStringForWebで変換する
 *
 * @param {any} value
 * @param {*} [options] formatJsonStringのオプションに以下を加えたもの
 *   ├ html boolean trueを指定した場合、文字列をHTMLとして扱う
 * @returns {string}
 */
export function formatJsonStringForWeb(value: any, options?: FormatJsonStringOptions & {
  html?: boolean;
}): string {
  const { html, ...formatOptions } = options ?? {};
  const json = formatJsonString(value, formatOptions);
  return json == null ? '' : formatStringForWeb(String(json), { html });
}
