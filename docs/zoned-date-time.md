#### ZonedDateTime

Immutable date and time with its own time zone, for multi-step date calculations.

```ts
import { ZonedDateTime } from '@digitalwalletcorp/utils';

const dueDate = ZonedDateTime.parse('2026-01-31', { inputTimezone: 'Asia/Tokyo' })!
  .plus({ months: 1 })
  .endOf('month');
dueDate.format('yyyy/MM/dd HH:mm'); // '2026/02/28 23:59'
dueDate.weekday;                    // 6 (Saturday)
dueDate.toISO();                    // '2026-02-28T23:59:59.999+09:00'
```

> 💡 **Choosing Between ZonedDateTime and DateUtil**
> * Use `ZonedDateTime` when a value goes through several calculations, when you keep a date and time in a variable or state, or when you need parts such as the weekday or the number of days in the month.
> * Use `DateUtil` for single-step parsing, formatting and comparison. `DateUtil` functions also accept a `ZonedDateTime`.

* **Time zones:** Each instance has its own IANA time zone (default `'UTC'`). `startOf`, `endOf`, `set`, `diff` and the getters work in that time zone.
* **Invalid values:** `ZonedDateTime.parse` returns `null` instead of creating an invalid instance.
* **Error handling:** Throws a `RangeError` if an unknown time zone name is provided, or if `set` receives a value out of range.

##### 📝 Types

| Type | Definition | Description |
| ---- | ---------- | ----------- |
| `DateInput` | `string \| Date \| number \| ZonedDateTime \| null \| undefined` | A value that can be interpreted as a date and time. |
| `DateUnit` | `'year' \| 'quarter' \| 'month' \| 'week' \| 'day' \| 'hour' \| 'minute' \| 'second' \| 'millisecond'` | A unit for `startOf` / `endOf`. |
| `TimeUnit` | `'milliseconds' \| 'seconds' \| 'minutes' \| 'hours' \| 'days' \| 'weeks' \| 'months' \| 'quarters' \| 'years'` | A unit for `diff`. |
| `Duration` | `{ years?: number; quarters?: number; months?: number; weeks?: number; days?: number; hours?: number; minutes?: number; seconds?: number; milliseconds?: number; }` | An amount of time to add. Negative values subtract. |
| `ZonedDateTimeFields` | `{ year?: number; month?: number; day?: number; hour?: number; minute?: number; second?: number; millisecond?: number; }` | Parts to change with `set`. `month` is 1–12. |
| `ZonedDateTimeFormatOptions` | `{ locale?: string; }` | Options for `format`. |

##### 📅 Out-of-range values and month ends

| Operation | Example | Result |
| --------- | ------- | ------ |
| `ZonedDateTime.parse` with a value out of range | `'2026-12-32'`, `'2026-11-31'`, `'2026-01-01T25:00'` | `null` |
| `set` with only `year` or `month`, when the day exists in that month | January 28 with `{ month: 2 }` | February 28 |
| `set` with only `year` or `month`, when the day does not exist in that month | December 31 with `{ month: 11 }` / 2024-02-29 with `{ year: 2025 }` | November 30 / 2025-02-28 |
| `set` with a value out of range or a non-integer | `{ day: 32 }`, `{ day: 31 }` in November, `{ month: 2, day: 30 }`, `{ month: 13 }`, `{ hour: 25 }` | Throws a `RangeError` |
| `plus` / `minus` in months or years | January 31 + 1 month / 2024-02-29 + 1 year | February 28 (29 in a leap year) / 2025-02-28 |
| `plus` / `minus` in other units | November 30 + 1 day / 23:00 + 2 hours | December 1 / 01:00 the next day |
| `set` to a time skipped by a daylight saving time change | `{ hour: 2, minute: 30 }` on 2026-03-08 in `'America/New_York'` | 03:30 |

##### 📚 API Reference

**`ZonedDateTime.now(timezone?)`**

Returns the current time in the given time zone (default `'UTC'`).

```ts
ZonedDateTime.now().timezone;             // 'UTC'
ZonedDateTime.now('Asia/Tokyo').timezone; // 'Asia/Tokyo'
```

