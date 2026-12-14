/**
 * JSON.parseのreviverが第3引数で受け取る情報
 */
export interface JsonReviverContext {
  /** プリミティブ値のJSON上の表記 */
  source?: string;
}

const INTEGER_LITERAL = /^-?\d+$/;

/**
 * JSON文字列をパースする
 * Number.MIN_SAFE_INTEGER〜Number.MAX_SAFE_INTEGERの範囲外の整数はnumberに変換すると桁落ちするため、JSON上の表記のまま文字列で返す
 * そのため、同じ項目でも値の大きさによってnumberとstringが混在する
 * reviverには、範囲外の整数を文字列にした後の値を渡す
 *
 * @param {string} source
 * @param {(this: any, key: string, value: any, context?: JsonReviverContext) => any} [reviver]
 * @returns {T}
 */
export function parse<T = any>(source: string, reviver?: (this: any, key: string, value: any, context?: JsonReviverContext) => any): T {
  return JSON.parse(source, function(this: any, key: string, value: any, context?: JsonReviverContext) {
    const literal = context?.source;
    let result = value;
    if (typeof value === 'number' && !Number.isSafeInteger(value) && literal && INTEGER_LITERAL.test(literal)) {
      result = literal;
    }
    return reviver ? reviver.call(this, key, result, context) : result;
  }) as T;
}

/**
 * 値をJSON文字列に変換する
 * bigintは文字列として出力する
 *
 * @param {any} value
 * @param {(this: any, key: string, value: any) => any} [replacer]
 * @param {string | number} [space]
 * @param {*} [options]
 *   ├ circular 'replace' 循環参照を'[Circular]'に置き換える。未指定の場合、循環参照があればTypeErrorをスローする
 * @returns {string}
 */
export function stringify(value: any, replacer?: (this: any, key: string, value: any) => any, space?: string | number, options?: {
  circular?: 'replace';
}): string {
  // 祖先の「元の値」と「replacerを適用した後の値」の組。JSON.stringifyが走査するのは後者だが、循環参照の判定は前者で行う。
  // replacerが新しいオブジェクトを返す場合でも、元の値が同じなら循環参照として検出できるようにするため
  const ancestors: { original: any; replaced: object; }[] = [];
  return JSON.stringify(value, function(this: any, key: string, current: any) {
    let result = replacer ? replacer.call(this, key, current) : current;
    if (typeof result === 'bigint') {
      result = result.toString();
    }
    if (options?.circular !== 'replace' || typeof result !== 'object' || result === null) {
      return result;
    }
    // thisは処理中の値を持つ親オブジェクトである。親より後に積まれた要素は、走査を終えた兄弟の子孫なので取り除く。
    // 残った要素は処理中の値の祖先だけになる。祖先に含まれる値だけを循環参照とみなすため、複数箇所から参照されているだけのオブジェクトは置き換えない。
    while (ancestors.length && ancestors[ancestors.length - 1].replaced !== this) {
      ancestors.pop();
    }
    if (ancestors.some(ancestor => ancestor.original === current || ancestor.replaced === result)) {
      return '[Circular]';
    }
    ancestors.push({ original: current, replaced: result });
    return result;
  }, space);
}

/**
 * formatJsonStringのオプション
 */
export interface FormatJsonStringOptions {
  /** インデントのスペース数。0を指定すると改行・インデントなしの1行にする デフォルト 2 */
  spaces?: number;
  /** 改行コード デフォルト '\n' */
  newline?: string;
  /** 展開するネストの深さ。ルートを0とし、これを超える深さのオブジェクト・配列は "[Object]" / "[Array]" に置き換える。未指定の場合は制限なし */
  maxDepth?: number;
  /** 文字列値1項目あたりの最大文字数。超える部分を切り捨てて末尾に '...' を付ける。未指定の場合は制限なし */
  maxStringLength?: number;
  /** trueの場合、オブジェクトのキーをコード単位の昇順に並べる デフォルト false */
  sort?: boolean;
}

interface FormatContext {
  spaces: number;
  newline: string;
  maxDepth: number;
  maxStringLength: number;
  sort: boolean;
  /** 処理中の値の祖先。循環参照の判定に使う */
  ancestors: object[];
}

