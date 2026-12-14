import { describe, it, expect } from 'vitest';
import { Big } from 'big.js';
import { Decimal, ROUNDING_MODE } from '@/decimal';

describe('@/decimal.ts', () => {

  describe('ROUNDING_MODE', () => {
    it('丸めモードの値が定義されていること', () => {
      expect(ROUNDING_MODE).toEqual({
        roundDown: 0,
        roundHalfUp: 1,
        roundHalfEven: 2,
        roundUp: 3
      });
    });
    it('Decimal.ROUNDING_MODEからも参照できること', () => {
      expect(Decimal.ROUNDING_MODE).toBe(ROUNDING_MODE);
    });
  });

  describe('constructor', () => {
    it('numberから生成できること', () => {
      expect(new Decimal(123.45).toString()).toBe('123.45');
      expect(new Decimal(-0.5).toString()).toBe('-0.5');
      expect(new Decimal(0).toString()).toBe('0');
    });
    it('numberの誤差をそのまま保持すること', () => {
      expect(new Decimal(0.1 + 0.2).toString()).toBe('0.30000000000000004');
    });
    it('指数表記のnumberを通常の表記で保持すること', () => {
      expect(new Decimal(1e21).toString()).toBe('1000000000000000000000');
      expect(new Decimal(1e-7).toString()).toBe('0.0000001');
    });
    it('文字列から生成できること', () => {
      expect(new Decimal('123.45').toString()).toBe('123.45');
      expect(new Decimal('-123.45').toString()).toBe('-123.45');
      expect(new Decimal('.5').toString()).toBe('0.5');
      expect(new Decimal('1.').toString()).toBe('1');
    });
    it('指数表記の文字列から生成できること', () => {
      expect(new Decimal('1e21').toString()).toBe('1000000000000000000000');
      expect(new Decimal('1.5E-3').toString()).toBe('0.0015');
    });
    it('先頭の+と前後の空白を許容すること', () => {
      expect(new Decimal('+1.5').toString()).toBe('1.5');
      expect(new Decimal(' 1.5 ').toString()).toBe('1.5');
    });
    it('bigintから生成できること', () => {
      expect(new Decimal(2n ** 70n).toString()).toBe('1180591620717411303424');
      expect(new Decimal(-1n).toString()).toBe('-1');
    });
    it('Decimalから生成できること', () => {
      const source = new Decimal('1.5');
      const copy = new Decimal(source);
      expect(copy.toString()).toBe('1.5');
      expect(copy).not.toBe(source);
    });
    it('null/undefined/空文字/NaNは0とみなすこと', () => {
      expect(new Decimal(null).toString()).toBe('0');
      expect(new Decimal(undefined).toString()).toBe('0');
      expect(new Decimal('').toString()).toBe('0');
      expect(new Decimal(Number.NaN).toString()).toBe('0');
    });
    it('数値として解釈できない文字列はTypeErrorをスローすること', () => {
      expect(() => new Decimal('abc')).toThrowError(TypeError);
      expect(() => new Decimal('1,000')).toThrowError(TypeError);
      expect(() => new Decimal('0x10')).toThrowError(TypeError);
      expect(() => new Decimal('1 2')).toThrowError(TypeError);
    });
    it('InfinityはTypeErrorをスローすること', () => {
      expect(() => new Decimal(Number.POSITIVE_INFINITY)).toThrowError(TypeError);
      expect(() => new Decimal(Number.NEGATIVE_INFINITY)).toThrowError(TypeError);
    });
  });

  describe('add', () => {
    it('誤差なく加算すること', () => {
      expect(new Decimal(0.1).add(0.2).toString()).toBe('0.3');
      expect(new Decimal('0.1').add('0.2').toString()).toBe('0.3');
    });
    it('Decimalを加算できること', () => {
      expect(new Decimal(1).add(new Decimal('2.5')).toString()).toBe('3.5');
    });
    it('null/undefined/空文字/NaNは0とみなすこと', () => {
      expect(new Decimal(1).add(null).toString()).toBe('1');
      expect(new Decimal(1).add(undefined).toString()).toBe('1');
      expect(new Decimal(1).add('').toString()).toBe('1');
      expect(new Decimal(1).add(Number.NaN).toString()).toBe('1');
    });
    it('自身を変更せず新しいインスタンスを返すこと', () => {
      const source = new Decimal(1);
      const result = source.add(1);
      expect(source.toString()).toBe('1');
      expect(result.toString()).toBe('2');
      expect(result).not.toBe(source);
    });
  });

  describe('sub', () => {
    it('誤差なく減算すること', () => {
      expect(new Decimal(0.3).sub(0.1).toString()).toBe('0.2');
    });
    it('null/undefined/空文字/NaNは0とみなすこと', () => {
      expect(new Decimal(1).sub(null).toString()).toBe('1');
      expect(new Decimal(1).sub('').toString()).toBe('1');
      expect(new Decimal(1).sub(Number.NaN).toString()).toBe('1');
    });
    it('自身を変更しないこと', () => {
      const source = new Decimal(1);
      source.sub(1);
      expect(source.toString()).toBe('1');
    });
  });

  describe('times', () => {
    it('誤差なく乗算すること', () => {
      expect(new Decimal(1.1).times(3).toString()).toBe('3.3');
      expect(new Decimal('0.1').times('0.2').toString()).toBe('0.02');
    });
    it('null/undefined/空文字/NaNは0とみなすため結果が0になること', () => {
      expect(new Decimal(100).times(null).toString()).toBe('0');
      expect(new Decimal(100).times('').toString()).toBe('0');
      expect(new Decimal(100).times(Number.NaN).toString()).toBe('0');
    });
    it('自身を変更しないこと', () => {
      const source = new Decimal(2);
      source.times(3);
      expect(source.toString()).toBe('2');
    });
  });

  describe('div', () => {
    it('小数20桁まで保持すること', () => {
      expect(new Decimal(1).div(3).toString()).toBe('0.33333333333333333333');
    });
    it('21桁目をroundHalfUpで丸めること', () => {
      expect(new Decimal(2).div(3).toString()).toBe('0.66666666666666666667');
      expect(new Decimal(-2).div(3).toString()).toBe('-0.66666666666666666667');
    });
    it('割り切れる場合は余分な桁を付けないこと', () => {
      expect(new Decimal(1).div(4).toString()).toBe('0.25');
      expect(new Decimal(10).div(2).toString()).toBe('5');
    });
    it('null/undefined/空文字/NaNは1とみなすため結果が元の値になること', () => {
      expect(new Decimal(100).div(null).toString()).toBe('100');
      expect(new Decimal(100).div(undefined).toString()).toBe('100');
      expect(new Decimal(100).div('').toString()).toBe('100');
      expect(new Decimal(100).div(Number.NaN).toString()).toBe('100');
    });
    it('割る値が0の場合はRangeErrorをスローすること', () => {
      expect(() => new Decimal(100).div(0)).toThrowError(RangeError);
      expect(() => new Decimal(100).div('0')).toThrowError(RangeError);
      expect(() => new Decimal(100).div('0.0')).toThrowError(RangeError);
      expect(() => new Decimal(100).div(new Decimal(0))).toThrowError(RangeError);
    });
    it('グローバルのBig.DPを書き換えても精度が変わらないこと', () => {
      const dp = Big.DP;
      try {
        Big.DP = 5;
        expect(new Decimal(1).div(3).toString()).toBe('0.33333333333333333333');
      } finally {
        Big.DP = dp;
      }
    });
    it('自身を変更しないこと', () => {
      const source = new Decimal(1);
      source.div(3);
      expect(source.toString()).toBe('1');
    });
  });

  describe('round', () => {
    it('既定は小数0桁・四捨五入(half-away-from-zero)で丸めること', () => {
      expect(new Decimal('2.5').round().toString()).toBe('3');
      expect(new Decimal('-2.5').round().toString()).toBe('-3');
      expect(new Decimal('2.4').round().toString()).toBe('2');
    });
    it('小数桁を指定して丸めること', () => {
      expect(new Decimal('1.235').round(2).toString()).toBe('1.24');
      expect(new Decimal('1.234').round(2).toString()).toBe('1.23');
    });
    it('roundDownは0に向かって切り捨てること', () => {
      expect(new Decimal('1.239').round(2, ROUNDING_MODE.roundDown).toString()).toBe('1.23');
      expect(new Decimal('-1.239').round(2, ROUNDING_MODE.roundDown).toString()).toBe('-1.23');
    });
    it('roundHalfEvenは同距離のとき偶数側に丸めること', () => {
      expect(new Decimal('1.225').round(2, ROUNDING_MODE.roundHalfEven).toString()).toBe('1.22');
      expect(new Decimal('1.235').round(2, ROUNDING_MODE.roundHalfEven).toString()).toBe('1.24');
      expect(new Decimal('12.5').round(0, ROUNDING_MODE.roundHalfEven).toString()).toBe('12');
    });
    it('roundUpは0から離れる向きに切り上げること', () => {
      expect(new Decimal('1.231').round(2, ROUNDING_MODE.roundUp).toString()).toBe('1.24');
      expect(new Decimal('-1.231').round(2, ROUNDING_MODE.roundUp).toString()).toBe('-1.24');
    });
    it('負の桁数を指定すると整数部を丸めること', () => {
      expect(new Decimal('1234.5').round(-2).toString()).toBe('1200');
      expect(new Decimal('1250').round(-2).toString()).toBe('1300');
    });
    it('丸めた結果が0になる場合は符号を付けないこと', () => {
      expect(new Decimal('-0.001').round(2).toString()).toBe('0');
    });
    it('自身を変更しないこと', () => {
      const source = new Decimal('1.235');
      source.round(2);
      expect(source.toString()).toBe('1.235');
    });
  });

  describe('abs', () => {
    it('絶対値を返すこと', () => {
      expect(new Decimal('-1.5').abs().toString()).toBe('1.5');
      expect(new Decimal('1.5').abs().toString()).toBe('1.5');
      expect(new Decimal(0).abs().toString()).toBe('0');
    });
    it('自身を変更しないこと', () => {
      const source = new Decimal('-1.5');
      source.abs();
      expect(source.toString()).toBe('-1.5');
    });
  });

  describe('compareTo', () => {
    it('小さければ-1、等しければ0、大きければ1を返すこと', () => {
      expect(new Decimal(1).compareTo(2)).toBe(-1);
      expect(new Decimal(2).compareTo(2)).toBe(0);
      expect(new Decimal(3).compareTo(2)).toBe(1);
    });
    it('表記が異なっても値で比較すること', () => {
      expect(new Decimal('1.0').compareTo('1')).toBe(0);
      expect(new Decimal(0.1).compareTo('0.10')).toBe(0);
      expect(new Decimal('1e2').compareTo(100)).toBe(0);
    });
    it('Decimalと比較できること', () => {
      expect(new Decimal(1).compareTo(new Decimal('1.5'))).toBe(-1);
    });
    it('null/undefined/空文字/NaNは0とみなすこと', () => {
      expect(new Decimal(0).compareTo(null)).toBe(0);
      expect(new Decimal(1).compareTo(undefined)).toBe(1);
      expect(new Decimal(-1).compareTo('')).toBe(-1);
      expect(new Decimal(0).compareTo(Number.NaN)).toBe(0);
    });
  });

  describe('eq / lt / lte / gt / gte', () => {
    it('eq', () => {
      expect(new Decimal('1.0').eq(1)).toBe(true);
      expect(new Decimal(1).eq(2)).toBe(false);
      expect(new Decimal(0).eq(null)).toBe(true);
    });
    it('lt', () => {
      expect(new Decimal(1).lt(2)).toBe(true);
      expect(new Decimal(2).lt(2)).toBe(false);
      expect(new Decimal(3).lt(2)).toBe(false);
    });
    it('lte', () => {
      expect(new Decimal(1).lte(2)).toBe(true);
      expect(new Decimal(2).lte(2)).toBe(true);
      expect(new Decimal(3).lte(2)).toBe(false);
    });
    it('gt', () => {
      expect(new Decimal(1).gt(2)).toBe(false);
      expect(new Decimal(2).gt(2)).toBe(false);
      expect(new Decimal(3).gt(2)).toBe(true);
    });
    it('gte', () => {
      expect(new Decimal(1).gte(2)).toBe(false);
      expect(new Decimal(2).gte(2)).toBe(true);
      expect(new Decimal(3).gte(2)).toBe(true);
    });
  });

  describe('toNumber', () => {
    it('numberに変換すること', () => {
      expect(new Decimal('0.1').add('0.2').toNumber()).toBe(0.3);
      expect(new Decimal('-1.5').toNumber()).toBe(-1.5);
      expect(new Decimal(0).toNumber()).toBe(0);
    });
    it('Number.MAX_SAFE_INTEGERを超える値は精度が落ちること', () => {
      expect(new Decimal('9007199254740993').toNumber()).toBe(9007199254740992);
    });
  });

  describe('toFixed', () => {
    it('小数桁を0で埋めること', () => {
      expect(new Decimal('1.5').toFixed(2)).toBe('1.50');
      expect(new Decimal(1).toFixed(4)).toBe('1.0000');
      expect(new Decimal('1.5').toFixed(0)).toBe('2');
    });
    it('既定は四捨五入(half-away-from-zero)で丸めること', () => {
      expect(new Decimal('1.235').toFixed(2)).toBe('1.24');
      expect(new Decimal('-1.235').toFixed(2)).toBe('-1.24');
    });
    it('丸めモードを指定できること', () => {
      expect(new Decimal('1.239').toFixed(2, ROUNDING_MODE.roundDown)).toBe('1.23');
      expect(new Decimal('1.225').toFixed(2, ROUNDING_MODE.roundHalfEven)).toBe('1.22');
      expect(new Decimal('1.231').toFixed(2, ROUNDING_MODE.roundUp)).toBe('1.24');
    });
    it('指数表記にならないこと', () => {
      expect(new Decimal('1e21').toFixed(2)).toBe('1000000000000000000000.00');
      expect(new Decimal('1e-7').toFixed(8)).toBe('0.00000010');
    });
    it('丸めた結果が0になる場合はJSのtoFixedと同じく符号を残すこと', () => {
      expect(new Decimal('-0.001').toFixed(2)).toBe('-0.00');
      expect(new Decimal(-0.4).toFixed(0)).toBe('-0');
    });
    it('-0は符号を付けないこと', () => {
      expect(new Decimal(-0).toFixed(2)).toBe('0.00');
      expect(new Decimal('-0').toFixed(2)).toBe('0.00');
    });
  });

  describe('toString', () => {
    it('すべての桁を通常の表記で返すこと', () => {
      expect(new Decimal('123.456789').toString()).toBe('123.456789');
      expect(new Decimal('-0.5').toString()).toBe('-0.5');
    });
    it('1e21以上・1e-7以下でも指数表記にならないこと', () => {
      expect(new Decimal('1e21').toString()).toBe('1000000000000000000000');
      expect(new Decimal('123e25').toString()).toBe('1230000000000000000000000000');
      expect(new Decimal('1e-7').toString()).toBe('0.0000001');
      expect(new Decimal('-1.5e-10').toString()).toBe('-0.00000000015');
    });
    it('末尾の0を付けないこと', () => {
      expect(new Decimal('1.500').toString()).toBe('1.5');
      expect(new Decimal('100').toString()).toBe('100');
    });
    it('テンプレートリテラルで使えること', () => {
      expect(`${new Decimal('1.5')}`).toBe('1.5');
    });
  });

  describe('連続計算', () => {
    it('途中の精度を保持し、最後に丸めること', () => {
      // 1 / 3 * 3 = 1 にはならず、20桁で丸めた値が残る
      expect(new Decimal(1).div(3).times(3).toString()).toBe('0.99999999999999999999');
      expect(new Decimal(1).div(3).times(3).round(10).toString()).toBe('1');
    });
    it('レート計算の例', () => {
      const basis = new Decimal(1);
      const usdSell = new Decimal('111.31');
      const sellingRate = basis.div(usdSell).round(6, ROUNDING_MODE.roundDown);
      expect(sellingRate.toString()).toBe('0.008983');
      const bookingRate = basis.div(usdSell.sub(1)).round(6, ROUNDING_MODE.roundDown);
      expect(bookingRate.toString()).toBe('0.009065');
      expect(basis.div(bookingRate).times('0.9850').round(2).toNumber()).toBe(108.66);
      expect(basis.div(bookingRate).round(2).toNumber()).toBe(110.31);
    });
    it('変化率の絶対値', () => {
      const calcRatio = (a: number, b: number) => new Decimal(a).sub(b).div(b).abs().toNumber();
      expect(calcRatio(90, 100)).toBe(0.1);
      expect(calcRatio(110, 100)).toBe(0.1);
    });
  });

  describe('Proxy越しの利用', () => {
    // Vueのreactive()で包んだオブジェクトに保持した場合を想定する
    it('Proxy越しにメソッドを呼び出せること', () => {
      const state: { value: Decimal; } = { value: new Decimal('1.5') };
      const proxy = new Proxy(state, {});
      expect(proxy.value.add(1).toString()).toBe('2.5');
      expect(proxy.value.toFixed(2)).toBe('1.50');
      expect(proxy.value.eq('1.5')).toBe(true);
    });
    it('Proxy越しのDecimalを引数に渡せること', () => {
      const proxied = new Proxy(new Decimal('2.5'), {});
      expect(new Decimal(1).add(proxied).toString()).toBe('3.5');
      expect(new Decimal(5).div(proxied).toString()).toBe('2');
      expect(new Decimal(proxied).toString()).toBe('2.5');
    });
  });
});
