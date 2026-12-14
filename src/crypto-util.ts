import CryptoJS from 'crypto-js';

const CHARSETS = {
  ascii: `!"#$%&'()*+,-./0123456789:;<=>?@[]^_\`abcdefghijklmnopqrstuvwxyz{|}~`,
  number: '0123456789',
  alphabet: 'abcdefghijklmnopqrstuvwxyz',
  alphanum: '0123456789abcdefghijklmnopqrstuvwxyz',
  hex: '0123456789abcdef'
} as const;

const randomBytes = (size: number): Uint8Array => globalThis.crypto.getRandomValues(new Uint8Array(size));

/**
 * 文字列をSHA-256でハッシュ化し、大文字の16進数文字列で返す
 *
 * @param {string} str
 * @returns {string}
 */
export function toSha256(str: string): string {
  return CryptoJS.SHA256(str).toString().toUpperCase();
}

/**
 * ランダムな文字列を生成する
 * 大文字と小文字は別の文字として扱う
 * caseを指定しない場合は生成対象の文字セットに大文字と小文字の両方を含めるため、'a'と'A'の出現率は同じ確率になる
 *
 * @param {number} length 生成する文字列の桁数
 * @param {*} [options]
 *   ├ charset 'ascii' | 'number' | 'alphabet' | 'alphanum' | 'hex' 未指定の場合はASCIIの記号・数字・英字(スペースとバックスラッシュを除く)
 *   ├ case 'upperCase' | 'lowerCase' 英字を大文字のみ・小文字のみにする。未指定の場合は大文字小文字混在
 *   ├ rejectStartsWithZero trueを指定した場合、0始まりの文字列を生成しない
 *   ├ includeChars 文字セットに追加する文字。大文字小文字を区別する
 *   ├ excludeChars 文字セットから除外する文字。大文字小文字は区別する
 * @returns {string}
 */
export function generateRandomString(length: number, options?: {
  charset?: 'ascii' | 'number' | 'alphabet' | 'alphanum' | 'hex';
  case?: 'upperCase' | 'lowerCase';
  rejectStartsWithZero?: boolean;
  includeChars?: string | string[];
  excludeChars?: string | string[];
}): string {
  if (!Number.isInteger(length) || length < 0) {
    throw new Error('crypto-util.generateRandomString: length must be a non-negative integer');
  }

  const lower = CHARSETS[options?.charset ?? 'ascii'];
  const upper = lower.toUpperCase();
  let pool = options?.case === 'upperCase'
    ? upper
    : options?.case === 'lowerCase'
      ? lower
      : lower + upper;
  const includeChars = options?.includeChars;
  if (includeChars) {
    // 追加文字の指定がある場合
    pool += Array.isArray(includeChars) ? includeChars.join('') : includeChars;
  }
  const excludeChars = options?.excludeChars;
  if (excludeChars) {
    // 除外文字の指定がある場合
    const excluded = new Set(Array.isArray(excludeChars) ? excludeChars : Array.from(excludeChars));
    pool = Array.from(pool).filter(a => !excluded.has(a)).join('');
  }
  const characters = Array.from(new Set(pool));
  if (!characters.length) {
    throw new Error('crypto-util.generateRandomString: no characters left after applying excludeChars');
  }
  // 256を文字種の数で割り切れる範囲のバイトだけを使い、文字ごとの出現率を揃える
  const maxAcceptableValue = Math.floor(256 / characters.length) * characters.length - 1;
  let result = '';
  do {
    result = '';
    while (result.length < length) {
      for (const byte of randomBytes(length - result.length)) {
        if (byte <= maxAcceptableValue) {
          result += characters[byte % characters.length];
        }
      }
    }
  } while (options?.rejectStartsWithZero && result.startsWith('0'));
  return result;
}

/**
 * 文字列をAESで暗号化し、Base64の文字列で返す
 * OpenSSL互換のパスフレーズ方式で、saltを毎回ランダムに生成するため同じ入力でも結果は毎回異なる
 *
 * @param {string} plainText
 * @param {string} key パスフレーズ
 * @returns {string}
 */
export function encryptAES(plainText: string, key: string): string {
  try {
    return CryptoJS.AES.encrypt(plainText, key).toString();
  } catch {
    // UTF-8に変換できない文字列(サロゲートペアの片割れを含む)はURIErrorになるので、原因が分かるメッセージに置き換える
    throw new Error('crypto-util.encryptAES: plainText contains an unpaired surrogate');
  }
}

/**
 * encryptAESで暗号化した文字列を復号する
 * 暗号文の形式が不正な場合と、復号に失敗したことが分かる場合は例外を投げる
 * (鍵違いは確実には検出できない。復号結果がたまたまパディングとUTF-8として成立すると、空文字や意味のない文字列が返ることがある)
 *
 * @param {string} encryptedText
 * @param {string} key パスフレーズ
 * @returns {string}
 */
export function decryptAES(encryptedText: string, key: string): string {
  const ciphertext = CryptoJS.format.OpenSSL.parse(encryptedText).ciphertext;
  if (!ciphertext.sigBytes || ciphertext.sigBytes % 16 !== 0) {
    throw new Error('crypto-util.decryptAES: encryptedText is not a valid ciphertext');
  }
  const decrypted = CryptoJS.AES.decrypt(encryptedText, key);
  // 鍵が違うとパディングが壊れて長さが負になる
  if (decrypted.sigBytes < 0) {
    throw new Error('crypto-util.decryptAES: failed to decrypt. The key may be wrong');
  }
  try {
    return decrypted.toString(CryptoJS.enc.Utf8);
  } catch {
    // パディングは成立したが復号結果がUTF-8として不正な場合も鍵違い
    throw new Error('crypto-util.decryptAES: failed to decrypt. The key may be wrong');
  }
}
