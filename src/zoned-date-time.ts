/**
 * このクラス ZonedDateTime の役割は、日時演算の実体としての luxon を内部に閉じ込め、利用者側に露出させないことにある
 */
import { DateTime } from 'luxon';
import type { DateInput, DateUnit, Duration, ParseDateOptions, TimeUnit } from './date-util';

/** set で変更する日時の要素。month は1〜12 */
export interface ZonedDateTimeFields {
  year?: number;
  month?: number;
  day?: number;
  hour?: number;
  minute?: number;
  second?: number;
  millisecond?: number;
}

/**
 * 日時を文字列にするときのオプション
 */
export interface ZonedDateTimeFormatOptions {
  /** 月名・曜日名に使うロケール。既定は 'en-US' */
  locale?: string;
}

const DEFAULT_TIMEZONE = 'UTC';

const DEFAULT_LOCALE = 'en-US';

/**
 * タイムゾーンの指定が不正な場合は、日時の不正とは区別して例外にする
 */
const assertZone = (d: DateTime): void => {
  if (!d.isValid && d.invalidReason === 'unsupported zone') {
    throw new RangeError(d.invalidExplanation ?? d.invalidReason);
  }
};

/**
 * set に渡された要素が min〜max の整数であることを確かめる
 */
const assertField = (name: keyof ZonedDateTimeFields, value: number | undefined, min: number, max: number): void => {
  if (value === undefined) {
    return;
  }
  if (!Number.isInteger(value) || value < min || max < value) {
    throw new RangeError(`${name} must be an integer from ${min} to ${max}: ${value}`);
  }
};

/**
 * 日時を表す不変オブジェクト
 * 演算メソッドは自身を変更せず、結果を新しいインスタンスで返す
 * インスタンスごとにタイムゾーンを持ち、startOf / endOf / set や各要素の参照はそのタイムゾーンで計算する
 */
export class ZonedDateTime {
  /**
   * 日時演算インスタンス
   */
  private dateTime: DateTime;

  private constructor(dateTime: DateTime) {
    this.dateTime = dateTime;
  }

  /**
   * 現在時刻を返す
   * タイムゾーンの指定が不正な場合は RangeError をスローする
   *
   * @param {string} [timezone] IANA名。既定は 'UTC'
   * @returns {ZonedDateTime}
   */
  public static now(timezone: string = DEFAULT_TIMEZONE): ZonedDateTime {
    const d = DateTime.now().setZone(timezone);
    assertZone(d);
    return new ZonedDateTime(d);
  }

  /**
   * 値を日時として解釈する
   * 生成したインスタンスは inputTimezone のタイムゾーンを持つ
   * ZonedDateTime を渡した場合、inputTimezone を省略すると渡した ZonedDateTime のタイムゾーンを引き継ぐ
   * duration / startOf / endOf はそのタイムゾーンで計算する
   * 解釈できない値、null / undefined / 空文字は null を返す。タイムゾーンの指定が不正な場合は RangeError をスローする
   *
   * @param {DateInput} value
   * @param {ParseDateOptions} [options]
   * @returns {ZonedDateTime | null}
   */
  public static parse(value: DateInput, options?: ParseDateOptions): ZonedDateTime | null {
    if (value == null || value === '') {
      return null;
    }
    const zone = options?.inputTimezone ?? DEFAULT_TIMEZONE;
    let d: DateTime | null = null;
    if (value instanceof ZonedDateTime) {
      d = options?.inputTimezone ? value.dateTime.setZone(options.inputTimezone) : value.dateTime;
    } else if (value instanceof Date) {
      d = DateTime.fromJSDate(value, { zone: zone });
    } else if (typeof value === 'number') {
      d = Number.isFinite(value) ? DateTime.fromMillis(value, { zone: zone }) : null;
    } else {
      const locale = options?.locale ?? DEFAULT_LOCALE;
      const formats = options?.inputFormat ? [options.inputFormat].flat() : [];
      for (const format of formats) {
        const parsed = DateTime.fromFormat(value, format, {
          zone: zone,
          locale: locale
        });
        assertZone(parsed);
        if (parsed.isValid) {
          d = parsed;
          break;
        }
      }
      if (d == null) {
        d = DateTime.fromISO(value, { zone: zone });
      }
    }
    if (d == null) {
      return null;
    }
    assertZone(d);
    if (!d.isValid) {
      return null;
    }
    if (options?.duration) {
      d = d.plus(options.duration);
    }
    if (options?.startOf) {
      d = d.startOf(options.startOf);
    }
    if (options?.endOf) {
      d = d.endOf(options.endOf);
    }
    return new ZonedDateTime(d);
  }

