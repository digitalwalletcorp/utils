#### StringUtil

General string manipulation utilities.

```ts
import { StringUtil } from '@digitalwalletcorp/utils';

StringUtil.trim('  abc ');                                   // 'abc'
StringUtil.capitalize('hello world');                        // 'Hello world'
StringUtil.messageFormat('{0} has {1} items.', ['Taro', 3]); // 'Taro has 3 items.'
StringUtil.buildUrl({ base: 'https://example.com', segments: ['users', 123], query: { q: 'a b' } });
// 'https://example.com/users/123?q=a+b'
```

##### 📝 Types

| Type | Definition | Description |
| ---- | ---------- | ----------- |
| `QueryValue` | `string \| number \| boolean \| undefined` | A single query parameter value. |
| `QueryObject` | `Record<string, QueryValue \| QueryValue[]>` | Query parameters as key-value pairs. Use an array to repeat a key. |

##### 📚 API Reference

**`trim(str)`**

Removes leading and trailing whitespace.
`null`, `undefined` and `''` are returned as is, so optional values can be passed without a guard.

```ts
StringUtil.trim('  abc \t\n'); // 'abc'
StringUtil.trim('');          // ''
```

**`capitalize(str)`**

Converts the first letter of a string to uppercase.
A string that does not start with a letter is returned unchanged.

```ts
StringUtil.capitalize('hello world'); // 'Hello world'
StringUtil.capitalize('123abc');      // '123abc'
```

> Only ASCII letters (`a`-`z`) are converted.
> Accented letters such as `é` are left as is.

**`messageFormat(str, replacements?)`**

Replaces `{0}`, `{1}`, ... with the value at the same index of `replacements`.
Values can be strings, numbers, booleans or symbols.
Every occurrence of a placeholder is replaced. A placeholder with no matching value is left as is.

```ts
StringUtil.messageFormat('{0} has {1} items. {0}!', ['Taro', 3]); // 'Taro has 3 items. Taro!'
StringUtil.messageFormat('{0} {1}', ['a']);                      // 'a {1}'
```

**`buildUrl(options)`**

Builds a URL from a base, path segments and a query.
Slashes between the parts are normalized, so leading and trailing slashes do not need to be managed by the caller.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `base` | `string` | A URL with protocol, such as `https://example.com`. Omit it to build a path only. |
| `segments` | `(string \| number)[]` | Path segments. Extra slashes are removed. |
| `query` | `string \| QueryObject` | Query parameters. An object is URL-encoded (arrays repeat the key, `undefined` values are skipped). A string is appended as is, without encoding. |

```ts
StringUtil.buildUrl({ base: 'https://example.com/', segments: ['/api/', 'users', 123] });
// 'https://example.com/api/users/123'

StringUtil.buildUrl({ segments: ['/search'], query: { q: 'a b', tag: ['x', 'y'], skip: undefined } });
// '/search?q=a+b&tag=x&tag=y'

StringUtil.buildUrl({ base: 'https://example.com', query: 'a=1&b=x y' });
// 'https://example.com?a=1&b=x y'
```

> Unlike the `URL` constructor, a segment starting with `/` does not reset the path.
> `buildUrl({ base: 'https://example.com/api', segments: ['/users'] })` returns `'https://example.com/api/users'`.
>
> Without `base`, a leading `/` on the first segment is kept.
> Write `['/search']` for an absolute path and `['search']` for a relative one.
