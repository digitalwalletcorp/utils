#### DateUtil

Date and time parsing, formatting and comparison with explicit time zones.

```ts
import { DateUtil } from '@digitalwalletcorp/utils';

DateUtil.formatDate('2026-01-02T03:04:05Z', { outputFormat: 'yyyy/MM/dd HH:mm', outputTimezone: 'Asia/Tokyo' }); // '2026/01/02 12:04'
DateUtil.parseDate('20260102', { inputTimezone: 'Asia/Tokyo' }); // Date (2026-01-01T15:00:00.000Z)
DateUtil.isBefore('2026-01-01', '2026-01-02');                   // true
DateUtil.diff('2026-03-01', '2026-01-01', 'months');             // 2
```

* **Functions:** Provides date parsing, formatting, comparison, and timezone conversions.
* **Input:** Accepts `DateInput` (ISO 8601 string, formatted string, `Date`, Unix timestamp in ms, or [`ZonedDateTime`](https://github.com/digitalwalletcorp/utils/blob/main/docs/zoned-date-time.md)).
* **Timezones:** Uses IANA names (e.g. `'Asia/Tokyo'`), defaulting to `'UTC'`.
* **Error handling:** Throws a `RangeError` if an unknown timezone name is provided.

##### 📝 Types

| Type | Definition | Description |
| ---- | ---------- | ----------- |
| `DateInput` | `string \| Date \| number \| ZonedDateTime \| null \| undefined` | A value that can be interpreted as a date and time. |
| `DateUnit` | `'year' \| 'quarter' \| 'month' \| 'week' \| 'day' \| 'hour' \| 'minute' \| 'second' \| 'millisecond'` | A unit for `startOf` / `endOf`. |
| `TimeUnit` | `'milliseconds' \| 'seconds' \| 'minutes' \| 'hours' \| 'days' \| 'weeks' \| 'months' \| 'quarters' \| 'years'` | A unit for `diff`. |
| `Duration` | `{ years?: number; quarters?: number; months?: number; weeks?: number; days?: number; hours?: number; minutes?: number; seconds?: number; milliseconds?: number; }` | An amount of time to add. Negative values subtract. |
| `TimezoneAbbreviation` | `{ standard: string; daylight?: string; }` | Abbreviations for standard time and daylight saving time. |
| `TimezoneAbbreviations` | `Record<string, TimezoneAbbreviation>` | Abbreviations keyed by IANA time zone name. |
| `TimezoneAbbrOptions` | `{ at?: Date; abbreviations?: TimezoneAbbreviations; }` | Options for `getTimezoneAbbr` / `applyTimezoneAbbr`. |

##### 🔤 Format tokens

`inputFormat` and `outputFormat` use Unicode date format patterns. Literal text is enclosed in single quotes.

| Token | Output | Token | Output |
| ----- | ------ | ----- | ------ |
| `yyyy` | `2026` | `HH` | `09` (00–23) |
| `MM` / `M` | `01` / `1` | `mm` | `05` |
| `dd` / `d` | `02` / `2` | `ss` | `07` |
| `MMM` | `Jan` | `SSS` | `123` |
| `EEE` | `Fri` | `ZZ` | `+09:00` |
| `'T'` | `T` | `ZZZZ` | `GMT+9` |

Month and weekday names are in English unless `locale` is given.

```ts
DateUtil.formatDate('2026-01-02T00:05:07.123Z', { outputFormat: `yyyy-MM-dd'T'HH:mm:ss.SSSZZ`, outputTimezone: 'Asia/Tokyo' });
// '2026-01-02T09:05:07.123+09:00'
DateUtil.formatDate('2026-01-02', { outputFormat: 'MMMM', locale: 'fr' });
// 'janvier'
```

##### 📚 API Reference

**`parseDate(value, options?)`**

Interprets a value as a date and time and returns a `Date`.
Returns `null` when the value is `null`, `undefined`, `''`, or an invalid date (e.g. `'abc'`, `'2026-02-30'`).
A `ZonedDateTime` is handled in its own time zone unless `inputTimezone` is given.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `inputFormat` | `string \| string[]` | Format of the input string. Formats in an array are tried in order. Falls back to ISO 8601 when none matches. |
| `inputTimezone` | `string` | Time zone of an input that carries no offset. Default: `'UTC'`. An offset in the input takes precedence. |
| `duration` | `Duration` | Amount of time to add after parsing. Applied before `startOf` / `endOf`. |
| `startOf` | `DateUnit` | Moves to the start of the unit in `inputTimezone` (e.g. `'month'` gives the 1st at 00:00:00.000). |
| `endOf` | `DateUnit` | Moves to the end of the unit in `inputTimezone` (e.g. `'month'` gives the last day at 23:59:59.999). |
| `locale` | `string` | Locale for month and weekday names in `inputFormat` and `outputFormat`. Default: `'en-US'`. |

```ts
DateUtil.parseDate('2026-01-02T03:04:05Z');                                              // Date (2026-01-02T03:04:05.000Z)
DateUtil.parseDate('2026/01/02 12:00', { inputFormat: 'yyyy/MM/dd HH:mm', inputTimezone: 'Asia/Tokyo' }); // Date (2026-01-02T03:00:00.000Z)
DateUtil.parseDate('20260131', { duration: { months: 1 }, endOf: 'month' });             // Date (2026-02-28T23:59:59.999Z)
DateUtil.parseDate('2026-02-30');                                                        // null
```

**`formatDate(value, options?)`** / **`formatDate(options)`**

Interprets a value as a date and time and formats it in `outputTimezone`.
Returns `''` when the value is `null`, `undefined` or `''`.
Pass only the options to format the current time.
Accepts all options of `parseDate` plus the following.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `outputFormat` | `string` | Output format. Default: ISO 8601 with milliseconds and offset. |
| `outputTimezone` | `string` | Time zone used for the output. Default: `'UTC'`. |
| `invalidText` | `string` | Text returned when the value cannot be interpreted. Default: `'Invalid Date'`. |

```ts
DateUtil.formatDate('2026-01-02T03:04:05Z');                                             // '2026-01-02T03:04:05.000Z'
DateUtil.formatDate('2026-01-02T03:04:05Z', { outputTimezone: 'Asia/Tokyo' });           // '2026-01-02T12:04:05.000+09:00'
DateUtil.formatDate('20260102', { inputFormat: 'yyyyMMdd', outputFormat: 'yyyy-MM-dd' }); // '2026-01-02'
DateUtil.formatDate(new Date(0), { outputFormat: 'yyyy/MM/dd HH:mm:ss' });                // '1970/01/01 00:00:00'
DateUtil.formatDate('abc');                                                                // 'Invalid Date'
DateUtil.formatDate('abc', { invalidText: '-' });                                          // '-'
DateUtil.formatDate(null);                                                                 // ''
DateUtil.formatDate({ outputFormat: 'yyyy-MM-dd HH:mm:ssZZ', outputTimezone: 'Asia/Tokyo' });  // current time in Tokyo, e.g. '2026-01-02 12:04:05+09:00'
```

**`isValid(value, options?)`**

Checks whether a value can be interpreted as a date and time. Accepts the options of `parseDate`.

```ts
DateUtil.isValid('2026-01-02');                              // true
DateUtil.isValid('20260102', { inputFormat: 'yyyyMMdd' });   // true
DateUtil.isValid('2026-13-01');                              // false
DateUtil.isValid('');                                        // false
```

**`isSame(date1, date2, options?)` / `isBefore(date1, date2, options?)` / `isSameOrBefore(date1, date2, options?)` / `isAfter(date1, date2, options?)` / `isSameOrAfter(date1, date2, options?)`**

Compares two values as points in time. The options of `parseDate` are applied to both values.
Returns `false` when either value cannot be interpreted.

```ts
DateUtil.isSame('2026-01-02T00:00:00Z', '2026-01-02T09:00:00+09:00'); // true
DateUtil.isBefore('2026-01-01', '2026-01-02');                        // true
DateUtil.isSameOrAfter('2026-01-02', '2026-01-02');                   // true
DateUtil.isAfter('20260102', '20260101', { inputFormat: 'yyyyMMdd' }); // true
DateUtil.isBefore('abc', '2026-01-02');                               // false
```

**`isPastDate(value, options?)` / `isPastDateTime(value, options?)`**

`isPastDate` checks whether the value is a day before today in `inputTimezone`; the time of day is ignored.
`isPastDateTime` checks whether the value is before the current time.
Both return `false` when the value cannot be interpreted.

```ts
DateUtil.isPastDate('2000-01-01');                            // true
DateUtil.isPastDate('2100-01-01');                            // false
DateUtil.isPastDateTime(Date.now() - 1000);                   // true
DateUtil.isPastDate('20000101', { inputTimezone: 'Asia/Tokyo' }); // true
```

**`diff(date1, date2, unit, options?)`**

Returns `date1 − date2` in the given unit. The options of `parseDate` are applied to both values.
Both values are first truncated to the start of the unit in `inputTimezone`, so the result counts calendar units and ignores the time of day.
For example, `diff('2026-01-02T01:00', '2026-01-01T23:00', 'days')` returns `1` although the two values are only two hours apart.
Returns `NaN` when either value cannot be interpreted.

```ts
DateUtil.diff('2026-01-02', '2026-01-01', 'days');                              // 1
DateUtil.diff('2026-01-01', '2026-03-01', 'months');                            // -2
DateUtil.diff('2026-01-01T23:00:00Z', '2026-01-02T01:00:00Z', 'days');          // -1
DateUtil.diff('2026-01-01T23:00:00Z', '2026-01-02T01:00:00Z', 'hours');         // -2
DateUtil.diff('2026-01-01T14:00:00Z', '2026-01-01T16:00:00Z', 'days', { inputTimezone: 'Asia/Tokyo' }); // -1
DateUtil.diff('abc', '2026-01-01', 'days');                                     // NaN
```

**`currentTimestamp(timezone?)`**

Returns the current time as an ISO 8601 string in the given time zone (default `'UTC'`).

```ts
DateUtil.currentTimestamp();             // '2026-01-02T03:04:05.123+00:00'
DateUtil.currentTimestamp('Asia/Tokyo'); // '2026-01-02T12:04:05.123+09:00'
```

**`convertExcelDateSerialToUnixTimeSerial(excelDateSerial, options?)`**

Converts an Excel date serial number to milliseconds since the Unix epoch.
Excel serial numbers carry no time zone, so the value is read as UTC unless `offset` is given.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `offset` | `number` | Hours from UTC of the time zone the serial number was written in (e.g. `9` for Japan). |

```ts
DateUtil.convertExcelDateSerialToUnixTimeSerial(45200);                 // 1696118400000 (2023-10-01T00:00:00Z)
DateUtil.convertExcelDateSerialToUnixTimeSerial(45200, { offset: 9 });  // 1696086000000 (2023-10-01T00:00:00+09:00)
```

**`isInDST(timezone, at?)`**

Returns whether daylight saving time is in effect in a time zone at a point in time.
`at` accepts the same values as `parseDate`. When it is omitted, the current time is used.
Returns `false` when `at` cannot be interpreted. An unknown time zone throws a `RangeError`.

```ts
DateUtil.isInDST('America/New_York', '2026-01-15T00:00:00Z'); // false
DateUtil.isInDST('America/New_York', '2026-07-15T00:00:00Z'); // true
DateUtil.isInDST('Asia/Tokyo');                                // false
```

**`getTimezoneAbbr(timezone, options?)` / `applyTimezoneAbbr(text, timezone, options?)`**

`getTimezoneAbbr` returns the abbreviation of a time zone, such as `'JST'` or `'EST'`. During daylight saving time the daylight abbreviation is returned (`'EDT'`).
`applyTimezoneAbbr` replaces `GMT+9`-style offsets in a formatted string with the abbreviation.
Abbreviations come from a built-in table of common time zones. Unknown zones return `null` (`getTimezoneAbbr`) or leave the text unchanged (`applyTimezoneAbbr`).
Abbreviations are not unique worldwide (`CST` is used in both the US and China); the table reflects the convention of this library. Add or override entries with `abbreviations`.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `at` | `Date` | Point in time used to decide whether daylight saving time is in effect. Default: now. |
| `abbreviations` | `TimezoneAbbreviations` | Entries merged over the built-in table. |

```ts
DateUtil.getTimezoneAbbr('Asia/Tokyo');                                               // 'JST'
DateUtil.getTimezoneAbbr('America/New_York', { at: new Date('2026-01-15T00:00:00Z') }); // 'EST'
DateUtil.getTimezoneAbbr('America/New_York', { at: new Date('2026-07-15T00:00:00Z') }); // 'EDT'
DateUtil.getTimezoneAbbr('Africa/Nairobi');                                           // null
DateUtil.getTimezoneAbbr('Africa/Nairobi', { abbreviations: { 'Africa/Nairobi': { standard: 'EAT' } } }); // 'EAT'

const text = DateUtil.formatDate('2026-01-02T00:00:00Z', { outputTimezone: 'Asia/Tokyo', outputFormat: 'yyyy-MM-dd HH:mm ZZZZ' });
// '2026-01-02 09:00 GMT+9'
DateUtil.applyTimezoneAbbr(text, 'Asia/Tokyo'); // '2026-01-02 09:00 JST'
```
