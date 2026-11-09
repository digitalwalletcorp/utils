#### NumberUtil

Precision-safe numeric calculations and formatting.

```ts
import { NumberUtil } from '@digitalwalletcorp/utils';

NumberUtil.add(0.1, 0.2);                   // 0.3
NumberUtil.formatComma(1234.5, 2);          // '1,234.50'
NumberUtil.calc(1, [{ operator: 'div', value: 3 }], { scale: 4 }); // 0.3333
```

> 💡 **Arithmetic Options & Precision Notes**
> * While some functions overlap with the `Decimal` class, `NumberUtil` functions can be called directly without creating an instance. This is convenient for simple, one-off calculations.
> * Use `Decimal` or `calc` for chained calculations. Avoid nesting `NumberUtil` functions for high-precision calculations, as intermediate values revert to standard JavaScript `number` types.
> * `Decimal` is required when calculation results exceed safe number limits (e.g., `Number.MAX_SAFE_INTEGER`) or when values need to be handled purely as strings.

##### 📝 Types

| Type | Definition | Description |
| ---- | ---------- | ----------- |
| `NumberSource` | `number \| string \| bigint \| Decimal` | Values that can be evaluated as numeric values. |
| `RoundingMode` | `ROUNDING_MODE[keyof typeof ROUNDING_MODE]` | Rounding mode values defined in `ROUNDING_MODE`. |
| `OperationItem` | `{ operator: 'add' \| 'sub' \| 'times' \| 'div'; value: NumberSource; }` | An operation step for `calc`. |

##### 🎯 ROUNDING_MODE

| Name | Description |
| ---- | ----------- |
| `ROUNDING_MODE.roundHalfUp` | Rounds to nearest neighbor; rounds away from zero if equidistant (Default). |
| `ROUNDING_MODE.roundDown` | Truncates towards zero. |
| `ROUNDING_MODE.roundHalfEven` | Rounds to nearest neighbor; rounds to even neighbor if equidistant. |
| `ROUNDING_MODE.roundUp` | Rounds away from zero. |

##### 📚 API Reference

**`add(value1, ...values)` / `sub(value1, ...values)` / `times(value1, ...values)` / `div(value1, ...values)`**

Performs precision-safe arithmetic operations in sequence.
Empty values (`null`, `undefined`, `''`, `NaN`) are treated as `0` (`1` for `div` divisors).

```ts
NumberUtil.add(0.1, 0.2);          // 0.3
NumberUtil.add(100, null, '50');   // 150
NumberUtil.sub(0.3, 0.1);          // 0.2
NumberUtil.times(1.1, 3);          // 3.3
NumberUtil.div(1, 3);              // 0.3333333333333333
```

**`compareTo(value1, value2)`**

Compares two values numerically and returns `-1`, `0` or `1`.
Empty values (`null`, `undefined`, `''`, `NaN`) are compared as `0`.
Values that cannot be interpreted as numbers throw a `TypeError`.

```ts
NumberUtil.compareTo(1, 2);                            // -1
NumberUtil.compareTo('1.10', 1.1);                     // 0
NumberUtil.compareTo(NumberUtil.add(0.1, 0.2), 0.3);   // 0
```

**`eq(value1, value2)` / `lt(value1, value2)` / `lte(value1, value2)` / `gt(value1, value2)` / `gte(value1, value2)`**

Comparison shorthands for equal, less than, less than or equal, greater than, and greater than or equal.
Empty values are compared as `0`, the same as `compareTo`.

```ts
NumberUtil.eq('1.0', 1);     // true
NumberUtil.lt(1, 2);         // true
NumberUtil.lte(2, 2);        // true
NumberUtil.gt(3, 2);         // true
NumberUtil.gte(null, 0);     // true
```

**`calc(initialValue, operationItems, options?)`**

Executes sequential calculations with maintained precision until the final result. Operations are calculated in array order without operator precedence.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `scale` | `number` | Decimal places to round to. Unrounded if omitted. |
| `roundingMode` | `RoundingMode` | Rounding mode to apply when `scale` is specified. Default: `ROUNDING_MODE.roundHalfUp`. |