  /** 年 */
  public get year(): number {
    return this.dateTime.year;
  }

  /** 月(1〜12) */
  public get month(): number {
    return this.dateTime.month;
  }

  /** 日 */
  public get day(): number {
    return this.dateTime.day;
  }

  /** 時 */
  public get hour(): number {
    return this.dateTime.hour;
  }

  /** 分 */
  public get minute(): number {
    return this.dateTime.minute;
  }

  /** 秒 */
  public get second(): number {
    return this.dateTime.second;
  }

  /** ミリ秒 */
  public get millisecond(): number {
    return this.dateTime.millisecond;
  }

  /** 曜日。月曜が1、日曜が7 */
  public get weekday(): number {
    return this.dateTime.weekday;
  }

  /** その月の日数 */
  public get daysInMonth(): number {
    return this.dateTime.daysInMonth as number;
  }

  /** 夏時間の期間中か */
  public get isInDST(): boolean {
    return this.dateTime.isInDST;
  }

  /** タイムゾーン(IANA名) */
  public get timezone(): string {
    return this.dateTime.zoneName as string;
  }

  /**
   * 期間を加算した結果を返す
   * 負の値を指定すると減算になる
   *
   * @param {Duration} duration
   * @returns {ZonedDateTime}
   */
  public plus(duration: Duration): ZonedDateTime {
    return new ZonedDateTime(this.dateTime.plus(duration));
  }

  /**
   * 期間を減算した結果を返す
   *
   * @param {Duration} duration
   * @returns {ZonedDateTime}
   */
  public minus(duration: Duration): ZonedDateTime {
    return new ZonedDateTime(this.dateTime.minus(duration));
  }

  /**
   * 指定した単位の最初の時点に切り捨てた結果を返す(month なら月初の00:00:00.000)
   * week は月曜始まりで切り捨てる
   *
   * @param {DateUnit} unit
   * @returns {ZonedDateTime}
   */
  public startOf(unit: DateUnit): ZonedDateTime {
    return new ZonedDateTime(this.dateTime.startOf(unit));
  }

  /**
   * 指定した単位の最後の時点に切り上げた結果を返す(month なら月末の23:59:59.999)
   * week は日曜終わりで切り上げる
   *
   * @param {DateUnit} unit
   * @returns {ZonedDateTime}
   */
  public endOf(unit: DateUnit): ZonedDateTime {
    return new ZonedDateTime(this.dateTime.endOf(unit));
  }

  /**
   * 指定した要素を変更した結果を返す
   * 範囲外の値や整数でない値を指定した場合は RangeError をスローする
   * day を指定せずに year / month を変更し、日がその月に無い場合は月末日にする(1月31日に { month: 2 } なら2月末日)
   *
   * @param {ZonedDateTimeFields} fields
   * @returns {ZonedDateTime}
   */
  public set(fields: ZonedDateTimeFields): ZonedDateTime {
    assertField('month', fields.month, 1, 12);
    assertField('hour', fields.hour, 0, 23);
    assertField('minute', fields.minute, 0, 59);
    assertField('second', fields.second, 0, 59);
    assertField('millisecond', fields.millisecond, 0, 999);
    // day の上限は変更後の年月で決まる
    const daysInMonth = this.dateTime.set({
      year: fields.year ?? this.year,
      month: fields.month ?? this.month,
      day: 1
    }).daysInMonth as number;
    assertField('day', fields.day, 1, daysInMonth);
    return new ZonedDateTime(this.dateTime.set(fields));
  }

  /**
   * 同じ時刻を別のタイムゾーンで表した結果を返す
   * タイムゾーンの指定が不正な場合は RangeError をスローする
   *
   * @param {string} timezone IANA名
   * @returns {ZonedDateTime}
   */
  public setZone(timezone: string): ZonedDateTime {
    const d = this.dateTime.setZone(timezone);
    assertZone(d);
    return new ZonedDateTime(d);
  }

