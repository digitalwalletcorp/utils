import { Decimal, ROUNDING_MODE } from './decimal';
import type { NumberSource, RoundingMode } from './decimal';

export { ROUNDING_MODE };
export type { NumberSource, RoundingMode };

// 64bit整数の範囲
const MIN_LONG = new Decimal('-9223372036854775808');
const MAX_LONG = new Decimal('9223372036854775807');

/** 数値パターン */
const NUMBER_PATTERN = new RegExp('([\+\-]?)([0-9]*)[\.]?([0-9]*)');

/** 数値として解釈できる文字列のパターン(符号・小数点・指数表記) */
const NUMERIC_STRING_PATTERN = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

// 空文字・空白のみの文字列はtrueを返す
const isBlank = (value: unknown): value is string => typeof value === 'string' && value.trim() === '';

/**
 * long(64bit)の範囲(-9223372036854775808〜9223372036854775807)の値か判定する
 * Javascriptのnumberの範囲は(-9007199254740991〜9007199254740991)である
 *
 * @param {string | bigint | Decimal} value
 * @param {*} [options]
 *   ├ minValue number 最小値を指定する場合(0を指定すると負数の場合falseを返す)
 *       不正な値を指定した場合は無視される(最小値を-9223372036854775808とみなす)
 * @returns {boolean}
 * @see Number.MAX_SAFE_INTEGER
 * @see Number.MIN_SAFE_INTEGER
 */
export function isLongValue(value: string | bigint | Decimal, options?: {
  minValue?: number;
}): boolean {
  if (value == null || isBlank(value)) {
    return false;
  }
  const min = Number.isFinite(options?.minValue) ? new Decimal(options!.minValue) : MIN_LONG;
  try {
    // -9223372036854775808 <= value <= 9223372036854775807
    return min.lte(value) && MAX_LONG.gte(value);
  } catch (error) {
    // 数値として解釈できない値
    return false;
  }
}

/**
 * 3桁ごとカンマ区切りした文字列を返す
 * 指数表記の値(1e21など)は通常の表記に展開してから区切る
 * 数値として解釈できない文字列はそのまま返し、NaN/Infinityは "NaN"/"Infinity"/"-Infinity" を返す
 *
 * @param {NumberSource | null | undefined} value 値
 * @param {number} [scale] 小数点桁数(補助桁数)
 * @param {RoundingMode} [roundingMode] 丸めモード デフォルトはROUNDING_MODE.roundHalfUp(四捨五入・half-away-from-zero)
 * @returns {string}
 */
export function formatComma(value: NumberSource | null | undefined, scale?: number, roundingMode?: RoundingMode): string {
  if (value == null || value === '') {
    // 空文字を返却
    return '';
  }
  let strValue: string;
  switch (typeof value) {
    case 'number':
      if (!Number.isFinite(value)) {
        // "NaN" / "Infinity" / "-Infinity" を返却
        return String(value);
      }
      // toString()は1e21以上や1e-7以下を指数表記にするため、Decimalで通常の表記に展開する
      strValue = new Decimal(value).toString();
      break;
    case 'string':
      strValue = removeComma(value).trim();
      if (!NUMERIC_STRING_PATTERN.test(strValue)) {
        // 元の文字列を返却
        return value;
      }
      if (/e/i.test(strValue)) {
        // 指数表記を通常の表記に展開する。表示用に '+' を付け直す
        const plusSign = strValue.startsWith('+') ? '+' : '';
        strValue = `${plusSign}${new Decimal(strValue).toString()}`;
      }
      break;
    default:
      // bigint・Decimalの場合
      strValue = value.toString();
  }
  const matches = NUMBER_PATTERN.exec(strValue) as RegExpExecArray;
  const sign = matches[1];
  let natural = matches[2] || '0';
  let decimal = matches[3];
  let dp: number;
  let decimalValue = new Decimal(`${sign === '-' ? '-' : ''}${natural}.${decimal}`);
  const isZero = decimalValue.eq(0);
  if (scale != null) {
    decimalValue = decimalValue.round(scale, roundingMode ?? ROUNDING_MODE.roundHalfUp);
    const roundedMatches = NUMBER_PATTERN.exec(decimalValue.toString()) as RegExpExecArray;
    natural = roundedMatches[2];
    decimal = roundedMatches[3];
    dp = scale;
  } else {
    dp = decimal.length;
  }
  // 値がゼロのときは符号を付けない。ゼロでない値を丸めてゼロになる場合は、JSのtoFixedと同じく符号を残す('-0.001' を小数2桁にすると '-0.00')
  const displaySign = isZero ? '' : sign;
  natural = natural.replace(/(\d)(?=(\d{3})+$)/g, '$1,');
  decimal = `${decimal}${'0'.repeat(dp)}`.substring(0, dp);
  return decimal === ''
    ? `${displaySign}${natural}`
    : `${displaySign}${natural}.${decimal}`;
}