```ts
// ((123 + 123) - 100) * 2 / 3
NumberUtil.calc('123', [
  { operator: 'add', value: '123' },
  { operator: 'sub', value: 100 },
  { operator: 'times', value: 2 },
  { operator: 'div', value: 3 }
], { scale: 4 }); // 97.3333
```

**`round(value, scale, roundingMode?)`**

Rounds a numeric value or parsable string to the specified decimal scale.

```ts
NumberUtil.round(1.235, 2, NumberUtil.ROUNDING_MODE.roundHalfUp);   // 1.24
NumberUtil.round(12.5, 0, NumberUtil.ROUNDING_MODE.roundHalfEven);  // 12
```

**`formatComma(value, scale?, roundingMode?)`**

Formats a number or string with thousands separators. Expands exponential notation automatically.

```ts
NumberUtil.formatComma(1234567);     // '1,234,567'
NumberUtil.formatComma(1234.5, 2);   // '1,234.50'
NumberUtil.formatComma(1e21);        // '1,000,000,000,000,000,000,000'
```

**`removeComma(value)`**

Removes commas from a string.

```ts
NumberUtil.removeComma('1,234.50'); // '1234.50'
```

**`formatCompact(value, locale)`**

Formats a number into a compact localized string using Intl.NumberFormat.

```ts
NumberUtil.formatCompact(12000, 'en'); // '12K'
NumberUtil.formatCompact(12000, 'ja'); // '1.2万'
```

**`toString(value, options?)`**

Converts a `number`, `string`, `bigint`, or `Decimal` into a `string` without exponential notation.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `scale` | `number` | Decimal places. Returns all digits if omitted. |
| `roundingMode` | `RoundingMode` | Default: `ROUNDING_MODE.roundHalfUp`. |

```ts
NumberUtil.toString(1e21);                  // '1000000000000000000000'
NumberUtil.toString(12345678901234567890n); // '12345678901234567890'
```

**`toNumber(value, options?)`**

Converts a `number`, `string`, `bigint`, or `Decimal` into a `number`. Commas in a string are removed before conversion.
For `null`, `undefined`, and blank strings, it returns `null` by default, but can be configured to return `undefined` or `0` via options.
For a value that is not a number, it returns `NaN` by default, but can be configured to return `null` or `undefined` via options.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `empty` | `'null' \| 'undefined' \| 'zero'` | Specifies the value to return for empty inputs like `null`, `undefined`, or blank strings. Default: `'null'`. |
| `nan` | `'NaN' \| 'null' \| 'undefined'` | Specifies the value to return for inputs that are not a number. Default: `'NaN'`. |

```ts
NumberUtil.toNumber('1,234.5');                   // 1234.5
NumberUtil.toNumber(12n);                         // 12
NumberUtil.toNumber(null);                        // null
NumberUtil.toNumber('');                          // null
NumberUtil.toNumber('', { empty: 'undefined' });   // undefined
NumberUtil.toNumber('', { empty: 'zero' });        // 0
NumberUtil.toNumber('abc');                       // NaN
NumberUtil.toNumber('abc', { nan: 'null' });        // null
NumberUtil.toNumber('abc', { nan: 'undefined' });   // undefined
```

**`formatBytes(bytes, options?)`**

Converts a byte count to human-readable binary units (`B`, `KB`, `MB`, `GB`, `TB`). Returns `[value, unit]`.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `scale` | `number` | Decimal places. Default: `2`. |
| `roundingMode` | `RoundingMode` | Default: `ROUNDING_MODE.roundHalfUp`. |
| `format` | `boolean` | If `true`, applies thousands separators. |

```ts
NumberUtil.formatBytes(1536);                                  // ['1.5', 'KB']
NumberUtil.formatBytes(1125899906842624, { format: true });    // ['1,024.00', 'TB']
```

**`isLongValue(value, options?)`**

Checks whether a value fits within a signed 64-bit integer range (`-2^63` to `2^63 - 1`).

| Option | Type | Description |
| ------ | ---- | ----------- |
| `minValue` | `number` | Minimum bound override (e.g., `0` to exclude negatives). |

```ts
NumberUtil.isLongValue('9223372036854775807');      // true
NumberUtil.isLongValue('9223372036854775808');      // false
NumberUtil.isLongValue('-1', { minValue: 0 });      // false
```