**`ZonedDateTime.parse(value, options?)`**

Interprets a value as a date and time. Accepts the same values and options as `DateUtil.parseDate`.
The result has the time zone given by `inputTimezone` (default `'UTC'`).
When a `ZonedDateTime` is passed without `inputTimezone`, its time zone is kept.
Returns `null` when the value is `null`, `undefined`, `''`, or an invalid date.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `inputFormat` | `string \| string[]` | Format of the input string. Formats in an array are tried in order. Falls back to ISO 8601 when none matches. |
| `inputTimezone` | `string` | Time zone of an input that carries no offset. Default: `'UTC'`. An offset in the input takes precedence. |
| `duration` | `Duration` | Amount of time to add after parsing. Applied before `startOf` / `endOf`. |
| `startOf` | `DateUnit` | Moves to the start of the unit in `inputTimezone` (e.g. `'month'` gives the 1st at 00:00:00.000). |
| `endOf` | `DateUnit` | Moves to the end of the unit in `inputTimezone` (e.g. `'month'` gives the last day at 23:59:59.999). |
| `locale` | `string` | Locale for month and weekday names in `inputFormat`. Default: `'en-US'`. |

```ts
ZonedDateTime.parse('2026-01-02T03:04:05Z')?.toISO();                                        // '2026-01-02T03:04:05.000Z'
ZonedDateTime.parse('2026/01/02 12:00', { inputFormat: 'yyyy/MM/dd HH:mm', inputTimezone: 'Asia/Tokyo' })?.toISO(); // '2026-01-02T12:00:00.000+09:00'
ZonedDateTime.parse('January 2, 2026', { inputFormat: 'LLLL d, yyyy' })?.toISO();            // '2026-01-02T00:00:00.000Z'
ZonedDateTime.parse('2026-02-30');                                                           // null
```

**`year` / `month` / `day` / `hour` / `minute` / `second` / `millisecond` / `weekday` / `daysInMonth` / `isInDST` / `timezone`**

Read-only parts of the date and time in its own time zone.
`month` is 1–12. `weekday` is 1 for Monday through 7 for Sunday.
`isInDST` is `true` while daylight saving time is in effect.

```ts
const d = ZonedDateTime.parse('2026-02-14T15:30:00', { inputTimezone: 'Asia/Tokyo' })!;
d.year;        // 2026
d.month;       // 2
d.day;         // 14
d.hour;        // 15
d.weekday;     // 6
d.daysInMonth; // 28
d.isInDST;     // false
d.timezone;    // 'Asia/Tokyo'
```

**`plus(duration)` / `minus(duration)`**

Returns the result of adding or subtracting a `Duration`.
Adding months keeps the day when possible and otherwise uses the last day of the month.

```ts
const d = ZonedDateTime.parse('2026-01-31T10:00:00Z')!;
d.plus({ days: 1 }).toISO();   // '2026-02-01T10:00:00.000Z'
d.plus({ months: 1 }).toISO(); // '2026-02-28T10:00:00.000Z'
d.minus({ hours: 12 }).toISO(); // '2026-01-30T22:00:00.000Z'
```

**`startOf(unit)` / `endOf(unit)`**

Moves to the start or end of a `DateUnit`. Weeks start on Monday.

```ts
const d = ZonedDateTime.parse('2026-01-15T10:00:00', { inputTimezone: 'Asia/Tokyo' })!;
d.startOf('month').toISO(); // '2026-01-01T00:00:00.000+09:00'
d.endOf('month').toISO();   // '2026-01-31T23:59:59.999+09:00'
d.startOf('week').toISO();  // '2026-01-12T00:00:00.000+09:00'
```

**`set(fields)`**

Returns the result of changing the given parts.
When only `year` or `month` is changed and the day does not exist in that month, the last day of the month is used.
Otherwise, a value that is out of range for the resulting date (e.g. `day: 30` in February) or a non-integer throws a `RangeError`.

