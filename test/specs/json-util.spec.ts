import { describe, it, expect } from 'vitest';
import * as JsonUtil from '@/json-util';

describe('@/json-util.ts', () => {

  describe('parse', () => {
    it('表記が16文字以上の整数は文字列で返すこと', () => {
      const result = JsonUtil.parse('{"data":{"JobID":9088689607219075,"Max":9223372036854775807,"Min":-9223372036854775808}}');
      expect(result).toEqual({
        data: {
          JobID: '9088689607219075',
          Max: '9223372036854775807',
          Min: '-9223372036854775808'
        }
      });
    });
    it('表記が15文字以下の整数は数値で返すこと', () => {
      const result = JsonUtil.parse('{"a":999999999999999,"b":-99999999999999,"c":0}');
      expect(result).toEqual({ a: 999999999999999, b: -99999999999999, c: 0 });
    });
    it('マイナス記号を含めた文字数で判定すること', () => {
      const result = JsonUtil.parse('{"a":-999999999999999,"b":1000000000000000}');
      expect(result).toEqual({ a: '-999999999999999', b: '1000000000000000' });
    });
    it('安全な整数の範囲に収まる16桁の整数も文字列で返すこと', () => {
      const result = JsonUtil.parse('{"a":9007199254740991}');
      expect(result).toEqual({ a: '9007199254740991' });
    });
    it('配列や深い階層にある整数も変換すること', () => {
      const result = JsonUtil.parse('[1,12345678901234567890,{"a":[99999999999999999999]}]');
      expect(result).toEqual([1, '12345678901234567890', { a: ['99999999999999999999'] }]);
    });
    it('ルートが整数の場合も変換すること', () => {
      expect(JsonUtil.parse('12345678901234567890')).toBe('12345678901234567890');
      expect(JsonUtil.parse('123')).toBe(123);
    });
    it('小数と指数表記は数値で返すこと', () => {
      const result = JsonUtil.parse('{"a":0.12345678,"b":1.50,"c":1e2,"d":1e20}');
      expect(result).toEqual({ a: 0.12345678, b: 1.5, c: 100, d: 1e20 });
    });
    it('文字列・null・真偽値はそのまま返すこと', () => {
      const result = JsonUtil.parse('{"s":"12345678901234567890","n":null,"b":true}');
      expect(result).toEqual({ s: '12345678901234567890', n: null, b: true });
    });
    it('JSONとして不正な文字列はSyntaxErrorをスローすること', () => {
      expect(() => JsonUtil.parse('{a:1}')).toThrowError(SyntaxError);
    });
  });

  describe('stringify', () => {
    it('オブジェクトをJSON文字列に変換すること', () => {
      expect(JsonUtil.stringify({ a: 1, b: 'test' })).toBe('{"a":1,"b":"test"}');
    });
    it('bigintを文字列として出力すること', () => {
      const result = JsonUtil.stringify({ data: { JobID: 9088689607219075n } });
      expect(result).toBe('{"data":{"JobID":"9088689607219075"}}');
    });
    it('parseした結果を元のJSON文字列に戻せること', () => {
      const source = '{"JobID":"3701386585924270123","Amount":100}';
      expect(JsonUtil.stringify(JsonUtil.parse(source))).toBe(source);
    });
    it('replacerを適用すること', () => {
      const result = JsonUtil.stringify({ a: 1, b: 'test' }, (_key: string, value: any) => typeof value === 'string' ? undefined : value);
      expect(result).toBe('{"a":1}');
    });
    it('spaceで整形すること', () => {
      expect(JsonUtil.stringify({ a: 1, b: 'test' }, undefined, 2)).toBe('{\n  "a": 1,\n  "b": "test"\n}');
    });
    it('循環参照がある場合はTypeErrorをスローすること', () => {
      const obj: any = { a: 1 };
      obj.self = obj;
      expect(() => JsonUtil.stringify(obj)).toThrowError(TypeError);
    });
    it('circular: replaceを指定した場合、循環参照を[Circular]に置き換えること', () => {
      const obj: any = { a: 1 };
      obj.self = obj;
      expect(JsonUtil.stringify(obj, undefined, undefined, { circular: 'replace' })).toBe('{"a":1,"self":"[Circular]"}');
    });
    it('circular: replaceを指定した場合、深い階層の循環参照を置き換えること', () => {
      const obj: any = { a: { b: 1 } };
      obj.a.parent = obj;
      obj.a.list = [obj.a];
      expect(JsonUtil.stringify(obj, undefined, undefined, { circular: 'replace' })).toBe('{"a":{"b":1,"parent":"[Circular]","list":["[Circular]"]}}');
    });
    it('circular: replaceを指定しても、複数箇所から参照されているだけのオブジェクトは置き換えないこと', () => {
      const shared = { x: 1 };
      const obj: any = { a: shared, b: shared, c: [shared, shared] };
      obj.self = obj;
      expect(JsonUtil.stringify(obj, undefined, undefined, { circular: 'replace' })).toBe('{"a":{"x":1},"b":{"x":1},"c":[{"x":1},{"x":1}],"self":"[Circular]"}');
    });
    it('circular: replaceを指定した場合も、replacerを適用すること', () => {
      const obj: any = { a: 1, secret: 'p' };
      obj.self = obj;
      const result = JsonUtil.stringify(obj, (key: string, value: any) => key === 'secret' ? undefined : value, undefined, { circular: 'replace' });
      expect(result).toBe('{"a":1,"self":"[Circular]"}');
    });
    it('circular: replaceを指定した場合、replacerが新しいオブジェクトを返しても循環参照を検出すること', () => {
      const obj: any = { a: 1 };
      obj.self = obj;
      const replacer = (_key: string, value: any) => typeof value === 'object' && value !== null && !Array.isArray(value) ? { ...value } : value;
      expect(JsonUtil.stringify(obj, replacer, undefined, { circular: 'replace' })).toBe('{"a":1,"self":"[Circular]"}');
    });
    it('circular: replaceを指定した場合も、spaceで整形すること', () => {
      const obj: any = { a: 1 };
      obj.self = obj;
      expect(JsonUtil.stringify(obj, undefined, 2, { circular: 'replace' })).toBe('{\n  "a": 1,\n  "self": "[Circular]"\n}');
    });
    it('循環参照以外のエラーはそのままスローすること', () => {
      const obj: any = {};
      Object.defineProperty(obj, 'a', {
        enumerable: true,
        get() {
          throw new TypeError('Other Error');
        }
      });
      expect(() => JsonUtil.stringify(obj, undefined, undefined, { circular: 'replace' })).toThrowError(new TypeError('Other Error'));
    });
  });

  describe('formatJsonString', () => {
    it('オブジェクトを整形すること', () => {
      const result = JsonUtil.formatJsonString({
        a: '123',
        b: 123,
        c: {
          c: true
        }
      });
      expect(result).toBe(
`{
  "a": "123",
  "b": 123,
  "c": {
    "c": true
  }
}`
      );
    });
    it('JSON文字列を整形すること', () => {
      const result = JsonUtil.formatJsonString('{"a": "123","b": 123,"c": {"c": true}}');
      expect(result).toBe(
`{
  "a": "123",
  "b": 123,
  "c": {
    "c": true
  }
}`
      );
    });
    it('JSON文字列に変換できない値はそのまま返すこと', () => {
      expect(JsonUtil.formatJsonString(100)).toBe(100);
      expect(JsonUtil.formatJsonString('100')).toBe('100');
      expect(JsonUtil.formatJsonString('{abc')).toBe('{abc');
      expect(JsonUtil.formatJsonString(null)).toBeNull();
      expect(JsonUtil.formatJsonString(undefined)).toBeUndefined();
    });
    it('数字だけの文字列はそのまま返すこと', () => {
      expect(JsonUtil.formatJsonString('23050922293688635000')).toBe('23050922293688635000');
      expect(JsonUtil.formatJsonString('00389263960299470400026462')).toBe('00389263960299470400026462');
    });
    it('内部にJSON文字列を持つオブジェクトを展開して整形すること', () => {
      const obj = {
        a: JSON.stringify({
          a1: 'aaa',
          a2: true
        }),
        b: {
          c: JSON.stringify({
            c1: 'ccc',
            c2: false
          })
        },
        d: {
          d1: {
            d2: {
              d3: JSON.stringify({
                d4: 'd4'
              })
            }
          }
        }
      };
      expect(JsonUtil.formatJsonString(obj)).toBe(
`{
  "a": {
    "a1": "aaa",
    "a2": true
  },
  "b": {
    "c": {
      "c1": "ccc",
      "c2": false
    }
  },
  "d": {
    "d1": {
      "d2": {
        "d3": {
          "d4": "d4"
        }
      }
    }
  }
}`
      );
    });
    it('内部に配列のJSON文字列を持つオブジェクトを展開して整形すること', () => {
      const obj = {
        a: JSON.stringify([1, 2, 3]),
        b: {
          c: JSON.stringify([{
            a: 'a',
            b: 100,
            c: true
          }])
        }
      };
      expect(JsonUtil.formatJsonString(obj)).toBe(
`{
  "a": [
    1,
    2,
    3
  ],
  "b": {
    "c": [
      {
        "a": "a",
        "b": 100,
        "c": true
      }
    ]
  }
}`
      );
    });
    it('16文字以上の整数を含むJSON文字列は、その整数を文字列として整形すること', () => {
      expect(JsonUtil.formatJsonString('{"JobID":3701386585924270123}')).toBe('{\n  "JobID": "3701386585924270123"\n}');
    });
    it('toFixedを持つオブジェクトはtoFixedの結果を返すこと', () => {
      const big = { toFixed: () => '1000' };
      expect(JsonUtil.formatJsonString(big)).toBe('1000');
    });
    it('toJSONを持つオブジェクトはtoJSONの結果を出力すること', () => {
      const date = new Date('2026-01-02T03:04:05.000Z');
      expect(JsonUtil.formatJsonString({ date: date, list: [date] })).toBe(
`{
  "date": "2026-01-02T03:04:05.000Z",
  "list": [
    "2026-01-02T03:04:05.000Z"
  ]
}`
      );
      expect(JsonUtil.formatJsonString(date)).toBe('"2026-01-02T03:04:05.000Z"');
    });
  });

  describe('isJsonString', () => {
    it('オブジェクトまたは配列のJSON文字列の場合はtrueを返すこと', () => {
      expect(JsonUtil.isJsonString('{ "a": "abc", "b": 100, "c": true }')).toBe(true);
      expect(JsonUtil.isJsonString('[1, 2]')).toBe(true);
    });
    it('JSON文字列でない場合はfalseを返すこと', () => {
      expect(JsonUtil.isJsonString('abc')).toBe(false);
      expect(JsonUtil.isJsonString('{abc')).toBe(false);
      expect(JsonUtil.isJsonString('100')).toBe(false);
      expect(JsonUtil.isJsonString('')).toBe(false);
    });
    it('文字列以外の場合はfalseを返すこと', () => {
      expect(JsonUtil.isJsonString(100)).toBe(false);
      expect(JsonUtil.isJsonString({ a: 'a', b: 100 })).toBe(false);
      expect(JsonUtil.isJsonString(null)).toBe(false);
    });
  });
});
