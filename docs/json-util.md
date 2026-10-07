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

##### 📚 API Reference

**`parse(source)`**

Parses a JSON string.
An integer written with 16 or more characters, including a leading minus sign, is returned as a string with its original digits; any other number is returned as a `number`.
As a result, the same property can be a `number` or a `string` depending on the magnitude of its value.
Throws a `SyntaxError` for invalid JSON, like `JSON.parse`.

```ts
JsonUtil.parse('{"id":9223372036854775807,"count":3}'); // { id: '9223372036854775807', count: 3 }
JsonUtil.parse('{"a":999999999999999,"b":1000000000000000}'); // { a: 999999999999999, b: '1000000000000000' }
JsonUtil.parse('[1.5, "text", null]');                   // [1.5, 'text', null]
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

**`formatJsonString(value)`**

Formats a value as indented JSON (two spaces).
A string that holds a JSON object or array is parsed first, and this also applies to string properties inside the value, so nested JSON stored as text becomes readable.
Any other string, number, boolean, `null` or `undefined` is returned as is.

```ts
JsonUtil.formatJsonString({ a: 1, b: { c: true } });
// '{\n  "a": 1,\n  "b": {\n    "c": true\n  }\n}'

JsonUtil.formatJsonString('{"a":1}');                       // '{\n  "a": 1\n}'
JsonUtil.formatJsonString({ payload: '{"id":1,"tags":["x"]}' });
// '{\n  "payload": {\n    "id": 1,\n    "tags": [\n      "x"\n    ]\n  }\n}'

JsonUtil.formatJsonString('plain text');                    // 'plain text'
JsonUtil.formatJsonString(100);                             // 100
JsonUtil.formatJsonString(null);                            // null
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
