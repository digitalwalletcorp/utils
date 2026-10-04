/**
 * URLのクエリに指定できる値
 */
export type QueryValue = string | number | boolean | undefined;

/**
 * URLのクエリをキーと値の組で表したもの
 */
export type QueryObject = Record<string, QueryValue | QueryValue[]>;

/**
 * 文字列の前後の空白を取り除く
 * null, undefined, 空文字の場合はそのまま元の値を返す
 *
 * @param {string} str
 * @returns {string}
 */
export function trim(str: string): string {
  if (!str) {
    return str;
  }
  return str.trim();
}

/**
 * 文字列の先頭が英小文字の場合、先頭文字を大文字にする
 * null, undefined, 空文字の場合はそのまま元の値を返す
 *
 * @param {string} str
 * @returns {string}
 */
export function capitalize(str: string): string {
  if (!str) {
    return str;
  }
  return str.replace(/^[a-z]/, c => c.toUpperCase());
}

/**
 * 文字列内の {0} {1} の部分を、配列の添字に該当するパラメータで置換する
 *
 * @param {string} str 元の文字列
 * @param {(string | number | boolean | symbol)[]} [replacements] 置換パラメータ
 * @returns {string}
 */
export function messageFormat(str: string, replacements?: (string | number | boolean | symbol)[]): string {
  if (!str || !replacements || !replacements.length) {
    return str;
  }
  let buf = str;
  for (let i = 0; i < replacements.length; i++) {
    const replacement = replacements[i];
    const value = typeof replacement === 'symbol'
      ? String(replacement.description)
      : String(replacement);
    buf = buf.replace(new RegExp(`\\{${i}\\}`, 'g'), value);
  }
  return buf;
}

/**
 * base, segments, queryを連結してURLを生成する
 *
 * @param {*} options
 *   ├ base {string} https://example.com のようなプロトコル付きURL
 *   ├ segments {(string | number)[]} セグメント
 *       baseが未指定で配列の先頭要素がスラッシュで始まる場合、生成されるパスはスラッシュで始まる絶対パスを示す
 *       baseが未指定で配列の先頭要素がスラッシュで始まらない場合、生成されるパスはスラッシュで始まらない相対パスを示す
 *       baseが指定されている場合は、先頭要素のスラッシュの有無に関わらずbaseに続くURLとして生成する。URLクラスの挙動とは異なる
 *   ├ query {string | QueryObject}
 *       文字列: ?date=2022-11-02&param=abc のようなクエリ。先頭に?がない場合は補完する。エンコードはしない
 *       キーと値の組: { date: '2022-11-02', param: 'abc' }。値が配列の場合は同じキーで複数指定する
 * @returns {string}
 */
export function buildUrl(options: {
  base?: string;
  segments?: (string | number)[];
  query?: string | QueryObject;
}): string {
  const base = options.base?.replace(/\/+$/, '') ?? '';
  const segments = options.segments?.map((seg, idx) => {
    let normalizedSegment = String(seg);
    if (!options.base && idx === 0) {
      // 絶対パスか相対パスかを表すため、baseがない場合の先頭要素だけはスラッシュを1つ残す
      normalizedSegment = normalizedSegment.replace(/^\/+/g, '/');
    } else {
      normalizedSegment = normalizedSegment.replace(/^\/+/g, '');
    }
    return normalizedSegment.replace(/\/+$/g, '');
  }) ?? [];
  const path = [base, ...segments].filter(Boolean).join('/');

  let qs = '';
  if (options.query) {
    if (typeof options.query === 'string') {
      qs = options.query.startsWith('?') ? options.query : `?${options.query}`;
    } else {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(options.query)) {
        if (Array.isArray(value)) {
          for (const v of value) {
            params.append(key, String(v));
          }
        } else if (value != null) {
          params.append(key, String(value));
        }
      }
      const strParams = params.toString();
      if (strParams) {
        qs = `?${strParams}`;
      }
    }
  }
  return `${path}${qs}`;
}
