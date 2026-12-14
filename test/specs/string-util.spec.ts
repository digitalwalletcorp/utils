import { describe, it, expect } from 'vitest';
import * as StringUtil from '@/string-util';

describe('@/string-util.ts', () => {

  describe('trim', () => {
    it('前後の空白を取り除くこと', () => {
      expect(StringUtil.trim('  abc \t\n')).toBe('abc');
    });
    it('null, undefined, 空文字はそのまま返すこと', () => {
      expect(StringUtil.trim(null as any)).toBeNull();
      expect(StringUtil.trim(undefined as any)).toBeUndefined();
      expect(StringUtil.trim('')).toBe('');
    });
  });

  describe('capitalize', () => {
    it('先頭を大文字にすること', () => {
      expect(StringUtil.capitalize('hello world')).toBe('Hello world');
    });
    it('先頭が英数字以外の場合は変換しないこと', () => {
      expect(StringUtil.capitalize('élan')).toBe('élan');
    });
    it('null, 空文字はそのまま返すこと', () => {
      expect(StringUtil.capitalize(null as any)).toBeNull();
      expect(StringUtil.capitalize('')).toBe('');
    });
  });

  describe('messageFormat', () => {
    it('{n}を配列の添字に該当するパラメータで置換すること', () => {
      expect(StringUtil.messageFormat('{0} has {1} items. {0}!', ['Taro', 3])).toBe('Taro has 3 items. Taro!');
    });
    it('boolean, symbolを文字列にして置換すること', () => {
      expect(StringUtil.messageFormat('{0} {1}', [true, Symbol('sym')])).toBe('true sym');
    });
    it('パラメータが無い場合はそのまま返すこと', () => {
      expect(StringUtil.messageFormat('{0}')).toBe('{0}');
      expect(StringUtil.messageFormat('{0}', [])).toBe('{0}');
      expect(StringUtil.messageFormat('', ['a'])).toBe('');
    });
    it('該当するパラメータが無い{n}は置換しないこと', () => {
      expect(StringUtil.messageFormat('{0} {1}', ['a'])).toBe('a {1}');
    });
  });

  describe('buildUrl', () => {
    it('baseとsegmentsを連結すること', () => {
      expect(StringUtil.buildUrl({
        base: 'https://example.com/',
        segments: ['/api/', 'users', 123]
      })).toBe('https://example.com/api/users/123');
    });
    it('baseが無く先頭要素がスラッシュで始まる場合は絶対パスになること', () => {
      expect(StringUtil.buildUrl({ segments: ['//api/', '/users/'] })).toBe('/api/users');
    });
    it('baseが無く先頭要素がスラッシュで始まらない場合は相対パスになること', () => {
      expect(StringUtil.buildUrl({ segments: ['api', 'users'] })).toBe('api/users');
    });
    it('文字列のクエリはエンコードせず、?を補完すること', () => {
      expect(StringUtil.buildUrl({
        base: 'https://example.com',
        query: 'a=1&b=x y'
      })).toBe('https://example.com?a=1&b=x y');
      expect(StringUtil.buildUrl({
        base: 'https://example.com',
        query: '?a=1'
      })).toBe('https://example.com?a=1');
    });
    it('オブジェクトのクエリはエンコードし、配列は同じキーで複数指定すること', () => {
      expect(StringUtil.buildUrl({
        segments: ['/search'],
        query: {
          q: 'a b',
          tag: ['x', 'y'],
          flag: false,
          skip: undefined
        }
      })).toBe('/search?q=a+b&tag=x&tag=y&flag=false');
    });
    it('有効なクエリが無い場合は?を付けないこと', () => {
      expect(StringUtil.buildUrl({
        segments: ['/search'],
        query: { skip: undefined }
      })).toBe('/search');
    });
    it('何も指定しない場合は空文字を返すこと', () => {
      expect(StringUtil.buildUrl({})).toBe('');
    });
  });
});
