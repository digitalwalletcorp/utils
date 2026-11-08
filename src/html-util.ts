import { diffChars } from 'diff';
import { formatJsonString } from './json-util';
import type { FormatJsonStringOptions } from './json-util';

/**
 * class属性に指定する値
 * 配列は要素を空白区切りで連結し、Recordは値がtrueのキーだけを連結する
 */
export type HtmlClassValue = string | string[] | Record<string, boolean>;

/**
 * style属性に指定する値
 * Recordのキーはキャメルケースをケバブケースに変換する。数値には単位を付けない
 */
export type HtmlStyleValue = string | Record<string, string | number>;

/**
 * 生成するタグに付与する属性
 */
export interface HtmlTagOptions {
  class?: HtmlClassValue;
  style?: HtmlStyleValue;
}

const HTML_TOKEN = /(<!--[\s\S]*?-->|<[^>]*>|&(?:#\d+|#x[\da-f]+|\w+);)/i;

const HTML_ESCAPE_CHARS: Record<string, string> = {
  '"': '&quot;',
  '&': '&amp;',
  '\'': '&#39;',
  '<': '&lt;',
  '>': '&gt;'
};

const escapeHtml = (str: string): string => str.replace(/["&'<>]/g, (c) => HTML_ESCAPE_CHARS[c]);

const toClassString = (value: HtmlClassValue): string => {
  if (typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.filter(Boolean).join(' ');
  }
  return Object.keys(value).filter(key => value[key]).join(' ');
};

const toStyleString = (value: HtmlStyleValue): string => {
  if (typeof value === 'string') {
    return value;
  }
  return Object.entries(value)
    .map(([key, v]) => {
      // カスタムプロパティ(--xxx)は大文字小文字を区別するため変換しない
      const property = key.startsWith('--') ? key : key.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);
      return `${property}: ${v}`;
    })
    .join('; ');
};

/** diffForWebの既定の文字色 */
const DIFF_STYLES = {
  added: 'color: var(--dwui-color-text-diff-added, light-dark(#006400, rgb(121, 227, 121)))',
  removed: 'color: var(--dwui-color-text-diff-removed, light-dark(#ff0000, rgb(222, 109, 109)))',
  same: 'color: var(--dwui-color-text-diff-same, light-dark(#838383, #808080))'
};

/** highlightWordの既定の背景色・文字色。markタグのブラウザ標準の色をフォールバックにする */
const HIGHLIGHT_STYLE = 'background: var(--dwui-background-highlight, Mark); color: var(--dwui-color-text-highlight, MarkText)';

/**
 * 値をエスケープしたタグを返す
 *
 * @param {string} tagName
 * @param {string} value
 * @param {HtmlTagOptions} [options]
 * @param {string} [defaultStyle] optionsのstyleより前に出力するstyle
 * @returns {string}
 */
const toElement = (tagName: string, value: string, options?: HtmlTagOptions, defaultStyle?: string): string => {
  let attributes = '';
  const className = options?.class == null ? '' : toClassString(options.class);
  if (className) {
    attributes += ` class="${escapeHtml(className)}"`;
  }
  const style = [defaultStyle, options?.style == null ? '' : toStyleString(options.style)].filter(Boolean).join('; ');
  if (style) {
    attributes += ` style="${escapeHtml(style)}"`;
  }
  return `<${tagName}${attributes}>${escapeHtml(value)}</${tagName}>`;
};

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

/**
 * 文字列の中で一致したワードをmarkタグで囲んだHTML文字列を返す
 * markタグは既定の背景色・文字色を持つ。色はCSS変数(--dwui-background-highlight / --dwui-color-text-highlight)で変更できる
 * styleは既定の背景色・文字色より後に出力する
 * オプションのhtmlにより、入力文字列がHTMLなのかプレーンテキストなのかを指定可能
 *
 * 例)
 * HtmlUtil.highlightWord('This is a test message', 'test', { class: 'highlight' });
 * → 'This is a <mark class="highlight" style="background: var(--dwui-background-highlight, Mark); color: var(--dwui-color-text-highlight, MarkText)">test</mark> message'
 *
 * @param {string | null | undefined} value
 * @param {string | null | undefined} word
 * @param {*} [options] markタグに付与するclass, styleのほか、以下を指定できる
 *   ├ class string | string[] | Record<string, boolean>
 *   ├ style string | Record<string, string | number>
 *   ├ caseInsensitive boolean trueを指定した場合、大文字小文字を区別しない
 *   ├ html boolean trueを指定した場合、入力された文字列をHTMLとして扱う
 * @returns {string}
 */
export function highlightWord(
  value: string | null | undefined,
  word: string | null | undefined,
  options?: HtmlTagOptions & {
    caseInsensitive?: boolean;
    html?: boolean;
  }
): string {
  if (!value) {
    return '';
  }

  const toHtml = (text: string): string => options?.html ? text : escapeHtml(text);
  if (!word) {
    return toHtml(value);
  }

  const pattern = word.replace(/[|\\{}()[\]^$+*?.]/g, '\\$&').replace(/-/g, '\\x2d');
  const regex = new RegExp(`(${pattern})`, options?.caseInsensitive ? 'i' : '');
  // キャプチャグループで分割すると、奇数番目の要素が一致した部分になる
  const highlight = (text: string): string => text
    .split(regex)
    .map((part, i) => i % 2 === 0 ? toHtml(part) : toElement('mark', part, options, HIGHLIGHT_STYLE))
    .join('');

  if (!options?.html) {
    return highlight(value);
  }

  // 奇数番目がタグ・コメント・文字参照。偶数番目のテキスト部分だけをハイライトする
  return value
    .split(HTML_TOKEN)
    .map((segment, i) => i % 2 === 1 ? segment : highlight(segment))
    .join('');
}

/**
 * 文字列を1文字ずつ比較し、差分をspanタグで囲んだHTML文字列を返す
 * 追加・削除・一致の部分ごとに既定の文字色を持つ。文字色はCSS変数(--dwui-color-text-diff-added / --dwui-color-text-diff-removed / --dwui-color-text-diff-same)で変更できる
 * 追加・削除・一致の部分ごとに、spanタグに付与するclass, styleを指定できる。styleは既定の文字色より後に出力する
 * 入力文字列はプレーンなテキストであるとみなす
 * 出力される文字列は、diffで埋め込まれるHTMLタグ以外はHTMLエスケープされ、HTMLセーフな文字列となる
 *
 * @param {string | null | undefined} text1 比較元の文字列
 * @param {string | null | undefined} text2 比較される文字列(通常、入力値はこちらに渡す)
 * @param {*} [options]
 *   ├ ignoreCase boolean trueを指定した場合、大文字小文字を区別しない
 *   ├ added HtmlTagOptions text2で追加された部分のspanタグに付与する属性
 *   ├ removed HtmlTagOptions text2で削除された部分のspanタグに付与する属性
 *   ├ same HtmlTagOptions 一致した部分のspanタグに付与する属性
 * @returns {string}
 */
export function diffForWeb(text1: string | null | undefined, text2: string | null | undefined, options?: {
  ignoreCase?: boolean;
  added?: HtmlTagOptions;
  removed?: HtmlTagOptions;
  same?: HtmlTagOptions;
}): string {
  const changes = diffChars(text1 ?? '', text2 ?? '', { ignoreCase: options?.ignoreCase });
  let html = '';
  for (const change of changes) {
    if (change.added) {
      html += toElement('span', change.value, options?.added, DIFF_STYLES.added);
    } else if (change.removed) {
      html += toElement('span', change.value, options?.removed, DIFF_STYLES.removed);
    } else {
      html += toElement('span', change.value, options?.same, DIFF_STYLES.same);
    }
  }
  return html;
}
