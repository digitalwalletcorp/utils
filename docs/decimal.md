#### Decimal

Immutable decimal arithmetic for multi-step calculations.

```ts
import { Decimal } from '@digitalwalletcorp/utils';

new Decimal(0.1).add(0.2).toString();              // '0.3'
new Decimal('19.99').times(3).toFixed(2);          // '59.97'
new Decimal(1).div(3).times(3).round(4).toNumber(); // 1
```

> 💡 **Choosing Between Decimal and NumberUtil**
> * Use `Decimal` when precision is critical, during multi-step or chained calculations, or when handling values that exceed safe JavaScript limits (`Number.MAX_SAFE_INTEGER`).
> * `Decimal` maintains precision throughout every step without intermediate rounding errors. In contrast, `NumberUtil` returns standard `number` types at each step, so nesting `NumberUtil` functions can lead to cumulative floating-point errors.
> * For simple, single-step operations where an instance is unnecessary and a standard `number` result is sufficient, `NumberUtil` can be used instead.

##### 📝 Types

| Type | Definition | Description |
| ---- | ---------- | ----------- |
| `DecimalSource` | `number \| string \| bigint \| Decimal \| null \| undefined` | Values accepted by the constructor and by every method that takes a value. |
| `RoundingMode` | `ROUNDING_MODE[keyof typeof ROUNDING_MODE]` | Rounding mode values defined in `ROUNDING_MODE`. |

##### 🎯 ROUNDING_MODE

Available as `Decimal.ROUNDING_MODE`.

| Name | Description |
| ---- | ----------- |
| `ROUNDING_MODE.roundHalfUp` | Rounds to nearest neighbor; rounds away from zero if equidistant (Default). |
| `ROUNDING_MODE.roundDown` | Truncates towards zero. |
| `ROUNDING_MODE.roundHalfEven` | Rounds to nearest neighbor; rounds to even neighbor if equidistant. |
| `ROUNDING_MODE.roundUp` | Rounds away from zero. |

##### 📚 API Reference

**`new Decimal(value)`**

Creates a `Decimal` from a `number`, a numeric string, a `bigint` or another `Decimal`.
A numeric string may use exponential notation, a leading `+` and surrounding whitespace.
`null`, `undefined`, `''` and `NaN` are treated as `0`.
A string that is not numeric, such as one with thousands separators, and `Infinity` throw a `TypeError`.

```ts
new Decimal(123.45).toString();           // '123.45'
new Decimal('1.5e-3').toString();         // '0.0015'
new Decimal(12345678901234567890n).toString(); // '12345678901234567890'
new Decimal(null).toString();             // '0'
new Decimal('1,000');                     // throws TypeError
```

**`add(value)` / `sub(value)` / `times(value)` / `div(value)`**

Returns the result of the operation as a new `Decimal`.

* For `add`, `sub` and `times`, empty values (`null`, `undefined`, `''`, `NaN`) are treated as `0`, so `times` with an empty value returns `0`.
* For `div`, an empty divisor is treated as `1`, and a divisor of `0` throws a `RangeError`.
* `div` keeps 20 decimal places, rounding the next digit half up.

```ts
// add
new Decimal(0.1).add(0.2).toString();      // '0.3'
new Decimal(100).add(null).toString();     // '100' (null is treated as 0)

// sub
new Decimal(0.3).sub(0.1).toString();      // '0.2'
new Decimal(100).sub(null).toString();     // '100' (null is treated as 0)

// times
new Decimal(1.1).times(3).toString();      // '3.3'
new Decimal(100).times(null).toString();   // '0' (null is treated as 0)

// div
new Decimal(1).div(3).toString();          // '0.33333333333333333333'
new Decimal(2).div(3).toString();          // '0.66666666666666666667' (rounds 21st digit half-up)
new Decimal(100).div(null).toString();     // '100' (null is treated as 1)
new Decimal(100).div(0);                   // throws RangeError
```

> **💡 Tips**
> **Fallback of times:** If you want to retain the original value when a multiplier is missing (e.g., applying an optional discount rate), pass a fallback explicitly: `price.times(discountRate ?? 1)`.
> **Precision of div:** `div` maintains up to 20 decimal places, rounding the 21st digit using `roundHalfUp`.

**`round(scale?, roundingMode?)`**

Rounds to the given number of decimal places. A negative `scale` rounds the integer part.

| Parameter | Type | Description |
| --------- | ---- | ----------- |
| `scale` | `number` | Decimal places. Default: `0`. |
| `roundingMode` | `RoundingMode` | Default: `ROUNDING_MODE.roundHalfUp`. |

```ts
new Decimal('1.235').round(2).toString();                                   // '1.24'
new Decimal('1.235').round(2, Decimal.ROUNDING_MODE.roundDown).toString();  // '1.23'
new Decimal('2.5').round().toString();                                      // '3'
new Decimal('1234.5').round(-2).toString();                                 // '1200'
```

**`abs()`**

Returns the absolute value.

```ts
new Decimal('-1.5').abs().toString(); // '1.5'
```

**`compareTo(value)`**

Compares by numeric value and returns `-1`, `0` or `1`. An empty value is compared as `0`.

```ts
new Decimal(1).compareTo(2);        // -1
new Decimal('1.0').compareTo(1);    // 0
new Decimal('1e2').compareTo(99);   // 1
```

**`eq(value)` / `lt(value)` / `lte(value)` / `gt(value)` / `gte(value)`**

Comparison shorthands for equal, less than, less than or equal, greater than, and greater than or equal.

```ts
new Decimal('1.0').eq(1);    // true
new Decimal(1).lt(2);        // true
new Decimal(2).lte(2);       // true
new Decimal(3).gt(2);        // true
new Decimal(2).gte(3);       // false
```

**`toNumber()`**

Converts to a `number`. Values beyond `Number.MAX_SAFE_INTEGER` or with more digits than a `number` can hold lose precision.

```ts
new Decimal('0.1').add('0.2').toNumber();   // 0.3
new Decimal('9007199254740993').toNumber(); // 9007199254740992
```

**`toFixed(scale, roundingMode?)`**

Rounds to `scale` decimal places and pads with zeros. Never uses exponential notation, and a result of zero has no minus sign.

| Parameter | Type | Description |
| --------- | ---- | ----------- |
| `scale` | `number` | Decimal places. |
| `roundingMode` | `RoundingMode` | Default: `ROUNDING_MODE.roundHalfUp`. |

```ts
new Decimal('1.5').toFixed(2);                                      // '1.50'
new Decimal('1.235').toFixed(2);                                    // '1.24'
new Decimal('1.225').toFixed(2, Decimal.ROUNDING_MODE.roundHalfEven); // '1.22'
new Decimal('-0.001').toFixed(2);                                   // '0.00'
```

**`toString()`**

Returns all digits as a plain decimal string. Never uses exponential notation.

```ts
new Decimal('1.500').toString();  // '1.5'
new Decimal(1e21).toString();     // '1000000000000000000000'
new Decimal(1e-7).toString();     // '0.0000001'
```
