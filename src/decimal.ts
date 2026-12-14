/**
 * このクラス Decimal の役割は、算術演算の実体としての Big を内部に閉じ込め、利用者側に露出させないことにある。
 * 2026-10-08時点では big.js に依存しているが、将来的に演算演算のライブラリを変更した場合に
 * 安全・簡単に移行できることを目的としている。
 */
import { Big } from 'big.js';

/**
 * 数値として扱える値の型
 */
export type NumberSource = number | string | bigint | Decimal;

/**
 * 丸めモード
 */
export const ROUNDING_MODE = {
  /**
   * Rounds towards zero.
   * I.e. truncate, no rounding.
   */
  roundDown: 0,
  /**
   * Rounds towards nearest neighbour.
   * If equidistant, rounds away from zero.
   */
  roundHalfUp: 1,
  /**
   * Rounds towards nearest neighbour.
   * If equidistant, rounds towards even neighbour.
   */
  roundHalfEven: 2,
  /**
   * Rounds away from zero.
   */
  roundUp: 3
} as const;

export type RoundingMode = typeof ROUNDING_MODE[keyof typeof ROUNDING_MODE];

/**
 * Decimalの生成・演算に渡せる値の型
 * null/undefined/空文字/NaNは0とみなす(divの割る値は1とみなす)
 */
export type DecimalSource = NumberSource | null | undefined;

/** 除算で保持する小数桁数 */
const DIVISION_SCALE = 20;

/** 数値として解釈できる文字列のパターン(符号・小数点・指数表記) */
const NUMERIC_STRING_PATTERN = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

// 独立したコンストラクタにすることで、利用側がグローバルの Big.DP / Big.RM を書き換えても影響を受けないようにする
const BigNumber = Big();
BigNumber.DP = DIVISION_SCALE;
BigNumber.RM = ROUNDING_MODE.roundHalfUp;

// null/undefined/空文字/NaNはtrueを返す
const isEmpty = (value: DecimalSource): value is null | undefined | '' => value == null || value === '' || (typeof value === 'number' && Number.isNaN(value));

/**
 * 任意精度の10進数を表す不変オブジェクト
 * 演算メソッドは自身を変更せず、結果を新しいインスタンスで返す
 * 除算は小数20桁(roundHalfUp)まで保持し、それ以降の桁は切り捨てではなく丸める
 */
export class Decimal {
  /** 丸めモード */
  public static readonly ROUNDING_MODE = ROUNDING_MODE;

  /**
   * 算術演算インスタンス
   */
  private big: Big;

  /**
   * @param {DecimalSource} value 数値、数値文字列、bigint、Decimal
   *   null/undefined/空文字/NaNは0とみなす
   *   数値として解釈できない文字列・Infinityは TypeError をスローする
   */
  constructor(value: DecimalSource) {
    this.big = Decimal.toBig(value);
  }

  private static toBig(value: DecimalSource): Big {
    if (isEmpty(value)) {
      return BigNumber(0);
    }
    if (value instanceof Decimal) {
      return value.big;
    }
    switch (typeof value) {
      case 'number':
        if (!Number.isFinite(value)) {
          throw new TypeError(`Invalid number: ${value}`);
        }
        return BigNumber(value);
      case 'bigint':
        return BigNumber(value.toString());
      default: {
        const trimmed = value.trim();
        if (!NUMERIC_STRING_PATTERN.test(trimmed)) {
          throw new TypeError(`Invalid number: ${value}`);
        }
        // 先頭の '+' は数値として解釈できる表記だが、内部の算術ライブラリが受け付けないため取り除く
        return BigNumber(trimmed.replace(/^\+/, ''));
      }
    }
  }

  private static wrap(big: Big): Decimal {
    const decimal = new Decimal(0);
    decimal.big = big;
    return decimal;
  }

  /**
   * 加算した結果を返す
   * null/undefined/空文字/NaNは0とみなす
   *
   * @param {DecimalSource} value
   * @returns {Decimal}
   */
  public add(value: DecimalSource): Decimal {
    return Decimal.wrap(this.big.add(Decimal.toBig(value)));
  }

  /**
   * 減算した結果を返す
   * null/undefined/空文字/NaNは0とみなす
   *
   * @param {DecimalSource} value
   * @returns {Decimal}
   */
  public sub(value: DecimalSource): Decimal {
    return Decimal.wrap(this.big.sub(Decimal.toBig(value)));
  }

  /**
   * 乗算した結果を返す
   * null/undefined/空文字/NaNは0とみなすため、結果は0になる
   * 元の値を保持したい場合は times(discount ?? 1) のようにフォールバック値を指定する
   *
   * @param {DecimalSource} value
   * @returns {Decimal}
   */
  public times(value: DecimalSource): Decimal {
    // 掛ける値が空のとき、0とみなすべきか元の値を保持すべきかは計算対象によって異なる
    //   手数料 x 件数: 件数が未定義なら総額は0が適切
    //   商品価格 x 割引率: 割引率が未定義なら元の価格が適切
    // 1とみなすと、new Decimal(null).times(3) は 0、new Decimal(3).times(null) は 3 になり、引数の順序で結果が変わる
    // そのため常に0とみなし、元の値を保持したい場合は呼び出し側でフォールバック値を指定する
    return Decimal.wrap(this.big.times(Decimal.toBig(value)));
  }