/**
 * カンマを除去する
 *
 * @param {string} value 入力値
 * @returns {string} カンマを取り除いた文字列
 */
export function removeComma(value: string): string {
  return value.replace(/,/g, '');
}

/**
 * 数値を表示ロケールの短縮表記にする。
 * en は 1.2K/3.4M/5.6B、ja は 12万/34億 のように単位が切り替わる。
 *
 * @param {number} value 値
 * @param {string} locale 表示ロケール(例 'ja' / 'en')
 * @returns {string} 短縮表記の文字列
 */
export function formatCompact(value: number, locale: string): string {
  // Intl.NumberFormat は -0 を '-0' と表示するため、String(-0) と同じく符号なしの 0 にそろえる
  return new Intl.NumberFormat(locale, { notation: 'compact' }).format(Object.is(value, -0) ? 0 : value);
}

export type Operator = 'add' | 'sub' | 'times' | 'div';

export interface OperationItem {
  operator: Operator;
  value: NumberSource | null | undefined;
}

/**
 * 複数の演算をまとめて計算する
 * 計算途中は精度を保持し、最後にnumberへ変換する
 * この関数では四則演算の優先順位はなく、与えられた配列の順で計算を行う
 * * 優先順位やカッコの概念がある場合は事前に計算したうえでこの関数を利用する
 *
 * 例)
 * calc(
 *   '123',
 *   [
 *     { operator: 'add', value: '123' },
 *     { operator: 'sub', value: 100 },
 *     { operator: 'times', value: 2 },
 *     { operator: 'div', value: 3 }
 *   ]
 * )
 * 123 + 123 = 246
 * 246 - 100 = 146
 * 146 * 2 = 292
 * 292 / 3 = 97.33333333
 *
 * null等の扱いは add / sub / times / div と同じ
 * 戻り値はnumberのため、Number.MAX_SAFE_INTEGERを超える結果は精度が落ちる
 *
 * @param {NumberSource | null | undefined} initialValue
 * @param {OperationItem[]} operationItems
 *   ├ operator: Operator
 *   ├ value: NumberSource | null | undefined
 * @param {*} [options]
 *   ├ scale 計算結果を丸める小数桁数。指定しない場合は丸めない
 *   ├ roundingMode 丸めモード デフォルトはROUNDING_MODE.roundHalfUp(四捨五入・half-away-from-zero)
 * @returns {number}
 */
export function calc(initialValue: NumberSource | null | undefined, operationItems: OperationItem[], options?: {
  scale?: number;
  roundingMode?: RoundingMode;
}): number {
  let decimal = new Decimal(initialValue);
  for (const item of operationItems) {
    decimal = decimal[item.operator](item.value);
  }
  if (options?.scale != null) {
    decimal = decimal.round(options.scale, options.roundingMode ?? ROUNDING_MODE.roundHalfUp);
  }
  return decimal.toNumber();
}

/**
 * 加算を行う
 * null/undefined/空文字/NaNは0と見做されるため、演算結果に影響しない
 * 戻り値はnumberのため、Number.MAX_SAFE_INTEGERを超える結果は精度が落ちる
 *
 * @param {NumberSource | null | undefined} value1
 * @param {(NumberSource | null | undefined)[]} value2
 * @returns {number}
 */
export function add(value1: NumberSource | null | undefined, ...value2: (NumberSource | null | undefined)[]): number {
  let decimal = new Decimal(value1);
  for (const value of value2) {
    decimal = decimal.add(value);
  }
  return decimal.toNumber();
}

