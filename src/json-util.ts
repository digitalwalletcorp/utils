/**
 * JSON.parseのreviverが第3引数で受け取る情報
 */
interface JsonReviverContext {
  /** プリミティブ値のJSON上の表記 */
  source?: string;
}

const BIG_INTEGER_LENGTH = 16;

const INTEGER_LITERAL = /^-?\d+$/;

/**
 * JSON文字列をパースする
 * 表記が16文字以上の整数はnumberに変換すると桁落ちする可能性があるため、JSON上の表記のまま文字列で返す
 * そのため、同じ項目でも値の大きさによってnumberとstringが混在する
 *
 * @param {string} source
 * @returns {T}
 */
export function parse<T = any>(source: string): T {
  return JSON.parse(source, (_key: string, value: any, context?: JsonReviverContext) => {
    const literal = context?.source;
    // json-bigint-nativeの判定条件を踏襲して16文字以上の整数は文字列にする
    if (typeof value === 'number' && literal && BIG_INTEGER_LENGTH <= literal.length && INTEGER_LITERAL.test(literal)) {
      return literal;
    }
    return value;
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
 * 値を整形したJSON文字列に変換する
 * JSON文字列を値に持つ項目は、その文字列もオブジェクトとして展開して整形する
 * JSON文字列に変換できない値はそのまま返す
 *
 * @param {any} value
 * @param {number} [nestIndex] 整形するときのネストの深さ。再帰呼び出しで使用する
 * @returns {string}
 */
export function formatJsonString(value: any, nestIndex: number = 0): string {
  if (value == null) {
    return value;
  }
  switch (typeof value) {
    case 'string':
      if (/^(\{|\[)/.test(value)) {
        try {
          const obj = parse(value);
          if (typeof obj === 'object') {
            return formatJsonString(obj, nestIndex);
          }
        } catch (error) {
          // JSONとしてパースできない文字列はそのまま返す
        }
      }
      break;
    case 'object': {
      if (typeof value.toFixed === 'function') {
        // Number系の値はここに到達した時点で小数点の末尾0は消失しているため復元は不可能
        // 例) 1000.00000000 のような値でBigNumberに変換された情報は '1000' になる
        return value.toFixed();
      }
      if (typeof value.toJSON === 'function') {
        // ルート階層以外では、親階層のstringifyにtoJSONの戻り値を出力させるため文字列化せずに返す
        return 0 < nestIndex ? value : stringify(value);
      }
      let formatted: any;
      if (Array.isArray(value)) {
        formatted = value.map(a => formatJsonString(a, nestIndex + 1));
      } else {
        formatted = {};
        for (const key of Object.keys(value)) {
          formatted[key] = formatJsonString(value[key], nestIndex + 1);
        }
      }
      // この階層ではnestIndexは1増えているので、stringifyのインデントにネスト数*2を加算する
      const str = stringify(formatted, undefined, Math.max(2, (nestIndex + 1) * 2))
        .replace(/"{/g, '{')
        .replace(/}"/g, '}')
        .replace(/"\[/g, '[')
        .replace(/\]"/g, ']')
        .replace(/\\n/g, '\n')
        .replace(/\\"/g, '"');
      if (0 < nestIndex) {
        // ルート階層以外では、stringifyされた文字列の最後の'}'や最後の']'に個別にネストの深さに応じたインデントを設定する必要あり
        const split = str.split('\n');
        split[split.length - 1] = `${' '.repeat(nestIndex * 2)}${split[split.length - 1]}`;
        return split.join('\n');
      }
      return str;
    }
    default:
  }
  return value;
}

/**
 * 値がJSON文字列か判定する
 * オブジェクトまたは配列を表すJSON文字列の場合だけtrueを返す
 *
 * @param {any} value
 * @returns {boolean}
 */
export function isJsonString(value: any): boolean {
  if (!value || typeof value !== 'string' || !/^(\{|\[)/.test(value)) {
    return false;
  }
  try {
    return typeof parse(value) === 'object';
  } catch (error) {
    return false;
  }
}
