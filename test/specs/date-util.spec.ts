import { describe, it, expect } from 'vitest';
import * as DateUtil from '@/date-util';
import { ZonedDateTime } from '@/zoned-date-time';

const iso = (date: Date | null): string | null => date?.toISOString() ?? null;

describe('@/date-util.ts', () => {

  describe('parseDate', () => {
    it('ISO形式の文字列を解釈すること', () => {
      expect(iso(DateUtil.parseDate('2020-01-01T05:30:35.123Z'))).toBe('2020-01-01T05:30:35.123Z');
      expect(iso(DateUtil.parseDate('2020-01-01T05:30:35+09:00'))).toBe('2019-12-31T20:30:35.000Z');
      expect(iso(DateUtil.parseDate('20200101'))).toBe('2020-01-01T00:00:00.000Z');
    });
    it('ゾーン情報を含まない入力は既定でUTCとみなすこと', () => {
      expect(iso(DateUtil.parseDate('2020-01-01 18:35:22', { inputFormat: 'yyyy-MM-dd HH:mm:ss' }))).toBe('2020-01-01T18:35:22.000Z');
    });
    it('inputTimezoneで入力のタイムゾーンを指定できること', () => {
      expect(iso(DateUtil.parseDate('20200101', { inputTimezone: 'Asia/Tokyo' }))).toBe('2019-12-31T15:00:00.000Z');
      expect(iso(DateUtil.parseDate('2020-01-01 05:30:35', { inputFormat: 'yyyy-MM-dd HH:mm:ss', inputTimezone: 'America/Toronto' }))).toBe('2020-01-01T10:30:35.000Z');
      expect(iso(DateUtil.parseDate('2020-01-01', { inputFormat: 'yyyy-MM-dd', inputTimezone: 'Asia/Singapore' }))).toBe('2019-12-31T16:00:00.000Z');
    });
    it('入力にオフセットが含まれる場合はそれを優先すること', () => {
      expect(iso(DateUtil.parseDate('2020-01-01T05:30:35.123+00:00', { inputFormat: `yyyy-MM-dd'T'HH:mm:ss.SSSZZ`, inputTimezone: 'Asia/Tokyo' }))).toBe('2020-01-01T05:30:35.123Z');
    });
    it('inputFormatを配列で渡した場合は順に試すこと', () => {
      const inputFormat = ['yyyy-MM-dd HH:mm:ss.SSS', 'yyyy-MM-dd HH:mm:ss.u'];
      expect(iso(DateUtil.parseDate('2020-01-01 05:30:35.123456789', { inputFormat: inputFormat }))).toBe('2020-01-01T05:30:35.123Z');
      expect(iso(DateUtil.parseDate('2020-01-01 05:30:35.1', { inputFormat: inputFormat }))).toBe('2020-01-01T05:30:35.100Z');
    });
    it('inputFormatに一致しない場合はISO形式として解釈すること', () => {
      expect(iso(DateUtil.parseDate('2020-01-01T05:30:35Z', { inputFormat: 'yyyyMMdd' }))).toBe('2020-01-01T05:30:35.000Z');
    });
    it('Dateとepochミリ秒を受け付けること', () => {
      const date = new Date('2020-01-01T05:30:35.123Z');
      expect(DateUtil.parseDate(date)).toEqual(date);
      expect(DateUtil.parseDate(date)).not.toBe(date);
      expect(iso(DateUtil.parseDate(date.getTime()))).toBe('2020-01-01T05:30:35.123Z');
    });
    it('durationを加算・減算すること', () => {
      expect(iso(DateUtil.parseDate('2025-01-01T12:30:30Z', { duration: { months: 1 } }))).toBe('2025-02-01T12:30:30.000Z');
      expect(iso(DateUtil.parseDate('2025-01-01T12:30:30Z', { duration: { days: -1 } }))).toBe('2024-12-31T12:30:30.000Z');
    });
    it('startOf / endOf をinputTimezoneのゾーンで計算すること', () => {
      expect(iso(DateUtil.parseDate('2025-01-11T12:30:30Z', { startOf: 'month' }))).toBe('2025-01-01T00:00:00.000Z');
      expect(iso(DateUtil.parseDate('2025-01-11T12:30:30Z', { endOf: 'day' }))).toBe('2025-01-11T23:59:59.999Z');
      expect(iso(DateUtil.parseDate('2025-01-11T12:30:30Z', { startOf: 'day', inputTimezone: 'Asia/Tokyo' }))).toBe('2025-01-10T15:00:00.000Z');
    });
    it('durationをstartOf / endOfより先に適用すること', () => {
      expect(iso(DateUtil.parseDate('2025-01-31T12:00:00Z', { duration: { months: 1 }, endOf: 'month' }))).toBe('2025-02-28T23:59:59.999Z');
    });
    it('解釈できない値・空の値はnullを返すこと', () => {
      expect(DateUtil.parseDate('abcdefg')).toBeNull();
      expect(DateUtil.parseDate('abcdefg', { inputFormat: 'yyyyMMdd' })).toBeNull();
      expect(DateUtil.parseDate('')).toBeNull();
      expect(DateUtil.parseDate(null)).toBeNull();
      expect(DateUtil.parseDate(undefined)).toBeNull();
      expect(DateUtil.parseDate(new Date('invalid'))).toBeNull();
      expect(DateUtil.parseDate(NaN)).toBeNull();
    });
    it('タイムゾーンの指定が不正な場合はRangeErrorをスローすること', () => {
      expect(() => DateUtil.parseDate('2020-01-01', { inputTimezone: 'Nowhere/Nowhere' })).toThrowError(RangeError);
    });
    it('DateTimeはinputTimezoneを省略するとそのタイムゾーンで計算すること', () => {
      const d = ZonedDateTime.parse('2020-01-01T05:30:35', { inputTimezone: 'Asia/Tokyo' });
      expect(iso(DateUtil.parseDate(d))).toBe('2019-12-31T20:30:35.000Z');
      expect(iso(DateUtil.parseDate(d, { startOf: 'day' }))).toBe('2019-12-31T15:00:00.000Z');
      expect(iso(DateUtil.parseDate(d, {
        inputTimezone: 'UTC',
        startOf: 'day'
      }))).toBe('2019-12-31T00:00:00.000Z');
    });
  });

  describe('formatDate', () => {
    it('outputFormat省略時はoutputTimezoneでのISO形式にすること(UTCのオフセットはZ)', () => {
      expect(DateUtil.formatDate('2023-01-14T00:00:00Z')).toBe('2023-01-14T00:00:00.000Z');
      expect(DateUtil.formatDate('2023-01-14T00:00:00Z', { outputTimezone: 'Asia/Tokyo' })).toBe('2023-01-14T09:00:00.000+09:00');
    });
    it('inputTimezoneとoutputTimezoneを組み合わせられること', () => {
      const options = { inputFormat: 'yyyyMMdd', outputFormat: 'yyyy-MM-dd HH:mm:ssZZ' };
      expect(DateUtil.formatDate('20230114', { ...options, inputTimezone: 'Asia/Tokyo', outputTimezone: 'Asia/Tokyo' })).toBe('2023-01-14 00:00:00+09:00');
      expect(DateUtil.formatDate('20230114', { ...options, outputTimezone: 'Asia/Tokyo' })).toBe('2023-01-14 09:00:00+09:00');
      expect(DateUtil.formatDate('20230114', { ...options, outputTimezone: 'America/Toronto' })).toBe('2023-01-13 19:00:00-05:00');
      expect(DateUtil.formatDate('20230114', { ...options, inputTimezone: 'Asia/Tokyo' })).toBe('2023-01-13 15:00:00+00:00');
    });
    it('ローカル入力をUTCのISO文字列にできること', () => {
      expect(DateUtil.formatDate('2023-01-14 22:54:00', { inputFormat: 'yyyy-MM-dd HH:mm:ss', inputTimezone: 'Asia/Tokyo' })).toBe('2023-01-14T13:54:00.000Z');
    });
    it('Dateとepochミリ秒を書式化できること', () => {
      const date = new Date('2023-01-14T13:54:00.000Z');
      expect(DateUtil.formatDate(date, { outputFormat: 'yyyy/MM/dd HH:mm', outputTimezone: 'Asia/Tokyo' })).toBe('2023/01/14 22:54');
      expect(DateUtil.formatDate(date.getTime(), { outputFormat: 'yyyyMMdd' })).toBe('20230114');
    });
    it('値を省略してoptionsだけを渡した場合は現在時刻を整形すること', () => {
      const before = Date.now();
      const actual = DateUtil.formatDate({});
      expect(actual).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      expect(before <= Date.parse(actual) && Date.parse(actual) <= Date.now()).toBe(true);
      expect(DateUtil.formatDate({ outputTimezone: 'Asia/Tokyo' })).toMatch(/\+09:00$/);
      expect(DateUtil.formatDate({ outputFormat: 'yyyy-MM-dd HH:mm:ssZZ', outputTimezone: 'Asia/Tokyo' })).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\+09:00$/);
    });
    it('null / undefined / 空文字は空文字を返すこと', () => {
      expect(DateUtil.formatDate(null)).toBe('');
      expect(DateUtil.formatDate(undefined)).toBe('');
      expect(DateUtil.formatDate('')).toBe('');
      expect(DateUtil.formatDate(null, { outputTimezone: 'Asia/Tokyo' })).toBe('');
      expect(DateUtil.formatDate(undefined, { outputTimezone: 'Asia/Tokyo' })).toBe('');
    });
    it('解釈できない値はinvalidText(既定 Invalid Date)を返すこと', () => {
      expect(DateUtil.formatDate('abc')).toBe('Invalid Date');
      expect(DateUtil.formatDate('abc', { invalidText: '' })).toBe('');
      expect(DateUtil.formatDate('abc', { invalidText: '-' })).toBe('-');
    });
    it('月名・曜日名は既定でen-USにし、localeで指定できること', () => {
      expect(DateUtil.formatDate('2023-01-14', { outputFormat: 'MMM ccc' })).toBe('Jan Sat');
      expect(DateUtil.formatDate('2023-01-14', {
        outputFormat: 'MMMM',
        locale: 'fr'
      })).toBe('janvier');
      expect(DateUtil.formatDate('janvier 14, 2023', {
        inputFormat: 'LLLL d, yyyy',
        outputFormat: 'yyyy-MM-dd',
        locale: 'fr'
      })).toBe('2023-01-14');
    });
    it('DateTimeを書式化できること', () => {
      const d = ZonedDateTime.parse('2023-01-14T22:54:00', { inputTimezone: 'Asia/Tokyo' });
      expect(DateUtil.formatDate(d)).toBe('2023-01-14T13:54:00.000Z');
      expect(DateUtil.formatDate(d, {
        outputFormat: 'yyyy/MM/dd HH:mm',
        outputTimezone: 'Asia/Tokyo'
      })).toBe('2023/01/14 22:54');
    });
    it('出力のタイムゾーンが不正な場合はRangeErrorをスローすること', () => {
      expect(() => DateUtil.formatDate('2023-01-14', { outputTimezone: 'Nowhere/Nowhere' })).toThrowError(RangeError);
    });
  });

  describe('isValid', () => {
    it('解釈できる値はtrue、できない値はfalseを返すこと', () => {
      expect(DateUtil.isValid('20230114', { inputFormat: 'yyyyMMdd' })).toBe(true);
      expect(DateUtil.isValid('2023-01-14T00:00:00Z')).toBe(true);
      expect(DateUtil.isValid(new Date())).toBe(true);
      expect(DateUtil.isValid('20231301', { inputFormat: 'yyyyMMdd' })).toBe(false);
      expect(DateUtil.isValid('abc')).toBe(false);
      expect(DateUtil.isValid('')).toBe(false);
      expect(DateUtil.isValid(null)).toBe(false);
    });
  });

  describe('比較関数', () => {
    const earlier = '2025-05-01T00:00:00Z';
    const later = '2025-05-02T00:00:00Z';
    it('isSame', () => {
      expect(DateUtil.isSame(earlier, '2025-05-01T09:00:00+09:00')).toBe(true);
      expect(DateUtil.isSame(earlier, later)).toBe(false);
    });
    it('isBefore / isSameOrBefore', () => {
      expect(DateUtil.isBefore(earlier, later)).toBe(true);
      expect(DateUtil.isBefore(earlier, earlier)).toBe(false);
      expect(DateUtil.isSameOrBefore(earlier, earlier)).toBe(true);
      expect(DateUtil.isSameOrBefore(later, earlier)).toBe(false);
    });
    it('isAfter / isSameOrAfter', () => {
      expect(DateUtil.isAfter(later, earlier)).toBe(true);
      expect(DateUtil.isAfter(earlier, earlier)).toBe(false);
      expect(DateUtil.isSameOrAfter(earlier, earlier)).toBe(true);
      expect(DateUtil.isSameOrAfter(earlier, later)).toBe(false);
    });
    it('optionsを両方の値に適用すること', () => {
      expect(DateUtil.isBefore('20250501', '20250502', { inputFormat: 'yyyyMMdd', inputTimezone: 'Asia/Tokyo' })).toBe(true);
    });
    it('DateTimeと他の値を比較できること', () => {
      const d = ZonedDateTime.parse('2025-05-01T09:00:00', { inputTimezone: 'Asia/Tokyo' });
      expect(DateUtil.isSame(d, earlier)).toBe(true);
      expect(DateUtil.isBefore(d, later)).toBe(true);
    });
    it('どちらかが解釈できない場合はfalseを返すこと', () => {
      expect(DateUtil.isSame('abc', earlier)).toBe(false);
      expect(DateUtil.isBefore(earlier, null)).toBe(false);
      expect(DateUtil.isSameOrAfter(undefined, undefined)).toBe(false);
    });
  });

  describe('isPastDate / isPastDateTime', () => {
    it('過去・未来の日付を判定すること', () => {
      expect(DateUtil.isPastDate('20000101')).toBe(true);
      expect(DateUtil.isPastDate('2000-01-01 12:25:38', { inputFormat: 'yyyy-MM-dd HH:mm:ss' })).toBe(true);
      expect(DateUtil.isPastDate('21000101')).toBe(false);
      expect(DateUtil.isPastDateTime('2000-01-01T00:00:00Z')).toBe(true);
      expect(DateUtil.isPastDateTime('2100-01-01T00:00:00Z')).toBe(false);
    });
    it('当日はisPastDateでfalse、少し前の時刻はisPastDateTimeでtrueになること', () => {
      const today = DateUtil.formatDate({ outputTimezone: 'Asia/Tokyo', outputFormat: 'yyyyMMdd' });
      expect(DateUtil.isPastDate(today, { inputTimezone: 'Asia/Tokyo' })).toBe(false);
      expect(DateUtil.isPastDateTime(Date.now() - 1000)).toBe(true);
      expect(DateUtil.isPastDateTime(Date.now() + 60000)).toBe(false);
    });
    it('解釈できない値・空の値はfalseを返すこと', () => {
      expect(DateUtil.isPastDate('')).toBe(false);
      expect(DateUtil.isPastDate(null)).toBe(false);
      expect(DateUtil.isPastDate('abcdefg', { inputFormat: 'yyyyMMdd' })).toBe(false);
      expect(DateUtil.isPastDateTime(undefined)).toBe(false);
    });
  });

  describe('diff', () => {
    it('date1 − date2 をunitの単位で返すこと', () => {
      expect(DateUtil.diff('2025-05-01', '2025-05-02', 'days')).toBe(-1);
      expect(DateUtil.diff('2025-05-01', '2025-04-30', 'days')).toBe(1);
      expect(DateUtil.diff('2025-05-01', '2025-05-01', 'days')).toBe(0);
      expect(DateUtil.diff('2025-05-01', '2025-06-02', 'months')).toBe(-1);
      expect(DateUtil.diff('2025-05-01', '2025-05-30', 'months')).toBe(0);
      expect(DateUtil.diff('2025-05-01T12:34:30', '2025-05-01T12:34:35', 'seconds')).toBe(-5);
      expect(DateUtil.diff('2027-01-01', '2025-01-01', 'years')).toBe(2);
    });
    it('unitの始まりに切り捨ててから差を取ること', () => {
      expect(DateUtil.diff('2025-05-01T23:00:00Z', '2025-05-02T01:00:00Z', 'days')).toBe(-1);
      expect(DateUtil.diff('2025-05-01T23:00:00Z', '2025-05-02T01:00:00Z', 'hours')).toBe(-2);
    });
    it('weeksは月曜始まりの週で数えること', () => {
      // 2026-01-04は日曜、2026-01-05は月曜
      expect(DateUtil.diff('2026-01-11', '2026-01-05', 'weeks')).toBe(0);
      expect(DateUtil.diff('2026-01-12', '2026-01-11', 'weeks')).toBe(1);
      expect(DateUtil.diff('2026-01-04', '2026-01-17', 'weeks')).toBe(-2);
    });
    it('quartersは四半期の始まりで数えること', () => {
      expect(DateUtil.diff('2026-03-31', '2026-01-01', 'quarters')).toBe(0);
      expect(DateUtil.diff('2026-07-01', '2026-03-31', 'quarters')).toBe(2);
    });
    it('切り捨てはinputTimezoneのゾーンで行うこと', () => {
      // UTCでは同じ日、東京では日付をまたぐ
      expect(DateUtil.diff('2025-05-01T14:00:00Z', '2025-05-01T16:00:00Z', 'days')).toBe(0);
      expect(DateUtil.diff('2025-05-01T14:00:00Z', '2025-05-01T16:00:00Z', 'days', { inputTimezone: 'Asia/Tokyo' })).toBe(-1);
    });
    it('どちらかが解釈できない場合はNaNを返すこと', () => {
      expect(DateUtil.diff('abc', '2025-05-01', 'days')).toBeNaN();
      expect(DateUtil.diff('2025-05-01', null, 'days')).toBeNaN();
    });
  });

  describe('currentTimestamp', () => {
    it('timezoneでのISO形式の文字列を返すこと', () => {
      expect(DateUtil.currentTimestamp()).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}\+00:00$/);
      expect(DateUtil.currentTimestamp('Asia/Tokyo')).toMatch(/\+09:00$/);
    });
    it('タイムゾーンの指定が不正な場合はRangeErrorをスローすること', () => {
      expect(() => DateUtil.currentTimestamp('Nowhere/Nowhere')).toThrowError(RangeError);
    });
  });

  describe('convertExcelDateSerialToUnixTimeSerial', () => {
    it('シリアル値をepochミリ秒に変換すること', () => {
      expect(DateUtil.convertExcelDateSerialToUnixTimeSerial(45200)).toBe(1696118400000);
      expect(DateUtil.convertExcelDateSerialToUnixTimeSerial(45200, { offset: 9 })).toBe(1696086000000);
      expect(DateUtil.convertExcelDateSerialToUnixTimeSerial(45200, { offset: -4 })).toBe(1696132800000);
    });
    it('時刻を含むシリアル値を変換すること', () => {
      expect(DateUtil.convertExcelDateSerialToUnixTimeSerial(45200.5406828704)).toBeCloseTo(1696165115000, 0);
      expect(DateUtil.convertExcelDateSerialToUnixTimeSerial(45200.5406828704, { offset: 9 })).toBeCloseTo(1696132715000, 0);
    });
  });

  describe('isInDST', () => {
    it('夏時間の期間中はtrueを返すこと', () => {
      expect(DateUtil.isInDST('America/Toronto', '2026-01-15T12:00:00Z')).toBe(false);
      expect(DateUtil.isInDST('America/Toronto', '2026-07-15T12:00:00Z')).toBe(true);
      expect(DateUtil.isInDST('Australia/Sydney', new Date('2026-01-15T12:00:00Z'))).toBe(true);
      expect(DateUtil.isInDST('Australia/Sydney', Date.UTC(2026, 6, 15))).toBe(false);
    });
    it('夏時間の切り替わりはタイムゾーンのローカル時刻で判定すること', () => {
      expect(DateUtil.isInDST('America/Toronto', '2026-03-08T06:59:59Z')).toBe(false);
      expect(DateUtil.isInDST('America/Toronto', '2026-03-08T07:00:00Z')).toBe(true);
    });
    it('夏時間のないタイムゾーンはfalseを返すこと', () => {
      expect(DateUtil.isInDST('Asia/Tokyo', '2026-07-15T12:00:00Z')).toBe(false);
      expect(DateUtil.isInDST('Asia/Tokyo')).toBe(false);
      expect(DateUtil.isInDST('UTC')).toBe(false);
    });
    it('解釈できない日時はfalseを返すこと', () => {
      expect(DateUtil.isInDST('America/Toronto', 'abc')).toBe(false);
      expect(DateUtil.isInDST('America/Toronto', null)).toBe(false);
      expect(DateUtil.isInDST('America/Toronto', '')).toBe(false);
    });
    it('不正なタイムゾーンはRangeErrorをスローすること', () => {
      expect(() => DateUtil.isInDST('Invalid/Zone', '2026-07-15T12:00:00Z')).toThrow(RangeError);
      expect(() => DateUtil.isInDST('Invalid/Zone')).toThrow(RangeError);
    });
  });

  describe('getTimezoneAbbr / applyTimezoneAbbr', () => {
    const winter = new Date('2026-01-15T12:00:00Z');
    const summer = new Date('2026-07-15T12:00:00Z');
    it('既定の表から略称を返すこと', () => {
      expect(DateUtil.getTimezoneAbbr('Asia/Tokyo')).toBe('JST');
      expect(DateUtil.getTimezoneAbbr('Asia/Singapore')).toBe('SGT');
      expect(DateUtil.getTimezoneAbbr('UTC')).toBe('UTC');
    });
    it('夏時間の期間中は夏時間の略称を返すこと', () => {
      expect(DateUtil.getTimezoneAbbr('America/Toronto', { at: winter })).toBe('EST');
      expect(DateUtil.getTimezoneAbbr('America/Toronto', { at: summer })).toBe('EDT');
      expect(DateUtil.getTimezoneAbbr('Europe/London', { at: winter })).toBe('GMT');
      expect(DateUtil.getTimezoneAbbr('Europe/London', { at: summer })).toBe('BST');
      expect(DateUtil.getTimezoneAbbr('Australia/Sydney', { at: winter })).toBe('AEDT');
      expect(DateUtil.getTimezoneAbbr('Australia/Sydney', { at: summer })).toBe('AEST');
    });
    it('表にないタイムゾーンはnullを返すこと', () => {
      expect(DateUtil.getTimezoneAbbr('Africa/Nairobi')).toBeNull();
    });
    it('abbreviationsで追加・上書きできること', () => {
      const abbreviations = { 'Africa/Nairobi': { standard: 'EAT' }, 'Asia/Tokyo': { standard: '日本時間' } };
      expect(DateUtil.getTimezoneAbbr('Africa/Nairobi', { abbreviations: abbreviations })).toBe('EAT');
      expect(DateUtil.getTimezoneAbbr('Asia/Tokyo', { abbreviations: abbreviations })).toBe('日本時間');
      expect(DateUtil.getTimezoneAbbr('Asia/Singapore', { abbreviations: abbreviations })).toBe('SGT');
    });
    it('applyTimezoneAbbrはGMTオフセット表記を略称に置き換えること', () => {
      const text = DateUtil.formatDate('2026-01-15T00:00:00Z', { outputTimezone: 'Asia/Tokyo', outputFormat: 'yyyy-MM-dd HH:mm ZZZZ' });
      expect(text).toBe('2026-01-15 09:00 GMT+9');
      expect(DateUtil.applyTimezoneAbbr(text, 'Asia/Tokyo')).toBe('2026-01-15 09:00 JST');
      expect(DateUtil.applyTimezoneAbbr('2026-01-15 09:00 GMT+5:30', 'Asia/Kolkata')).toBe('2026-01-15 09:00 IST');
    });
    it('略称が解決できない場合は文字列をそのまま返すこと', () => {
      expect(DateUtil.applyTimezoneAbbr('2026-01-15 09:00 GMT+3', 'Africa/Nairobi')).toBe('2026-01-15 09:00 GMT+3');
    });
  });
});
