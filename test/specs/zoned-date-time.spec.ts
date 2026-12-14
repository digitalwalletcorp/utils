import { describe, it, expect, vi, afterEach } from 'vitest';
import { ZonedDateTime } from '@/zoned-date-time';

const parse = (value: string, timezone: string = 'UTC'): ZonedDateTime => ZonedDateTime.parse(value, { inputTimezone: timezone }) as ZonedDateTime;

describe('@/zoned-date-time.ts', () => {

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('now', () => {
    it('現在時刻を指定したタイムゾーンで返すこと', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2024-01-31T20:00:00Z'));
      expect(ZonedDateTime.now().toISO()).toBe('2024-01-31T20:00:00.000Z');
      expect(ZonedDateTime.now('Asia/Tokyo').toISO()).toBe('2024-02-01T05:00:00.000+09:00');
    });
    it('タイムゾーンの指定が不正な場合はRangeErrorをスローすること', () => {
      expect(() => ZonedDateTime.now('Foo/Bar')).toThrow(RangeError);
    });
  });

  describe('parse', () => {
    it('ISO形式の文字列・Date・epochミリ秒を解釈すること', () => {
      expect(ZonedDateTime.parse('2024-01-31T10:00:00Z')?.toISO()).toBe('2024-01-31T10:00:00.000Z');
      expect(ZonedDateTime.parse(new Date('2024-01-31T10:00:00Z'))?.toISO()).toBe('2024-01-31T10:00:00.000Z');
      expect(ZonedDateTime.parse(1706695200000)?.toISO()).toBe('2024-01-31T10:00:00.000Z');
    });
    it('inputTimezoneのタイムゾーンを持つこと', () => {
      const d = ZonedDateTime.parse('2024-01-31 10:00', {
        inputFormat: 'yyyy-MM-dd HH:mm',
        inputTimezone: 'Asia/Tokyo'
      });
      expect(d?.timezone).toBe('Asia/Tokyo');
      expect(d?.toISO()).toBe('2024-01-31T10:00:00.000+09:00');
    });
    it('duration・startOf・endOfを適用すること', () => {
      const options = {
        inputTimezone: 'Asia/Tokyo',
        duration: { days: 1 }
      };
      expect(ZonedDateTime.parse('2024-01-31T10:00:00', {
        ...options,
        startOf: 'month'
      })?.toISO()).toBe('2024-02-01T00:00:00.000+09:00');
      expect(ZonedDateTime.parse('2024-01-31T10:00:00', {
        ...options,
        endOf: 'month'
      })?.toISO()).toBe('2024-02-29T23:59:59.999+09:00');
    });
    it('localeで月名を解釈すること', () => {
      expect(ZonedDateTime.parse('January 5, 2024', { inputFormat: 'LLLL d, yyyy' })?.toISO()).toBe('2024-01-05T00:00:00.000Z');
      expect(ZonedDateTime.parse('janvier 5, 2024', {
        inputFormat: 'LLLL d, yyyy',
        locale: 'fr'
      })?.toISO()).toBe('2024-01-05T00:00:00.000Z');
    });
    it('DateTimeを渡した場合はinputTimezoneを省略するとタイムゾーンを引き継ぐこと', () => {
      const d = parse('2024-01-31T10:00:00', 'Asia/Tokyo');
      expect(ZonedDateTime.parse(d)?.toISO()).toBe('2024-01-31T10:00:00.000+09:00');
      expect(ZonedDateTime.parse(d, { inputTimezone: 'UTC' })?.toISO()).toBe('2024-01-31T01:00:00.000Z');
      expect(ZonedDateTime.parse(d, { startOf: 'day' })?.toISO()).toBe('2024-01-31T00:00:00.000+09:00');
    });
    it('解釈できない値はnullを返すこと', () => {
      expect(ZonedDateTime.parse('abc')).toBeNull();
      expect(ZonedDateTime.parse('2024-02-30')).toBeNull();
      expect(ZonedDateTime.parse(NaN)).toBeNull();
      expect(ZonedDateTime.parse(new Date('abc'))).toBeNull();
      expect(ZonedDateTime.parse(null)).toBeNull();
      expect(ZonedDateTime.parse(undefined)).toBeNull();
      expect(ZonedDateTime.parse('')).toBeNull();
    });
    it('タイムゾーンの指定が不正な場合はRangeErrorをスローすること', () => {
      expect(() => ZonedDateTime.parse('2024-01-31', { inputTimezone: 'Foo/Bar' })).toThrow(RangeError);
    });
  });

  describe('要素の参照', () => {
    it('自身のタイムゾーンでの要素を返すこと', () => {
      const d = parse('2024-02-29T23:30:45.123Z').setZone('Asia/Tokyo');
      expect(d.year).toBe(2024);
      expect(d.month).toBe(3);
      expect(d.day).toBe(1);
      expect(d.hour).toBe(8);
      expect(d.minute).toBe(30);
      expect(d.second).toBe(45);
      expect(d.millisecond).toBe(123);
      expect(d.timezone).toBe('Asia/Tokyo');
    });
    it('weekdayは月曜を1、日曜を7で返すこと', () => {
      expect(parse('2024-01-29').weekday).toBe(1);
      expect(parse('2024-02-04').weekday).toBe(7);
    });
    it('isInDSTは自身のタイムゾーンで夏時間の期間中か返すこと', () => {
      expect(parse('2026-01-15T12:00:00Z').setZone('America/Toronto').isInDST).toBe(false);
      expect(parse('2026-07-15T12:00:00Z').setZone('America/Toronto').isInDST).toBe(true);
      expect(parse('2026-07-15T12:00:00Z').isInDST).toBe(false);
    });
    it('daysInMonthはその月の日数を返すこと', () => {
      expect(parse('2024-02-10').daysInMonth).toBe(29);
      expect(parse('2023-02-10').daysInMonth).toBe(28);
    });
  });

  describe('演算', () => {
    const d = parse('2024-01-31T10:00:00', 'Asia/Tokyo');

    it('plus・minusは結果を新しいインスタンスで返し、自身を変更しないこと', () => {
      expect(d.plus({ months: 1 }).toISO()).toBe('2024-02-29T10:00:00.000+09:00');
      expect(d.plus({ days: -1 }).toISO()).toBe('2024-01-30T10:00:00.000+09:00');
      expect(d.minus({ hours: 11 }).toISO()).toBe('2024-01-30T23:00:00.000+09:00');
      expect(d.toISO()).toBe('2024-01-31T10:00:00.000+09:00');
    });
    it('startOf・endOfは自身のタイムゾーンで計算すること', () => {
      expect(d.startOf('day').toISO()).toBe('2024-01-31T00:00:00.000+09:00');
      expect(d.endOf('month').toISO()).toBe('2024-01-31T23:59:59.999+09:00');
    });
    it('weekは月曜始まり・日曜終わりで計算すること', () => {
      expect(d.startOf('week').toISO()).toBe('2024-01-29T00:00:00.000+09:00');
      expect(d.endOf('week').toISO()).toBe('2024-02-04T23:59:59.999+09:00');
    });
    it('setは指定した要素を変更すること', () => {
      expect(d.set({ day: 15 }).toISO()).toBe('2024-01-15T10:00:00.000+09:00');
      expect(d.set({
        hour: 0,
        minute: 30
      }).toISO()).toBe('2024-01-31T00:30:00.000+09:00');
    });
    it('setで年・月だけを変更し、日がその月に無い場合は月末日にすること', () => {
      expect(d.set({ month: 2 }).toISO()).toBe('2024-02-29T10:00:00.000+09:00');
      expect(d.set({ month: 11 }).toISO()).toBe('2024-11-30T10:00:00.000+09:00');
      expect(parse('2024-02-29T10:00:00', 'Asia/Tokyo').set({ year: 2025 }).toISO()).toBe('2025-02-28T10:00:00.000+09:00');
      expect(parse('2024-01-28T10:00:00', 'Asia/Tokyo').set({ month: 2 }).toISO()).toBe('2024-02-28T10:00:00.000+09:00');
    });
    it('setで範囲外の値や整数でない値を指定した場合はRangeErrorをスローすること', () => {
      expect(() => d.set({ day: 32 })).toThrow(RangeError);
      expect(() => d.set({ day: 0 })).toThrow(RangeError);
      expect(() => d.set({
        month: 2,
        day: 30
      })).toThrow(RangeError);
      expect(() => parse('2024-11-01T10:00:00', 'Asia/Tokyo').set({ day: 31 })).toThrow(RangeError);
      expect(() => d.set({ month: 13 })).toThrow(RangeError);
      expect(() => d.set({ hour: 24 })).toThrow(RangeError);
      expect(() => d.set({ minute: 60 })).toThrow(RangeError);
      expect(() => d.set({ second: 60 })).toThrow(RangeError);
      expect(() => d.set({ millisecond: 1000 })).toThrow(RangeError);
      expect(() => d.set({ day: 1.5 })).toThrow(RangeError);
      expect(() => d.set({ hour: Number.NaN })).toThrow(RangeError);
    });
    it('setで年・月と日を同時に指定した場合は変更後の年月で日の範囲を判定すること', () => {
      expect(parse('2024-02-10T10:00:00', 'Asia/Tokyo').set({
        month: 3,
        day: 31
      }).toISO()).toBe('2024-03-31T10:00:00.000+09:00');
      expect(parse('2023-02-10T10:00:00', 'Asia/Tokyo').set({
        year: 2024,
        day: 29
      }).toISO()).toBe('2024-02-29T10:00:00.000+09:00');
    });
    it('setで夏時間の切り替わりにより存在しない時刻を指定した場合は後ろへずらすこと', () => {
      const ny = parse('2026-03-08T00:00:00', 'America/New_York');
      expect(ny.set({
        hour: 2,
        minute: 30
      }).toISO()).toBe('2026-03-08T03:30:00.000-04:00');
    });
    it('setZoneは同じ時刻を別のタイムゾーンで表すこと', () => {
      const utc = d.setZone('UTC');
      expect(utc.toISO()).toBe('2024-01-31T01:00:00.000Z');
      expect(utc.eq(d)).toBe(true);
    });
    it('setZoneのタイムゾーンの指定が不正な場合はRangeErrorをスローすること', () => {
      expect(() => d.setZone('Foo/Bar')).toThrow(RangeError);
    });
  });

  describe('diff', () => {
    it('単位の始まりに切り捨ててから差を取ること', () => {
      const d1 = parse('2024-02-01T01:00:00');
      const d2 = parse('2024-01-31T23:00:00');
      expect(d1.diff(d2, 'days')).toBe(1);
      expect(d1.diff(d2, 'hours')).toBe(2);
      expect(d2.diff(d1, 'days')).toBe(-1);
      expect(d1.diff(d2, 'weeks')).toBe(0);
      expect(d1.diff(d2, 'months')).toBe(1);
      expect(d1.diff(d2, 'quarters')).toBe(0);
      expect(d1.diff(d2, 'years')).toBe(0);
    });
    it('weeksは月曜始まり、quartersは四半期の始まりで切り捨てること', () => {
      // 2024-02-04は日曜、2024-02-05は月曜
      expect(parse('2024-02-05T00:00:00').diff(parse('2024-02-04T23:59:59'), 'weeks')).toBe(1);
      expect(parse('2024-04-01T00:00:00').diff(parse('2024-03-31T23:59:59'), 'quarters')).toBe(1);
    });
    it('自身のタイムゾーンで切り捨てること', () => {
      const d1 = parse('2024-02-01T01:00:00', 'Asia/Tokyo');
      const d2 = parse('2024-01-31T14:00:00Z');
      expect(d1.diff(d2, 'days')).toBe(1);
      expect(d1.setZone('UTC').diff(d2, 'days')).toBe(0);
    });
  });

  describe('比較', () => {
    const earlier = parse('2024-01-31T10:00:00', 'Asia/Tokyo');
    const same = parse('2024-01-31T01:00:00Z');
    const later = parse('2024-01-31T01:00:00.001Z');

    it('compareToは時刻を比較すること', () => {
      expect(earlier.compareTo(later)).toBe(-1);
      expect(earlier.compareTo(same)).toBe(0);
      expect(later.compareTo(earlier)).toBe(1);
    });
    it('< > <= >= はタイムゾーンによらず時刻で比較すること', () => {
      expect(earlier < later).toBe(true);
      expect(later > earlier).toBe(true);
      expect(earlier <= same).toBe(true);
      expect(earlier >= same).toBe(true);
      expect(earlier < same).toBe(false);
    });
    it('== と === は同じインスタンスかどうかで判定すること', () => {
      expect(earlier == same).toBe(false);
      expect(earlier === same).toBe(false);
    });
    it('eq・lt・lte・gt・gteはタイムゾーンによらず時刻で判定すること', () => {
      expect(earlier.eq(same)).toBe(true);
      expect(earlier.eq(later)).toBe(false);
      expect(earlier.lt(later)).toBe(true);
      expect(earlier.lt(same)).toBe(false);
      expect(earlier.lte(same)).toBe(true);
      expect(later.lte(earlier)).toBe(false);
      expect(later.gt(earlier)).toBe(true);
      expect(same.gt(earlier)).toBe(false);
      expect(same.gte(earlier)).toBe(true);
      expect(earlier.gte(later)).toBe(false);
    });
  });

  describe('出力', () => {
    const d = parse('2024-01-31T10:00:00.123', 'Asia/Tokyo');

    it('formatは自身のタイムゾーンで書式を適用すること', () => {
      expect(d.format('yyyy/MM/dd HH:mm:ss ZZ')).toBe('2024/01/31 10:00:00 +09:00');
    });
    it('formatの月名・曜日名は既定でen-USにすること', () => {
      expect(d.format('MMM ccc')).toBe('Jan Wed');
    });
    it('formatのlocaleで月名・曜日名のロケールを指定できること', () => {
      expect(d.format('MMMM', { locale: 'fr' })).toBe('janvier');
    });
    it('toISO・toString・toDate・toMillisを返すこと', () => {
      expect(d.toISO()).toBe('2024-01-31T10:00:00.123+09:00');
      expect(d.toString()).toBe('2024-01-31T10:00:00.123+09:00');
      expect(d.toDate()).toEqual(new Date('2024-01-31T01:00:00.123Z'));
      expect(d.toMillis()).toBe(1706662800123);
    });
    it('valueOfはepochミリ秒を返し、文字列の連結ではISO形式になること', () => {
      expect(d.valueOf()).toBe(1706662800123);
      expect(Number(d)).toBe(1706662800123);
      expect('at ' + d).toBe('at 2024-01-31T10:00:00.123+09:00');
      expect(`at ${d}`).toBe('at 2024-01-31T10:00:00.123+09:00');
    });
  });
});