/**
 * 減算を行う
 * null/undefined/空文字/NaNは0と見做されるため、演算結果に影響しない
 * 戻り値はnumberのため、Number.MAX_SAFE_INTEGERを超える結果は精度が落ちる
 *
 * @param {NumberSource | null | undefined} value1
 * @param {(NumberSource | null | undefined)[]} value2
 * @returns {number}
 */
export function sub(value1: NumberSource | null | undefined, ...value2: (NumberSource | null | undefined)[]): number {
  let decimal = new Decimal(value1);
  for (const value of value2) {
    decimal = decimal.sub(value);
  }
  return decimal.toNumber();
}

/**
 * 乗算を行う
 * null/undefined/空文字/NaNは0と見做されるため、演算結果は0になる
 * 元の値を保持したい場合は times(price, discount ?? 1) のようにフォールバック値を指定する
 * 戻り値はnumberのため、Number.MAX_SAFE_INTEGERを超える結果は精度が落ちる
 *
 * @param {NumberSource | null | undefined} value1
 * @param {(NumberSource | null | undefined)[]} value2
 * @returns {number}
 */
export function times(value1: NumberSource | null | undefined, ...value2: (NumberSource | null | undefined)[]): number {
  let decimal = new Decimal(value1);
  for (const value of value2) {
    decimal = decimal.times(value);
  }
  return decimal.toNumber();
}

/**
 * 除算を行う
 * 割る値のnull/undefined/空文字/NaNは1と見做されるため、演算結果に影響しない
 * 割る値に0を指定した場合はゼロ除算エラーになる
 * 戻り値はnumberのため、Number.MAX_SAFE_INTEGERを超える結果は精度が落ちる
 *
 * @param {NumberSource | null | undefined} value1
 * @param {(NumberSource | null | undefined)[]} value2
 * @returns {number}
 */
export function div(value1: NumberSource | null | undefined, ...value2: (NumberSource | null | undefined)[]): number {
  let decimal = new Decimal(value1);
  for (const value of value2) {
    decimal = decimal.div(value);
  }
  return decimal.toNumber();
}

/**
 * 2つの値を数値として比較する
 * null/undefined/空文字/NaNは0と見做す
 * 数値として解釈できない文字列やInfinityを指定した場合はTypeErrorになる
 *
 * @param {NumberSource | null | undefined} value1
 * @param {NumberSource | null | undefined} value2
 * @returns {-1 | 0 | 1} value1がvalue2より小さい場合は-1、等しい場合は0、大きい場合は1
 */
export function compareTo(value1: NumberSource | null | undefined, value2: NumberSource | null | undefined): -1 | 0 | 1 {
  return new Decimal(value1).compareTo(value2);
}

/**
 * 2つの値が数値として等しいかを返す
 * null/undefined/空文字/NaNは0と見做す
 * 数値として解釈できない文字列やInfinityを指定した場合はTypeErrorになる
 *
 * @param {NumberSource | null | undefined} value1
 * @param {NumberSource | null | undefined} value2
 * @returns {boolean}
 */
export function eq(value1: NumberSource | null | undefined, value2: NumberSource | null | undefined): boolean {
  return compareTo(value1, value2) === 0;
}

/**
 * value1がvalue2より小さいかを返す
 * null/undefined/空文字/NaNは0と見做す
 * 数値として解釈できない文字列やInfinityを指定した場合はTypeErrorになる
 *
 * @param {NumberSource | null | undefined} value1
 * @param {NumberSource | null | undefined} value2
 * @returns {boolean}
 */
export function lt(value1: NumberSource | null | undefined, value2: NumberSource | null | undefined): boolean {
  return compareTo(value1, value2) < 0;
}

/**
 * value1がvalue2以下かを返す
 * null/undefined/空文字/NaNは0と見做す
 * 数値として解釈できない文字列やInfinityを指定した場合はTypeErrorになる
 *
 * @param {NumberSource | null | undefined} value1
 * @param {NumberSource | null | undefined} value2
 * @returns {boolean}
 */