```ts
const d = ZonedDateTime.parse('2026-01-31T10:00:00Z')!;
d.set({ day: 15 }).toISO();                     // '2026-01-15T10:00:00.000Z'
d.set({ hour: 0, minute: 0 }).toISO();          // '2026-01-31T00:00:00.000Z'
d.set({ month: 2 }).toISO();                    // '2026-02-28T10:00:00.000Z'
d.set({ month: 2, day: 30 });                   // throws RangeError
```

**`setZone(timezone)`**

Returns the same point in time in another time zone.

```ts
const d = ZonedDateTime.parse('2026-01-02T00:00:00Z')!;
d.setZone('Asia/Tokyo').toISO(); // '2026-01-02T09:00:00.000+09:00'
d.setZone('Asia/Tokyo').eq(d);   // true
```

**`diff(other, unit)`**

Returns `this − other` in the given `TimeUnit`.
Both values are first truncated to the start of the unit in this instance's time zone, so the result counts calendar units and ignores the time of day.
For example, the difference in `'days'` between `2026-01-02T01:00` and `2026-01-01T23:00` is `1`, although they are only two hours apart.

```ts
const d1 = ZonedDateTime.parse('2026-01-02T01:00:00Z')!;
const d2 = ZonedDateTime.parse('2026-01-01T23:00:00Z')!;
d1.diff(d2, 'days');   // 1
d1.diff(d2, 'hours');  // 2
d2.diff(d1, 'days');   // -1
```

**`compareTo(other)`**

Compares two points in time and returns `-1`, `0` or `1`. The time zone does not affect the result.

```ts
const d1 = ZonedDateTime.parse('2026-01-02T00:00:00Z')!;
const d2 = ZonedDateTime.parse('2026-01-02T09:00:00', { inputTimezone: 'Asia/Tokyo' })!;
d1.compareTo(d2);                      // 0
d1.compareTo(d1.plus({ seconds: 1 })); // -1
```

**`eq(other)` / `lt(other)` / `lte(other)` / `gt(other)` / `gte(other)`**

Comparison shorthands for equal, less than, less than or equal, greater than, and greater than or equal.
The operators `<`, `>`, `<=` and `>=` also compare two points in time.
`==` and `===` compare object identity, so use `eq` to check whether two values are the same point in time.

```ts
const d = ZonedDateTime.parse('2026-01-02T00:00:00Z')!;
d.eq(d.setZone('Asia/Tokyo'));   // true
d.lt(d.plus({ days: 1 }));       // true
d.gte(d.plus({ days: 1 }));      // false
d < d.plus({ days: 1 });         // true
d === d.setZone('Asia/Tokyo');   // false
```

**`format(outputFormat, options?)`**

Formats the value in its own time zone. See [Format tokens](https://github.com/digitalwalletcorp/utils/blob/main/docs/date-util.md) of `DateUtil`.
Month and weekday names are in English unless `locale` is given.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `locale` | `string` | Locale for month and weekday names. Default: `'en-US'`. |

```ts
const d = ZonedDateTime.parse('2026-01-02T09:05:00', { inputTimezone: 'Asia/Tokyo' })!;
d.format('yyyy/MM/dd HH:mm ZZ');          // '2026/01/02 09:05 +09:00'
d.format('MMM d (EEE)');                  // 'Jan 2 (Fri)'
d.format('MMMM', { locale: 'fr' });       // 'janvier'
```

**`toISO()` / `toString()` / `toDate()` / `toMillis()` / `valueOf()`**

`toISO` and `toString` return an ISO 8601 string in its own time zone.
`toDate` returns a `Date`, and `toMillis` and `valueOf` return milliseconds since the Unix epoch.
When a value is joined to a string with `+` or a template literal, the ISO 8601 string is used.

```ts
const d = ZonedDateTime.parse('2026-01-02T09:00:00', { inputTimezone: 'Asia/Tokyo' })!;
d.toISO();    // '2026-01-02T09:00:00.000+09:00'
d.toDate();   // Date (2026-01-02T00:00:00.000Z)
d.toMillis(); // 1767312000000
`${d}`;       // '2026-01-02T09:00:00.000+09:00'
```
