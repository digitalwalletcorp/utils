import { describe, it, expect, vi, afterEach } from 'vitest';
import * as CryptoUtil from '@/crypto-util';

/**
 * getRandomValuesが返すバイト列を、呼び出しごとに指定した値で固定する
 *
 * @param {number[][]} sequences 呼び出し順に返すバイト列
 */
const mockRandomBytes = (sequences: number[][]): void => {
  const spy = vi.spyOn(globalThis.crypto, 'getRandomValues');
  for (const bytes of sequences) {
    spy.mockImplementationOnce(<T extends ArrayBufferView | null>(array: T): T => {
      (array as unknown as Uint8Array).set(bytes.slice(0, (array as unknown as Uint8Array).length));
      return array;
    });
  }
};

describe('@/crypto-util.ts', () => {

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('toSha256', () => {
    it('SHA-256のハッシュ値を大文字の16進数で返すこと', () => {
      expect(CryptoUtil.toSha256('abc')).toBe('BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD');
    });
    it('空文字のハッシュ値を返すこと', () => {
      expect(CryptoUtil.toSha256('')).toBe('E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855');
    });
  });

  describe('generateRandomString', () => {
    describe('normal', () => {
      it('指定した桁数で、charsetの文字だけで生成すること', () => {
        const patterns = {
          number: /^[0-9]{64}$/,
          alphabet: /^[a-zA-Z]{64}$/,
          alphanum: /^[0-9a-zA-Z]{64}$/,
          hex: /^[0-9a-fA-F]{64}$/
        } as const;
        for (const [charset, pattern] of Object.entries(patterns)) {
          expect(CryptoUtil.generateRandomString(64, { charset: charset as keyof typeof patterns })).toMatch(pattern);
        }
      });
      it('charsetを指定しない場合はスペースとバックスラッシュを除くASCIIの文字で生成すること', () => {
        const result = CryptoUtil.generateRandomString(256);
        expect(result).toHaveLength(256);
        expect(result).toMatch(/^[!-[\]-~]+$/);
      });
      it('棄却する境界の値の扱い', () => {
        // 文字種10の場合、0〜249を採用し、250〜255は捨てる
        mockRandomBytes([
          [249, 250, 255],
          [0, 9]
        ]);
        expect(CryptoUtil.generateRandomString(3, { charset: 'number' })).toBe('909');
      });
      it('caseを指定しない場合は大文字と小文字の両方を含む文字セットから選ぶこと', () => {
        // 文字セットは a〜z, A〜Z の順の52文字
        mockRandomBytes([
          [0, 26, 25, 51]
        ]);
        expect(CryptoUtil.generateRandomString(4, { charset: 'alphabet' })).toBe('aAzZ');
      });
      it('case: upperCaseを指定した場合は大文字で返すこと', () => {
        expect(CryptoUtil.generateRandomString(64, {
          charset: 'alphabet',
          case: 'upperCase'
        })).toMatch(/^[A-Z]{64}$/);
      });
      it('case: lowerCaseを指定した場合は小文字で返すこと', () => {
        expect(CryptoUtil.generateRandomString(64, {
          charset: 'hex',
          case: 'lowerCase'
        })).toMatch(/^[0-9a-f]{64}$/);
      });
      it('rejectStartsWithZeroを指定した場合は0始まりの文字列を生成しないこと', () => {
        mockRandomBytes([
          [0, 1],
          [1, 0]
        ]);
        expect(CryptoUtil.generateRandomString(2, {
          charset: 'number',
          rejectStartsWithZero: true
        })).toBe('10');
      });
      it('桁数が0の場合は空文字を返すこと', () => {
        expect(CryptoUtil.generateRandomString(0)).toBe('');
      });
    });

    describe('includes', () => {
      it('includeCharsに指定した文字を文字セットに追加すること(文字列指定)', () => {
        // 数字10文字の後ろに '-', '_' が加わり12文字。10番目は'-'、11番目は'_'
        mockRandomBytes([
          [10, 11, 0]
        ]);
        expect(CryptoUtil.generateRandomString(3, {
          charset: 'number',
          includeChars: '-_'
        })).toBe('-_0');
      });
      it('includeCharsに指定した文字を文字セットに追加すること(配列指定)', () => {
        mockRandomBytes([
          [10, 11, 0]
        ]);
        expect(CryptoUtil.generateRandomString(3, {
          charset: 'number',
          includeChars: ['-', '_']
        })).toBe('-_0');
      });
      it('includeCharsに文字セットと重複する文字を指定しても文字数が増えないこと', () => {
        // 10文字のままなら250以上は棄却される。重複して12文字になっていると250が採用されてしまう
        mockRandomBytes([
          [249, 250, 255],
          [0, 9]
        ]);
        expect(CryptoUtil.generateRandomString(3, {
          charset: 'number',
          includeChars: '09'
        })).toBe('909');
      });
      it('includeCharsの文字はcaseの影響を受けないこと', () => {
        // 小文字26文字の後ろに 'X' が加わり27文字。26番目は'X'
        mockRandomBytes([
          [26]
        ]);
        expect(CryptoUtil.generateRandomString(1, {
          charset: 'alphabet',
          case: 'lowerCase',
          includeChars: 'X'
        })).toBe('X');
      });
    });

    describe('excludes', () => {
      it('excludeCharsに指定した文字を生成しないこと(文字列指定)', () => {
        const result = CryptoUtil.generateRandomString(256, {
          charset: 'alphanum',
          excludeChars: '1li0oO'
        });
        expect(result).toHaveLength(256);
        expect(result).toMatch(/^[^1li0oO]+$/);
      });
      it('excludeCharsに指定した文字を生成しないこと(配列指定)', () => {
        const result = CryptoUtil.generateRandomString(256, {
          charset: 'alphanum',
          excludeChars: ['1', 'l', 'i', '0', 'o', 'O']
        });
        expect(result).toHaveLength(256);
        expect(result).toMatch(/^[^1li0oO]+$/);
      });
      it('excludeCharsの文字列指定は各文字を除外すること', () => {
        mockRandomBytes([
          [0, 1, 2, 3, 4, 5]
        ]);
        expect(CryptoUtil.generateRandomString(6, {
          charset: 'number',
          excludeChars: '012'
        })).toBe('345678');
      });
      it('excludeCharsで除外した後の文字数で棄却する境界を決めること', () => {
        // 数字から0を除いた文字種9の場合、0〜251を採用し、252〜255は捨てる
        mockRandomBytes([
          [251, 252, 255],
          [0, 8]
        ]);
        expect(CryptoUtil.generateRandomString(3, {
          charset: 'number',
          excludeChars: '0'
        })).toBe('919');
      });
      it('excludeCharsは大文字小文字を区別すること', () => {
        // 'o'を除いた文字セットは a〜n, p〜z, A〜Z の51文字。14番目は'p'、39番目は'O'
        mockRandomBytes([
          [14, 39]
        ]);
        expect(CryptoUtil.generateRandomString(2, {
          charset: 'alphabet',
          excludeChars: 'o'
        })).toBe('pO');
      });
      it('case: upperCaseのときにexcludeCharsで小文字を指定しても大文字は除外されないこと', () => {
        mockRandomBytes([
          [14]
        ]);
        expect(CryptoUtil.generateRandomString(1, {
          charset: 'alphabet',
          case: 'upperCase',
          excludeChars: 'o'
        })).toBe('O');
      });
    });

    describe('includes + excludes', () => {
      it('includeCharsとexcludeCharsの両方に指定した文字は除外されること', () => {
        // '-' を追加してから除外するので数字10文字のまま
        mockRandomBytes([
          [249, 250, 255],
          [0, 9]
        ]);
        expect(CryptoUtil.generateRandomString(3, {
          charset: 'number',
          includeChars: '-',
          excludeChars: '-'
        })).toBe('909');
      });
    });

    describe('error', () => {
      it('excludeCharsで全ての文字を除外した場合は例外を投げること', () => {
        expect(() => CryptoUtil.generateRandomString(8, {
          charset: 'number',
          excludeChars: '0123456789'
        })).toThrow();
      });
      it('桁数が負数の場合は例外を投げること', () => {
        expect(() => CryptoUtil.generateRandomString(-1)).toThrow();
      });
      it('桁数が整数でない場合は例外を投げること', () => {
        expect(() => CryptoUtil.generateRandomString(1.5)).toThrow();
      });
    });
  });

  describe('encryptAES / decryptAES', () => {
    it('暗号化した文字列を同じ鍵で復号すると元の文字列に戻ること', () => {
      for (const plainText of ['hello', 'こんにちは', '😀', 'a\u0000b', '{"a":1}', 'x'.repeat(10000)]) {
        expect(CryptoUtil.decryptAES(CryptoUtil.encryptAES(plainText, 'secret'), 'secret')).toBe(plainText);
      }
    });
    it('空文字を暗号化して復号すると空文字に戻ること', () => {
      expect(CryptoUtil.decryptAES(CryptoUtil.encryptAES('', 'secret'), 'secret')).toBe('');
    });
    it('暗号文はBase64で、同じ入力でも毎回異なること', () => {
      const a = CryptoUtil.encryptAES('hello', 'secret');
      const b = CryptoUtil.encryptAES('hello', 'secret');
      expect(a).toMatch(/^[A-Za-z0-9+/]+=*$/);
      expect(a).not.toBe(b);
    });
    it('OpenSSL互換のパスフレーズ方式で作った既存の暗号文を復号できること(形式の互換性)', () => {
      expect(CryptoUtil.decryptAES('U2FsdGVkX187gHqFnwBjMOzEG0iOFecYnnUFaOEnivQ=', 'secret')).toBe('abc');
    });
    it('サロゲートペアの片割れを含む文字列は暗号化できず例外を投げること', () => {
      expect(() => CryptoUtil.encryptAES('\uD83D', 'secret')).toThrow('unpaired surrogate');
    });
    it('鍵が違う場合は例外を投げること', () => {
      expect(() => CryptoUtil.decryptAES('U2FsdGVkX187gHqFnwBjMOzEG0iOFecYnnUFaOEnivQ=', 'wrong')).toThrow('failed to decrypt');
    });
    it('鍵が違う場合、例外を投げるか、少なくとも元の文字列は返さないこと', () => {
      // 鍵違いは確実には検出できない(復号結果がたまたまパディングとUTF-8として成立することがある)
      let thrown = 0;
      for (let i = 0; i < 200; i++) {
        const encrypted = CryptoUtil.encryptAES('hello', `key${i}`);
        try {
          expect(CryptoUtil.decryptAES(encrypted, `wrong${i}`)).not.toBe('hello');
        } catch {
          thrown++;
        }
      }
      expect(thrown).toBeGreaterThan(150);
    });
    it('暗号文として不正な文字列は例外を投げること', () => {
      expect(() => CryptoUtil.decryptAES('', 'secret')).toThrow('not a valid ciphertext');
      expect(() => CryptoUtil.decryptAES('not a ciphertext', 'secret')).toThrow('not a valid ciphertext');
      expect(() => CryptoUtil.decryptAES('U2FsdGVkX1', 'secret')).toThrow('not a valid ciphertext');
    });
  });
});