export function lte(value1: NumberSource | null | undefined, value2: NumberSource | null | undefined): boolean {
  return compareTo(value1, value2) <= 0;
}

/**
 * value1がvalue2より大きいかを返す
 * null/undefined/空文字/NaNは0と見做す
 * 数値として解釈できない文字列やInfinityを指定した場合はTypeErrorになる
 *
 * @param {NumberSource | null | undefined} value1
 * @param {NumberSource | null | undefined} value2
 * @returns {boolean}
 */
export function gt(value1: NumberSource | null | undefined, value2: NumberSource | null | undefined): boolean {
  return 0 < compareTo(value1, value2);
}

/**
 * value1がvalue2以上かを返す
 * null/undefined/空文字/NaNは0と見做す
 * 数値として解釈できない文字列やInfinityを指定した場合はTypeErrorになる
 *
 * @param {NumberSource | null | undefined} value1
 * @param {NumberSource | null | undefined} value2
 * @returns {boolean}
 */
export function gte(value1: NumberSource | null | undefined, value2: NumberSource | null | undefined): boolean {
  return 0 <= compareTo(value1, value2);
}

/**
 * 数値を指定した桁で丸める
 * null/undefined/空文字はnull、数値として解釈できない文字列はNaNを返す
 * NaN/Infinityはそのまま返す
 * 戻り値はnumberのため、Number.MAX_SAFE_INTEGERを超える結果は精度が落ちる
 *
 * @param {NumberSource | null | undefined} value
 * @param {number} scale
 * @param {RoundingMode} [roundingMode] デフォルトは 1: 四捨五入
 *   0 切り捨て
 *   1 四捨五入
 *   2 ISO丸め
 *   3 切り上げ
 * @returns {number | null}
 * @see ROUNDING_MODE
 */
export function round(
  value: NumberSource | null | undefined,
  scale: number,
  roundingMode?: RoundingMode
): number | null {
  if (value == null) {
    return null;
  }
  const rm = roundingMode ?? ROUNDING_MODE.roundHalfUp;
  switch (typeof value) {
    case 'number':
      if (!Number.isFinite(value)) {
        // NaN/Infinityはそのまま返す
        return value;
      }
      return new Decimal(value).round(scale, rm).toNumber();
    case 'string': {
      if (isBlank(value)) {
        // 空文字は値なしとしてnullと同じ扱いにする
        return null;
      }
      try {
        return new Decimal(value).round(scale, rm).toNumber();
      } catch (error) {
        // 数値として解釈できない文字列
        return Number.NaN;
      }
    }
    default:
      return new Decimal(value).round(scale, rm).toNumber();
  }
}

/**
 * 数値文字列に変換する
 * 指数表記にはならず、通常の表記で返す
 * 数値として解釈できない値はString(value)を返す
 *
 * @param {NumberSource | null | undefined} value
 * @param {*} [options]
 *   ├ scale 小数桁数。指定しない場合は丸めずにすべての桁を返す
 *   ├ roundingMode 丸めモード デフォルトはROUNDING_MODE.roundHalfUp(四捨五入・half-away-from-zero)
 * @returns {string}
 * @see ROUNDING_MODE
 */
export function toString(
  value: NumberSource | null | undefined,
  options?: {
    scale?: number;
    roundingMode?: RoundingMode;
  }
): string {
  if (value == null) {
    return '';
  }
  if (isBlank(value) || (typeof value === 'number' && !Number.isFinite(value))) {
    // 空文字・NaN・Infinityは数値として扱わない
    return String(value);
  }
  try {
    const decimal = new Decimal(value);
    return options?.scale != null
      ? decimal.toFixed(options.scale, options.roundingMode ?? ROUNDING_MODE.roundHalfUp)
      : decimal.toString();
  } catch (error) {
    return String(value);
  }
}

/** toNumber のオプション */
export interface ToNumberOptions {
  /** 未指定(null・undefined・空白のみの文字列)のときに返す値。デフォルトは 'null' */
  empty?: 'null' | 'undefined' | 'zero';
  /** 数値として解釈できない(結果が NaN になる)ときに返す値。デフォルトは 'NaN' */
  nan?: 'NaN' | 'null' | 'undefined';
}