  /**
   * 除算した結果を返す
   * 結果は小数20桁(roundHalfUp)まで保持する
   * 割る値のnull/undefined/空文字/NaNは1とみなすため、結果は元の値と同じになる
   * 割る値に0を指定した場合は RangeError をスローする
   *
   * @param {DecimalSource} value
   * @returns {Decimal}
   */
  public div(value: DecimalSource): Decimal {
    // 割る値が空のとき、0とみなすとすべてゼロ除算エラーになり計算が成り立たないため1とみなす
    if (isEmpty(value)) {
      return Decimal.wrap(this.big);
    }
    const divisor = Decimal.toBig(value);
    if (divisor.eq(0)) {
      throw new RangeError('Division by zero');
    }
    return Decimal.wrap(this.big.div(divisor));
  }

  /**
   * 指定した小数桁で丸めた結果を返す
   * 負の桁数を指定すると整数部を丸める(-2 なら百の位)
   *
   * @param {number} [scale] 小数桁数 デフォルトは0
   * @param {RoundingMode} [roundingMode] 丸めモード デフォルトはROUNDING_MODE.roundHalfUp(四捨五入・half-away-from-zero)
   * @returns {Decimal}
   */
  public round(scale: number = 0, roundingMode: RoundingMode = ROUNDING_MODE.roundHalfUp): Decimal {
    return Decimal.wrap(this.big.round(scale, roundingMode));
  }

  /**
   * 絶対値を返す
   *
   * @returns {Decimal}
   */
  public abs(): Decimal {
    return Decimal.wrap(this.big.abs());
  }

  /**
   * 値を比較する
   * null/undefined/空文字/NaNは0とみなす
   *
   * @param {DecimalSource} value
   * @returns {-1 | 0 | 1} 自身が小さければ-1、等しければ0、大きければ1
   */
  public compareTo(value: DecimalSource): -1 | 0 | 1 {
    return this.big.cmp(Decimal.toBig(value));
  }

  /**
   * 等しいか判定する
   * null/undefined/空文字/NaNは0とみなす
   *
   * @param {DecimalSource} value
   * @returns {boolean}
   */
  public eq(value: DecimalSource): boolean {
    return this.compareTo(value) === 0;
  }

  /**
   * 自身が小さいか判定する
   * null/undefined/空文字/NaNは0とみなす
   *
   * @param {DecimalSource} value
   * @returns {boolean}
   */
  public lt(value: DecimalSource): boolean {
    return this.compareTo(value) < 0;
  }

  /**
   * 自身が小さいか等しいか判定する
   * null/undefined/空文字/NaNは0とみなす
   *
   * @param {DecimalSource} value
   * @returns {boolean}
   */
  public lte(value: DecimalSource): boolean {
    return this.compareTo(value) <= 0;
  }

  /**
   * 自身が大きいか判定する
   * null/undefined/空文字/NaNは0とみなす
   *
   * @param {DecimalSource} value
   * @returns {boolean}
   */
  public gt(value: DecimalSource): boolean {
    return 0 < this.compareTo(value);
  }

  /**
   * 自身が大きいか等しいか判定する
   * null/undefined/空文字/NaNは0とみなす
   *
   * @param {DecimalSource} value
   * @returns {boolean}
   */
  public gte(value: DecimalSource): boolean {
    return 0 <= this.compareTo(value);
  }

  /**
   * numberに変換する
   * Number.MAX_SAFE_INTEGERを超える値や、numberで表現できない桁数の小数は精度が落ちる
   *
   * @returns {number}
   */
  public toNumber(): number {
    return this.big.toNumber();
  }

  /**
   * 指定した小数桁で丸め、小数桁を0で埋めた文字列に変換する
   * 指数表記にはならず、通常の表記で返す
   * ゼロでない値を丸めて0になる場合は、JSのtoFixedと同じく符号を残す('-0.001' を小数2桁にすると '-0.00')
   *
   * @param {number} scale 小数桁数
   * @param {RoundingMode} [roundingMode] 丸めモード デフォルトはROUNDING_MODE.roundHalfUp(四捨五入・half-away-from-zero)
   * @returns {string}
   */
  public toFixed(scale: number, roundingMode: RoundingMode = ROUNDING_MODE.roundHalfUp): string {
    return this.big.toFixed(scale, roundingMode);
  }

  /**
   * 文字列に変換する
   * 指数表記にはならず、通常の表記で返す
   *
   * @returns {string}
   */
  public toString(): string {
    return this.big.toFixed();
  }
}