const JSON_LIKE_PATTERN = /^(\{|\[)/;

/**
 * オブジェクトまたは配列を表すJSON文字列をパースする
 * それ以外の文字列、パースできない文字列はundefinedを返す
 *
 * @param {string} value
 * @returns {object | undefined}
 */
function parseJsonLike(value: string): object | undefined {
  if (!JSON_LIKE_PATTERN.test(value)) {
    return undefined;
  }
  try {
    const parsed = parse(value);
    return typeof parsed === 'object' && parsed !== null ? parsed : undefined;
  } catch (error) {
    return undefined;
  }
}

/**
 * 文字列をmaxStringLengthに収まるよう切り詰める
 * サロゲートペアを分断しないようコードポイント単位で数える
 *
 * @param {string} value
 * @param {FormatContext} context
 * @returns {string}
 */
function truncate(value: string, context: FormatContext): string {
  if (value.length <= context.maxStringLength) {
    return value;
  }
  const chars = Array.from(value);
  return chars.length <= context.maxStringLength ? value : `${chars.slice(0, context.maxStringLength).join('')}...`;
}

/**
 * 文字列をJSONの文字列リテラルにする
 * 改行と二重引用符は、表示したときに読めるようエスケープしない
 *
 * @param {string} value
 * @returns {string}
 */
function quoteString(value: string): string {
  return JSON.stringify(value).replace(/\\(.)/g, (escaped, char) => {
    switch (char) {
      case 'n':
        return '\n';
      case '"':
        return '"';
      default:
        return escaped;
    }
  });
}

/**
 * valueをJSON文字列に変換する
 * JSON.stringifyが出力しない値(undefined・関数・symbol)はundefinedを返す
 *
 * @param {any} value
 * @param {number} depth ルートを0とするネストの深さ
 * @param {string} key 親オブジェクトでのキー。toJSONに渡す
 * @param {FormatContext} context
 * @returns {string | undefined}
 */
function formatValue(value: any, depth: number, key: string, context: FormatContext): string | undefined {
  switch (typeof value) {
    case 'string': {
      const parsed = parseJsonLike(value);
      return parsed === undefined ? quoteString(truncate(value, context)) : formatValue(parsed, depth, key, context);
    }
    case 'number':
    case 'boolean':
      return JSON.stringify(value);
    case 'bigint':
      return JSON.stringify(value.toString());
    case 'object': {
      if (value === null) {
        return 'null';
      }
      if (typeof value.toFixed === 'function') {
        return JSON.stringify(value.toFixed());
      }
      if (typeof value.toJSON === 'function') {
        return formatValue(value.toJSON(key), depth, key, context);
      }
      if (context.ancestors.includes(value)) {
        return '"[Circular]"';
      }
      const isArray = Array.isArray(value);
      if (context.maxDepth < depth) {
        return isArray ? '"[Array]"' : '"[Object]"';
      }
      context.ancestors.push(value);
      try {
        return formatContainer(value, isArray, depth, context);
      } finally {
        context.ancestors.pop();
      }
    }
    default:
      return undefined;
  }
}

/**
 * オブジェクトまたは配列の要素を整形して括弧で囲む
 *
 * @param {any} value
 * @param {boolean} isArray
 * @param {number} depth
 * @param {FormatContext} context
 * @returns {string}
 */
function formatContainer(value: any, isArray: boolean, depth: number, context: FormatContext): string {
  const separator = context.spaces === 0 ? ':' : ': ';
  const entries: string[] = [];
  if (isArray) {
    for (let i = 0; i < value.length; i++) {
      entries.push(formatValue(value[i], depth + 1, String(i), context) ?? 'null');
    }
  } else {
    const keys = Object.keys(value);
    if (context.sort) {
      keys.sort();
    }
    for (const key of keys) {
      const formatted = formatValue(value[key], depth + 1, key, context);
      if (formatted !== undefined) {
        entries.push(`${JSON.stringify(key)}${separator}${formatted}`);
      }
    }
  }
  const [open, close] = isArray ? ['[', ']'] : ['{', '}'];
  if (entries.length === 0) {
    return `${open}${close}`;
  }
  if (context.spaces === 0) {
    return `${open}${entries.join(',')}${close}`;
  }
  const indent = ' '.repeat(context.spaces * (depth + 1));
  const closeIndent = ' '.repeat(context.spaces * depth);
  return `${open}${context.newline}${indent}${entries.join(`,${context.newline}${indent}`)}${context.newline}${closeIndent}${close}`;
}

/**
 * 値を整形したJSON文字列に変換する
 * JSON文字列を値に持つ項目は、その文字列もオブジェクトとして展開して整形する
 * 循環参照は "[Circular]" に置き換える
 * オブジェクト・配列・それらを表すJSON文字列以外の値はそのまま返す
 *
 * @param {any} value
 * @param {FormatJsonStringOptions} [options]
 * @returns {string}
 * @see FormatJsonStringOptions
 */
export function formatJsonString(value: any, options?: FormatJsonStringOptions): string {
  if (value == null) {
    return value;
  }
  const context: FormatContext = {
    spaces: options?.spaces ?? 2,
    newline: options?.newline ?? '\n',
    maxDepth: options?.maxDepth ?? Number.POSITIVE_INFINITY,
    maxStringLength: options?.maxStringLength ?? Number.POSITIVE_INFINITY,
    sort: options?.sort ?? false,
    ancestors: []
  };
  switch (typeof value) {
    case 'string': {
      const parsed = parseJsonLike(value);
      return parsed === undefined ? value : formatValue(parsed, 0, '', context) as string;
    }
    case 'object':
      return formatValue(value, 0, '', context) ?? value;
    default:
      return value;
  }
}

/**
 * 値がJSON文字列か判定する
 * オブジェクトまたは配列を表すJSON文字列の場合だけtrueを返す
 *
 * @param {any} value
 * @returns {boolean}
 */
export function isJsonString(value: any): boolean {
  if (!value || typeof value !== 'string' || !JSON_LIKE_PATTERN.test(value)) {
    return false;
  }
  try {
    return typeof parse(value) === 'object';
  } catch (error) {
    return false;
  }
}