/** options.empty に応じた未指定時の戻り値の型。'zero' は number に含まれるので never */
type EmptyResult<O extends ToNumberOptions> = O extends { empty?: infer E }
  ? E extends 'undefined' ? undefined : E extends 'zero' ? never : null
  : null;

/** options.nan に応じた変換不可時の戻り値の型。'NaN' は number に含まれるので never */
type NanResult<O extends ToNumberOptions> = O extends { nan?: infer N }
  ? N extends 'null' ? null : N extends 'undefined' ? undefined : never
  : never;

/**
 * 数値に変換する
 * 文字列はカンマと前後の空白を除いてから変換する
 * null・undefined・空白のみの文字列は未指定として扱い、options.empty に応じて null(デフォルト)・undefined・0 のいずれかを返す
 * 数値として解釈できない場合は options.nan に応じて NaN(デフォルト)・null・undefined のいずれかを返す
 *
 * @param {NumberSource | null | undefined} value
 * @param {ToNumberOptions} [options]
 *   ├ empty 未指定のときに返す値。'null'(デフォルト) | 'undefined' | 'zero'
 *   └ nan 数値として解釈できないときに返す値。'NaN'(デフォルト) | 'null' | 'undefined'
 * @returns {number | EmptyResult<O> | NanResult<O>} 戻り値の型は options に連動する
 */
export function toNumber<O extends ToNumberOptions = Record<never, never>>(value: NumberSource | null | undefined, options?: O): number | EmptyResult<O> | NanResult<O> {
  type Result = number | EmptyResult<O> | NanResult<O>;
  if (value == null || isBlank(value)) {
    switch (options?.empty) {
      case 'undefined':
        return undefined as Result;
      case 'zero':
        return 0;
      default:
        return null as Result;
    }
  }
  let result: number;
  switch (typeof value) {
    case 'number':
      result = value;
      break;
    case 'bigint':
      result = Number(value);
      break;
    case 'string':
      result = Number(removeComma(value).trim());
      break;
    default:
      // Decimalの場合
      result = value.toNumber();
  }
  if (Number.isNaN(result)) {
    switch (options?.nan) {
      case 'null':
        return null as Result;
      case 'undefined':
        return undefined as Result;
      default:
        return result;
    }
  }
  return result;
}

/**
 * 渡されたバイト数値を桁数に応じてMB,GBなどに単位を変更する
 *
 * @param {NumberSource} bytes
 * @param {*} [options]
 *   ┝ scale 小数以下桁数 デフォルト:2
 *   ┝ roundingMode 丸めモード デフォルトはROUNDING_MODE.roundHalfUp(四捨五入・half-away-from-zero)
 *   ┝ format フォーマットするか。trueを指定した場合、3桁カンマ区切り＋小数末尾0の桁揃え
 * @returns {[string, string]} 精度以下を丸めた数値(文字列)と単位をタプルで返す
 */
export function formatBytes(
  bytes: NumberSource,
  options?: {
    scale?: number;
    roundingMode?: RoundingMode;
    format?: boolean;
  }
): [string, string] {
  if (bytes == null || bytes === '') {
    return [String(bytes), ''];
  }
  let decimalValue: Decimal;
  switch (typeof bytes) {
    case 'number':
      if (Number.isNaN(bytes)) {
        // "NaN" を返却
        return ['NaN', ''];
      }
      decimalValue = new Decimal(bytes);
      break;
    case 'string':
      try {
        decimalValue = new Decimal(removeComma(bytes));
      } catch (error) {
        // 元の文字列を返却
        return [bytes, ''];
      }
      break;
    default:
      // bigint・Decimalの場合
      decimalValue = new Decimal(bytes);
  }
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  while (decimalValue.gte(1024) && i < units.length - 1) {
    decimalValue = decimalValue.div(1024);
    i++;
  }
  const scale = options?.scale ?? 2;
  const roundingMode = options?.roundingMode ?? ROUNDING_MODE.roundHalfUp;
  if (options?.format) {
    return [formatComma(decimalValue.toString(), scale, roundingMode), units[i]];
  }
  return [decimalValue.round(scale, roundingMode).toString(), units[i]];
}
