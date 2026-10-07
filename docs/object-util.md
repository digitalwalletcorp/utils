#### ObjectUtil

Deep cloning, merging and inspection of objects.

```ts
import { ObjectUtil } from '@digitalwalletcorp/utils';

ObjectUtil.cloneMerge({ a: 1, b: { c: 2 } }, { b: { d: 3 } });   // { a: 1, b: { c: 2, d: 3 } }
ObjectUtil.getValue({ a: { list: [10, 20] } }, 'a.list[1]');    // 20
ObjectUtil.distinct([1, '1', 2, 1]);                             // [1, 2]
ObjectUtil.toString({ a: 'x', b: [1] });                         // '{\n  "a": "x",\n  "b": [\n    1\n  ]\n}'
```

##### 📝 Types

| Type | Definition | Description |
| ---- | ---------- | ----------- |
| `Constructor<T>` | `new (...args: any[]) => T` | A class constructor for `create`. |
| `MergeOptions` | `{ arrays?: 'replace' \| 'concat' \| 'indexMerge'; }` | Options for the merge functions. |

##### 📚 API Reference

**`create(creator, ...args)`**

Creates an instance of a class with the given constructor arguments.

```ts
class Point {
  constructor(public x: number, public y: number) {}
}

ObjectUtil.create(Point, 1, 2); // Point { x: 1, y: 2 }
```

**`appendObjectHierarchy(obj, ...keys, value)`**

Sets a value at a nested path, creating intermediate objects as needed. A primitive on the path is replaced by a new object.
When the target already holds an array, the value is appended instead of replacing it; an array value appends its elements.

```ts
const obj = {};
ObjectUtil.appendObjectHierarchy(obj, 'a', 'b', 'c', 100); // obj: { a: { b: { c: 100 } } }
ObjectUtil.appendObjectHierarchy(obj, 'a', 'b', 'd', [1]); // obj: { a: { b: { c: 100, d: [1] } } }
ObjectUtil.appendObjectHierarchy(obj, 'a', 'b', 'd', [2]); // obj: { a: { b: { c: 100, d: [1, 2] } } }
```

**`getValue(obj, key)`**

Reads a value at a dot-separated path. Array elements are addressed with `[index]`.
Returns `undefined` when any part of the path is missing or `obj` is `null` / `undefined`.

```ts
const obj = { a: { b: { c: 'ccc', list: [1, 2, 3] } } };

ObjectUtil.getValue(obj, 'a.b.c');       // 'ccc'
ObjectUtil.getValue(obj, 'a.b.list[1]'); // 2
ObjectUtil.getValue(obj, 'a.x.y');       // undefined
ObjectUtil.getValue(null, 'a');          // undefined
```

**`cloneObject(value)`**

Returns a deep copy of a value.
Primitives and functions are returned as is. `Date`, `RegExp`, `Map`, `Set`, arrays, `ArrayBuffer` and typed arrays are copied.
Plain objects and class instances are copied with their prototype and own enumerable properties. DOM nodes are copied with `cloneNode(true)`.
`WeakMap`, `WeakSet`, `Promise` and `Error` are returned as is.
Circular references and objects referenced from several places are preserved in the copy.

```ts
const original = { date: new Date(0), list: [{ v: 1 }] };
const copy = ObjectUtil.cloneObject(original);

copy.list[0] === original.list[0]; // false
copy.date.getTime();               // 0

const node = { name: 'root', self: null };
node.self = node;
ObjectUtil.cloneObject(node).self === node; // false (the copy points to itself)
```

**`merge(original, source, options?)` / `cloneMerge(original, source, options?)`**

Deep merges the properties of `source` into `original`.
`merge` modifies `original` and returns it; `cloneMerge` leaves `original` untouched and returns a merged copy.
Properties are merged by these rules:

* When both sides are plain objects, they are merged recursively.
* A property that is `undefined` in `source` is skipped, so `original` keeps its value. `null` in `source` sets `null`.
* Any other value replaces the property with a deep copy of the `source` value.
* Arrays are replaced by default; see `arrays`.
* Circular references and objects referenced from several places in `source` are preserved in the result.

A `source` that is `null`, `undefined` or not a plain object leaves `original` unchanged.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `arrays` | `'replace' \| 'concat' \| 'indexMerge'` | How arrays are merged. `'replace'` (default) replaces the array. `'concat'` appends the elements of `source`. `'indexMerge'` merges element by element; elements beyond the length of `source` are kept. |

