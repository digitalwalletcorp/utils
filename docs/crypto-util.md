#### CryptoUtil

Cryptographic and token generation helpers.

```ts
import { CryptoUtil } from '@digitalwalletcorp/utils';

CryptoUtil.toSha256('abc');          // a SHA-256 hash string
CryptoUtil.generateRandomString(10); // a 10-character random string
```

##### 📚 API Reference

**`toSha256(str)`**

Hashes a string with SHA-256 and returns it as an uppercase hexadecimal string.

```ts
CryptoUtil.toSha256('abc'); // 'BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD'
CryptoUtil.toSha256('');    // 'E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855'
```

**`generateRandomString(length, options?)`**

Generates a cryptographically secure random string.
Returns an empty string if `length` is `0`. Throws an `Error` if `length` is negative or non-integral.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `charset` | `'ascii' \| 'number' \| 'alphabet' \| 'alphanum' \| 'hex'` | The character set to use. If omitted, ASCII characters (symbols, numbers, and letters, excluding spaces and backslashes) are used. |
| `case` | `'upperCase' \| 'lowerCase'` | Restricts letters to uppercase only or lowercase only. If omitted, both cases are included. |
| `rejectStartsWithZero` | `boolean` | If `true`, prevents the generated string from starting with `'0'`. |
| `includeChars` | `string \| string[]` | Characters to add to the character set, as a single string or an array of single characters. Matching is case-sensitive. |
| `excludeChars` | `string \| string[]` | Characters to remove from the character set, as a single string or an array of single characters. Matching is case-sensitive. `excludeChars` takes precedence over `includeChars`: a character listed in both is excluded. Throws an `Error` if no characters remain. |

```ts
CryptoUtil.generateRandomString(64, { charset: 'number' });   // a 64-digit number string
CryptoUtil.generateRandomString(64, { charset: 'alphabet' }); // a 64-character alphabetic string (mixed case)
CryptoUtil.generateRandomString(64, { charset: 'alphanum' }); // a 64-character alphanumeric string (mixed case)
CryptoUtil.generateRandomString(64, { charset: 'hex' });      // a 64-character hexadecimal string (mixed case)
CryptoUtil.generateRandomString(256);                         // a 256-character ASCII string (symbols, numbers, letters)
CryptoUtil.generateRandomString(64, { charset: 'alphabet', case: 'upperCase' }); // a 64-character uppercase alphabetic string
CryptoUtil.generateRandomString(64, { charset: 'hex', case: 'lowerCase' });      // a 64-character lowercase hexadecimal string
CryptoUtil.generateRandomString(2, { charset: 'number', rejectStartsWithZero: true }); // a 2-digit number string (does not start with 0)
CryptoUtil.generateRandomString(8, { charset: 'alphanum', excludeChars: '1li0oO' });   // an 8-character alphanumeric string without 1, l, i, 0, o, O
CryptoUtil.generateRandomString(8, { charset: 'alphanum', case: 'upperCase', excludeChars: 'O' }); // an 8-character uppercase alphanumeric string without O
CryptoUtil.generateRandomString(8, { charset: 'number', includeChars: '-_', excludeChars: '-' });  // an 8-character string of digits and _ (- is excluded because excludeChars takes precedence)
CryptoUtil.generateRandomString(0); // an empty string
```
