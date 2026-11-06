#### JsonUtil

JSON parsing and serialization that keeps large integers intact.

```ts
import { JsonUtil } from '@digitalwalletcorp/utils';

JsonUtil.parse('{"id":9223372036854775807,"count":3}'); // { id: '9223372036854775807', count: 3 }
JsonUtil.stringify({ id: 123n, ok: true });             // '{"id":"123","ok":true}'
JsonUtil.isJsonString('{"a":1}');                       // true
```

A JavaScript `number` cannot represent integers beyond 2^53 exactly, so `JSON.parse` silently rounds values such as 64-bit IDs.
`JsonUtil.parse` keeps such integers as strings, and `JsonUtil.stringify` writes `bigint` values as strings, so the digits survive a round trip.

##### 📝 Types

| Type | Definition | Description |
| ---- | ---------- | ----------- |
| `JsonReviverContext` | `{ source?: string; }` | The third argument passed to the `reviver` of `parse`. `source` is the primitive value as written in the JSON text. |

##### 📚 API Reference

**`parse(source, reviver?)`**

Parses a JSON string.
An integer outside the range of `Number.MIN_SAFE_INTEGER` to `Number.MAX_SAFE_INTEGER` is returned as a string with its original digits; any other number is returned as a `number`.
As a result, the same property can be a `number` or a `string` depending on the magnitude of its value.
Throws a `SyntaxError` for invalid JSON, like `JSON.parse`.

```ts
JsonUtil.parse('{"id":9223372036854775807,"count":3}'); // { id: '9223372036854775807', count: 3 }
JsonUtil.parse('{"a":9007199254740991,"b":9007199254740992}'); // { a: 9007199254740991, b: '9007199254740992' }
JsonUtil.parse('[1.5, "text", null]');                   // [1.5, 'text', null]
```

`reviver` works as in `JSON.parse` and receives each value after the conversion above.
Its third argument, `context.source`, holds the value as written in the JSON text.
For example, to keep every integer of 16 or more digits as a string:

```ts
JsonUtil.parse('{"a":9007199254740991,"b":1}', (key, value, context) => {
  const literal = context?.source;
  return typeof value === 'number' && literal && 15 < literal.length ? literal : value;
});
// { a: '9007199254740991', b: 1 }
```

**`stringify(value, replacer?, space?, options?)`**

Serializes a value to a JSON string. `replacer` and `space` work as in `JSON.stringify`.
`bigint` values are written as strings. A circular reference throws a `TypeError` unless `circular` is set.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `circular` | `'replace'` | Replaces a circular reference with `"[Circular]"` instead of throwing. Only references that point back to an ancestor are replaced; an object referenced from several places is serialized each time. |

```ts
JsonUtil.stringify({ id: 9223372036854775807n, items: [1, 2] }); // '{"id":"9223372036854775807","items":[1,2]}'
JsonUtil.stringify({ a: 1, b: 2 }, null, 2);                     // '{\n  "a": 1,\n  "b": 2\n}'
JsonUtil.stringify({ a: 1, secret: 'x' }, (key, value) => key === 'secret' ? undefined : value); // '{"a":1}'

const node = { name: 'root', children: [] };
node.children.push(node);
JsonUtil.stringify(node, undefined, undefined, { circular: 'replace' }); // '{"name":"root","children":["[Circular]"]}'

const shared = { x: 1 };
JsonUtil.stringify({ a: shared, b: shared }, undefined, undefined, { circular: 'replace' }); // '{"a":{"x":1},"b":{"x":1}}'
```

**`formatJsonString(value, options?)`**

Formats a value as a human-readable JSON string, optimized for **UI display and logging**.
A string that holds a JSON object or array is recursively parsed and expanded, making nested JSON stored as text easily readable. A circular reference is replaced with `'[Circular]'`.

> ⚠️ **Note:** Because embedded JSON strings are unwrapped, this output is **irreversible (non-round-trippable)** and not intended for exact data reconstruction.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `spaces` | `number` | Number of spaces per indentation level. `0` produces a single line. Default: `2`. |
| `newline` | `string` | Line break string. Default: `'\n'`. |
| `maxDepth` | `number` | Nesting depth to expand, counting the root as `0`. Objects and arrays deeper than this are replaced with `"[Object]"` or `"[Array]"`. Unlimited if omitted. |
| `maxStringLength` | `number` | Maximum length of each string value. Longer strings are cut and end with `...`. Unlimited if omitted. |
| `sort` | `boolean` | Sorts object keys in ascending order. Default: `false`. |

```ts
// Formats object structures with 2-space indentation
JsonUtil.formatJsonString({ a: 1, b: { c: true } });
/*
{
  "a": 1,
  "b": {
    "c": true
  }
}
*/

// Recursively expands embedded JSON strings for log/UI readability
JsonUtil.formatJsonString({ payload: '{"id":1,"tags":["x"]}' });
/*
{
  "payload": {
    "id": 1,
    "tags": [
      "x"
    ]
  }
}
*/

// String values keep their line breaks and quotes
JsonUtil.formatJsonString({ text: 'line1\nline2', quote: 'say "hi"' });
/*
{
  "text": "line1
line2",
  "quote": "say "hi""
}
*/

JsonUtil.formatJsonString('plain text'); // 'plain text'
JsonUtil.formatJsonString(100);          // 100
JsonUtil.formatJsonString(null);         // null

// Options: single-line output with sorted keys and string truncation
JsonUtil.formatJsonString({ b: 1, a: { d: 'abcdefghij', c: [1] } }, { spaces: 0, sort: true, maxStringLength: 5 });
// '{"a":{"c":[1],"d":"abcde..."},"b":1}'

// Options: maxDepth limit
JsonUtil.formatJsonString({ a: { b: { c: 1 } } }, { maxDepth: 1 });
/*
{
  "a": {
    "b": "[Object]"
  }
}
*/

// Circular Reference
const node = { name: 'root', children: [] };
node.children.push(node);
JsonUtil.formatJsonString(node, { spaces: 0 });             // '{"name":"root","children":["[Circular]"]}'
```

**`isJsonString(value)`**

Checks whether a value is a string that holds a JSON object or array.
Strings that hold other JSON values, such as `'100'` or `'"text"'`, return `false`.

```ts
JsonUtil.isJsonString('{"a":1}');   // true
JsonUtil.isJsonString('[1, 2]');    // true
JsonUtil.isJsonString('100');       // false
JsonUtil.isJsonString('{a:1}');     // false
JsonUtil.isJsonString({ a: 1 });    // false
```
