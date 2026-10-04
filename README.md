# utils

[![NPM Version](https://img.shields.io/npm/v/%40digitalwalletcorp%2Futils)](https://www.npmjs.com/package/@digitalwalletcorp/utils) [![License](https://img.shields.io/npm/l/%40digitalwalletcorp%2Futils)](https://opensource.org/licenses/MIT) [![Build Status](https://img.shields.io/github/actions/workflow/status/digitalwalletcorp/utils/ci.yml?branch=main)](https://github.com/digitalwalletcorp/utils/actions) [![Test Coverage](https://img.shields.io/codecov/c/github/digitalwalletcorp/utils.svg)](https://codecov.io/gh/digitalwalletcorp/utils)

A javascript utility.

#### ✨ Features

* **Grouped by purpose**: Each utility is exported as a namespace (e.g. `NumberUtil`).
* **No external types in the public API**: Public APIs do not expose third-party types.

#### ✅ Compatibility

- ✅ **Node.js**: Fully supported on all modern Node.js versions.
- ✅ **Browsers**: Fully supported on all modern browsers that support ES2020 (`BigInt`).
- ✅ **Module formats**: CommonJS and ESM.

#### 📦 Installation

```bash
npm install @digitalwalletcorp/utils
# or
yarn add @digitalwalletcorp/utils
```

#### 📖 Usage

```ts
import { NumberUtil } from '@digitalwalletcorp/utils';

NumberUtil.formatComma(1234567.891, 2); // '1,234,567.89'
```

#### 🧰 Utilities

| Utility | Description |
| ------- | ----------- |
| [`CryptoUtil`](https://github.com/digitalwalletcorp/utils/blob/main/docs/crypto-util.md) | Cryptographic and token generation helpers. |
| [`HtmlUtil`](https://github.com/digitalwalletcorp/utils/blob/main/docs/html-util.md) | HTML content transformation and sanitization. |
| [`NumberUtil`](https://github.com/digitalwalletcorp/utils/blob/main/docs/number-util.md) | Precision-safe numeric calculations and formatting. |
| [`StringUtil`](https://github.com/digitalwalletcorp/utils/blob/main/docs/string-util.md) | General string manipulation and processing. |

#### 📜 License

This project is licensed under the MIT License. See the [LICENSE](https://opensource.org/licenses/MIT) file for details.