  /**
   * 自身 − other を unit の単位で返す
   * 両方を自身のタイムゾーンで unit の始まりに切り捨ててから差を取るため、暦の上での差になる(23:00 と翌 01:00 の days は 1)
   *
   * @param {ZonedDateTime} other
   * @param {TimeUnit} unit
   * @returns {number}
   */
  public diff(other: ZonedDateTime, unit: TimeUnit): number {
    // 'days' → 'day' のように切り捨ての単位にする
    const dateUnit = unit.slice(0, -1) as DateUnit;
    const target = other.dateTime.setZone(this.dateTime.zone);
    return this.dateTime.startOf(dateUnit).diff(target.startOf(dateUnit), unit).get(unit);
  }

  /**
   * 時刻を比較する。タイムゾーンが異なっていても同じ時刻なら等しい
   *
   * @param {ZonedDateTime} other
   * @returns {-1 | 0 | 1} 自身が前なら-1、等しければ0、後なら1
   */
  public compareTo(other: ZonedDateTime): -1 | 0 | 1 {
    return Math.sign(this.toMillis() - other.toMillis()) as -1 | 0 | 1;
  }

  /**
   * 同じ時刻か判定する
   *
   * @param {ZonedDateTime} other
   * @returns {boolean}
   */
  public eq(other: ZonedDateTime): boolean {
    return this.compareTo(other) === 0;
  }

  /**
   * 自身が前の時刻か判定する
   *
   * @param {ZonedDateTime} other
   * @returns {boolean}
   */
  public lt(other: ZonedDateTime): boolean {
    return this.compareTo(other) < 0;
  }

  /**
   * 自身が前か同じ時刻か判定する
   *
   * @param {ZonedDateTime} other
   * @returns {boolean}
   */
  public lte(other: ZonedDateTime): boolean {
    return this.compareTo(other) <= 0;
  }

  /**
   * 自身が後の時刻か判定する
   *
   * @param {ZonedDateTime} other
   * @returns {boolean}
   */
  public gt(other: ZonedDateTime): boolean {
    return 0 < this.compareTo(other);
  }

  /**
   * 自身が後か同じ時刻か判定する
   *
   * @param {ZonedDateTime} other
   * @returns {boolean}
   */
  public gte(other: ZonedDateTime): boolean {
    return 0 <= this.compareTo(other);
  }

  /**
   * 自身のタイムゾーンで、指定した書式の文字列にする
   *
   * @param {string} outputFormat
   * @param {ZonedDateTimeFormatOptions} [options]
   * @returns {string}
   */
  public format(outputFormat: string, options?: ZonedDateTimeFormatOptions): string {
    return this.dateTime.toFormat(outputFormat, { locale: options?.locale ?? DEFAULT_LOCALE });
  }

  /**
   * 自身のタイムゾーンで、ISO形式の文字列にする
   *
   * @returns {string}
   */
  public toISO(): string {
    return this.dateTime.toISO() as string;
  }

  /**
   * Date に変換する
   *
   * @returns {Date}
   */
  public toDate(): Date {
    return this.dateTime.toJSDate();
  }

  /**
   * epoch ミリ秒に変換する
   *
   * @returns {number}
   */
  public toMillis(): number {
    return this.dateTime.toMillis();
  }

  /**
   * 自身のタイムゾーンで、ISO形式の文字列にする
   *
   * @returns {string}
   */
  public toString(): string {
    return this.toISO();
  }

  /**
   * epoch ミリ秒を返す。< や > で時刻の前後を比較できるようにするため
   *
   * @returns {number}
   */
  public valueOf(): number {
    return this.toMillis();
  }

  /**
   * プリミティブ値への変換
   * 数値が必要な場面(< や > による比較)では epoch ミリ秒、それ以外(+ による文字列の連結など)ではISO形式の文字列にする
   *
   * @param {string} hint
   * @returns {number | string}
   */
  public [Symbol.toPrimitive](hint: 'number' | 'string' | 'default'): number | string {
    return hint === 'number' ? this.toMillis() : this.toISO();
  }
}
