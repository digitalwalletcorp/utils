import { describe, it, expect } from 'vitest';
import * as Index from '@/index';

const { CryptoUtil, ZonedDateTime, DateUtil, Decimal, FileUtil, FlowUtil, HtmlUtil, JsonUtil, NumberUtil, ObjectUtil, StringUtil } = Index;

describe('@/index.ts', () => {
  it('Decimalとして公開されていること', () => {
    expect(new Decimal(0.1).add(0.2).toString()).toBe('0.3');
    expect(Decimal.ROUNDING_MODE).toBe(NumberUtil.ROUNDING_MODE);
  });
  it('DateTimeとして公開されていること', () => {
    expect(ZonedDateTime.parse('2026-01-02T03:04:05Z')?.plus({ days: 1 }).format('yyyy-MM-dd')).toBe('2026-01-03');
  });
  it('NumberUtilとして公開されていること', () => {
    expect(NumberUtil.formatComma(1234)).toBe('1,234');
    expect(NumberUtil.ROUNDING_MODE).toEqual({
      roundDown: 0,
      roundHalfUp: 1,
      roundHalfEven: 2,
      roundUp: 3
    });
  });
  it('内部の関数・定数を公開していないこと', () => {
    expect(Object.keys(NumberUtil)).not.toContain('calcAsBig');
    expect(Object.keys(NumberUtil)).not.toContain('MIN_LONG');
    expect(Object.keys(NumberUtil)).not.toContain('MAX_LONG');
  });
  it('StringUtil, HtmlUtil, CryptoUtilとして公開されていること', () => {
    expect(StringUtil.capitalize('abc')).toBe('Abc');
    expect(HtmlUtil.formatStringForWeb('<a>')).toBe('&lt;a&gt;');
    expect(CryptoUtil.toSha256('')).toBe('E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855');
  });
  it('HtmlUtilの内部の関数を公開していないこと', () => {
    expect(Object.keys(HtmlUtil).sort()).toEqual(['formatJsonStringForWeb', 'formatStringForWeb']);
  });
  it('JsonUtilとして公開され、内部の定数を公開していないこと', () => {
    expect(JsonUtil.parse('{"a":1}')).toEqual({ a: 1 });
    expect(Object.keys(JsonUtil).sort()).toEqual(['formatJsonString', 'isJsonString', 'parse', 'stringify']);
  });
  it('DateUtilとして公開され、内部の関数を公開していないこと', () => {
    expect(DateUtil.formatDate('2026-01-02T03:04:05Z', { outputFormat: 'yyyy-MM-dd' })).toBe('2026-01-02');
    expect(Object.keys(DateUtil).sort()).toEqual([
      'applyTimezoneAbbr', 'convertExcelDateSerialToUnixTimeSerial', 'currentTimestamp', 'diff',
      'formatDate', 'getTimezoneAbbr', 'isAfter', 'isBefore', 'isInDST', 'isPastDate', 'isPastDateTime', 'isSame', 'isSameOrAfter', 'isSameOrBefore', 'isValid', 'parseDate'
    ]);
  });
  it('FileUtilとして公開され、内部の関数を公開していないこと', () => {
    expect(FileUtil.createDataURL('abc', 'image/png')).toBe('data:image/png;base64,abc');
    expect(Object.keys(FileUtil).sort()).toEqual([
      'analyzeFileType', 'arrayBufferToBase64', 'arrayBufferToDataURL', 'base64ToArrayBuffer', 'base64ToBlob', 'base64ToDataURL', 'calcSize', 'convertUTF16withBOM',
      'createDataURL', 'dataURLToArrayBuffer', 'dataURLToBase64', 'parseDataURL', 'readAsArrayBuffer', 'readAsDataURL', 'sanitizeFileName'
    ]);
  });
  it('FlowUtilとして公開されていること', async () => {
    await FlowUtil.waitUntil(() => true, { timeout: 0 });
    expect(Object.keys(FlowUtil).sort()).toEqual(['wait', 'waitUntil']);
  });
  it('ObjectUtilとして公開され、内部の関数を公開していないこと', () => {
    expect(ObjectUtil.getValue({ a: { b: 1 } }, 'a.b')).toBe(1);
    expect(Object.keys(ObjectUtil).sort()).toEqual([
      'appendObjectHierarchy', 'cloneMerge', 'cloneObject', 'cloneTransfer', 'compare', 'compareAs', 'create', 'distinct', 'ensureArray', 'findLeafReferences', 'getValue', 'hashCode', 'merge', 'setValue', 'toString', 'transfer'
    ]);
  });
});