```ts
const defaults = { color: 'red', size: { w: 10, h: 10 }, tags: ['a'] };

ObjectUtil.cloneMerge(defaults, { size: { h: 20 }, tags: ['b'] });
// { color: 'red', size: { w: 10, h: 20 }, tags: ['b'] }

ObjectUtil.cloneMerge(defaults, { tags: ['b'] }, { arrays: 'concat' });
// { color: 'red', size: { w: 10, h: 10 }, tags: ['a', 'b'] }

ObjectUtil.cloneMerge({ list: [{ x: 1, y: 1 }, { x: 2 }] }, { list: [{ y: 9 }] }, { arrays: 'indexMerge' });
// { list: [{ x: 1, y: 9 }, { x: 2 }] }

ObjectUtil.cloneMerge({ a: 1, b: 2 }, { a: undefined, b: null }); // { a: 1, b: null }

const target = { a: 1 };
ObjectUtil.merge(target, { b: 2 }) === target; // true, target is now { a: 1, b: 2 }
```

**`transfer(original, source, options?)` / `cloneTransfer(original, source, options?)`**

Like `merge` / `cloneMerge`, but only properties that already exist on `original` are taken from `source`.
A property counts as existing when `original` has it as an own property, even if its value is `undefined`.
The restriction applies recursively to nested plain objects. When the `original` side is `null` or a primitive, the `source` value is copied as a whole.
Use it to fill a form model from a larger record without picking up unrelated fields.

```ts
const form = { name: '', email: '', address: { city: '' } };
const record = { id: 7, name: 'Taro', email: 't@example.com', address: { city: 'Tokyo', zip: '100' }, createdAt: '2026-01-01' };

ObjectUtil.cloneTransfer(form, record);
// { name: 'Taro', email: 't@example.com', address: { city: 'Tokyo' } }
```

**`toString(value)`**

Converts any value to a readable string without altering its content.

| Input | Output |
| ----- | ------ |
| `null` / `undefined` | `'null'` / `'undefined'` |
| string | the string itself |
| number / boolean / bigint / symbol | `String(value)` |
| function | `'[Function: name]'` |
| `Error` | `'ErrorName: message'` |
| `Date` and other objects with `toJSON` | the `toJSON()` result (`Date` gives an ISO string) |
| `ArrayBuffer` / typed array | the bytes decoded as UTF-8 |
| `Map` | JSON of `{ key: value }`; keys are converted with the same rules |
| `Set` | JSON of its elements as an array |
| other objects and arrays | JSON indented with two spaces; circular references become `"[Circular]"` |

The conversions for `Error`, functions, `Map`, `Set` and `bigint` also apply to values nested inside objects.

```ts
ObjectUtil.toString('a\nb');                  // 'a\nb'
ObjectUtil.toString(123n);                    // '123'
ObjectUtil.toString(new Error('failed'));     // 'Error: failed'
ObjectUtil.toString(new Date(0));             // '1970-01-01T00:00:00.000Z'
ObjectUtil.toString(new Map([['a', 1]]));     // '{\n  "a": 1\n}'
ObjectUtil.toString({ err: new Error('x'), fn: function named() {} });
// '{\n  "err": "Error: x",\n  "fn": "[Function: named]"\n}'
```

**`distinct(array, options?)`**

Returns a new array without duplicate elements. `null` and `undefined` elements are dropped.
Objects are compared by content: the order of their properties does not matter, but the order of array elements does.
Values that become equal as strings (`1` and `'1'`) count as duplicates; the first occurrence is kept.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `distinct` | `(a: T) => any` | Returns the value used for comparison. Elements for which it returns `null` or `undefined` are dropped. |
| `exclude` | `(a: T) => boolean` | Elements for which it returns `true` are dropped. |

```ts
ObjectUtil.distinct([1, 3, 3, 2, 1]);                            // [1, 3, 2]
ObjectUtil.distinct([1, '1', null, 2]);                          // [1, 2]
ObjectUtil.distinct([{ a: 1, b: 2 }, { b: 2, a: 1 }]);           // [{ a: 1, b: 2 }]
ObjectUtil.distinct([[1, 2], [2, 1]]);                           // [[1, 2], [2, 1]]

const users = [{ id: 1, name: 'a' }, { id: 1, name: 'b' }, { id: 2, name: 'c' }];
ObjectUtil.distinct(users, { distinct: u => u.id });              // [{ id: 1, name: 'a' }, { id: 2, name: 'c' }]
ObjectUtil.distinct(users, { distinct: u => u.id, exclude: u => u.id === 2 }); // [{ id: 1, name: 'a' }]
```

**`hashCode(value)`**

Returns a 32-bit hash of a value as an integer between `0` and `4294967295`.
The value is converted to the same string representation that `distinct` uses, so values that `distinct` treats as equal share a hash.

```ts
ObjectUtil.hashCode('foobar');                                  // 3214735720
ObjectUtil.hashCode({ a: 1, b: 2 }) === ObjectUtil.hashCode({ b: 2, a: 1 }); // true
ObjectUtil.hashCode('abc') % 4;                                 // shard index between 0 and 3
```
