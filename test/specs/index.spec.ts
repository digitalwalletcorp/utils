import { describe, it, expect } from 'vitest';
import * as Index from '@/index';

const { CryptoUtil, HtmlUtil, NumberUtil, StringUtil } = Index;

describe('@/index.ts', () => {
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
    expect(Object.keys(HtmlUtil).sort()).toEqual(['diffForWeb', 'formatStringForWeb', 'highlightWord']);
  });
});
