#### ObjectUtil

Deep cloning, merging, comparison and inspection of objects.

```ts
import { ObjectUtil } from '@digitalwalletcorp/utils';

ObjectUtil.cloneMerge({ a: 1, b: { c: 2 } }, { b: { d: 3 } });   // { a: 1, b: { c: 2, d: 3 } }
ObjectUtil.getValue({ a: { list: [10, 20] } }, 'a.list[1]');    // 20
ObjectUtil.distinct([1, '1', 2, 1]);                             // [1, 2]
[3, null, 1, 2].sort(ObjectUtil.compare);                        // [null, 1, 2, 3]
ObjectUtil.toString({ a: 'x', b: [1] });                         // '{\n  "a": "x",\n  "b": [\n    1\n  ]\n}'
```

##### 📝 Types

| Type | Definition | Description |
| ---- | ---------- | ----------- |
| `MergeOptions` | `{ arrays?: 'replace' \| 'concat' \| 'indexMerge'; }` | Options for the merge functions. |
| `CompareType` | `'boolean' \| 'number' \| 'string'` | The type that `compareAs` interprets both values as. |
| `LeafReference` | `{ parent: any; key: string \| number; }` | A location that `findLeafReferences` yields. `parent[key]` reads or writes the value. |

##### 📚 API Reference

**`create(creator, ...args)`**

Creates an instance of a class with the given constructor arguments.
Useful when the class to instantiate is chosen at runtime, for example from a lookup table.

```ts
class Circle { constructor(public radius: number) {} }
class Square { constructor(public side: number) {} }

const shapes = { circle: Circle, square: Square };
const type: keyof typeof shapes = 'circle';

ObjectUtil.create(shapes[type], 2); // Circle { radius: 2 }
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

**`setValue(obj, key, value)`**

Sets a value at a dot-separated path. Objects and arrays missing on the path are created.
A value on the path that cannot hold the next key is replaced: a primitive by a new object, and a non-array addressed with `[index]` by a new array.

```ts
const obj = {};

ObjectUtil.setValue(obj, 'a.b.c', 100);     // obj: { a: { b: { c: 100 } } }
ObjectUtil.setValue(obj, 'a.list[0].x', 1); // obj: { a: { b: { c: 100 }, list: [{ x: 1 }] } }
ObjectUtil.setValue(obj, 'a.b', 'text');    // obj: { a: { b: 'text', list: [{ x: 1 }] } }

ObjectUtil.getValue(obj, 'a.list[0].x');    // 1
```

**`findLeafReferences(obj, key)`**

Enumerates every location that a dot-separated path points to, as `{ parent, key }` pairs. Each pair reads or writes its value through `parent[key]`, so the function is a way to update values in place.
Arrays on the path are expanded to all of their elements unless an element is addressed with `[index]`.
A path whose key is missing, or that passes through `null` / `undefined`, yields nothing.

```ts
const order = { items: [{ price: 100 }, { price: 200 }], total: 300 };

for (const ref of ObjectUtil.findLeafReferences(order, 'items.price')) {
  ref.parent[ref.key] = ref.parent[ref.key] * 2;
}
// order: { items: [{ price: 200 }, { price: 400 }], total: 300 }

const obj = { a: { b: { c: 'ccc' } }, list: [{ v: 1 }, { v: 2 }] };

[...ObjectUtil.findLeafReferences(obj, 'a.b.c')];     // [{ parent: obj.a.b, key: 'c' }]
[...ObjectUtil.findLeafReferences(obj, 'list.v')];    // [{ parent: obj.list[0], key: 'v' }, { parent: obj.list[1], key: 'v' }]
[...ObjectUtil.findLeafReferences(obj, 'list[1].v')]; // [{ parent: obj.list[1], key: 'v' }]
[...ObjectUtil.findLeafReferences(obj, 'a.x.y')];     // []
```

**`cloneObject(value)`**

Returns a deep copy of a value.

* **Supported types:** Copies plain objects, arrays, `Date`, `RegExp`, `Map`, `Set`, `ArrayBuffer`, typed arrays, and class instances (preserving prototypes).
* **Uncopiable types:** Primitives, functions, `Error`, `Promise`, `WeakMap`, and `WeakSet` are returned by reference.
* **Circular references:** Preserved correctly in the cloned result.

```ts
const original = { date: new Date(0), list: [{ v: 1 }] };
const clone = ObjectUtil.cloneObject(original);

clone.list[0] === original.list[0]; // false
clone.date.getTime();               // 0

const node = { name: 'root', self: null };
node.self = node;
const clone = ObjectUtil.cloneObject(node);
console.log(clone === node);       // false
console.log(clone.self === clone); // true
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

> ⚠️ **Note:**
> `Error` formatted as 'ErrorName: message' without the stack trace. This keeps the output concise when errors are nested inside complex objects.

The conversions for `Error`, functions, `Map`, `Set` and `bigint` also apply to values nested inside objects.

```ts
console.log(ObjectUtil.toString('a\nb'));
// a
// b

console.log(ObjectUtil.toString(123n));
// 123

console.log(ObjectUtil.toString(new Error('failed')));
// Error: failed

console.log(ObjectUtil.toString(new Date(0)));
// 1970-01-01T00:00:00.000Z

console.log(ObjectUtil.toString(new Map([['a', 1]])));
// {
//   "a": 1
// }

console.log(ObjectUtil.toString({ err: new Error('x'), fn: function named() {} }));
// {
//   "err": "Error: x",
//   "fn": "[Function: named]"
// }
```

**`ensureArray(value, options?)`**

Makes sure a value is an array. An array is returned as it is, and any other value is wrapped in a one-element array.
Its main use is to normalize request parameters that arrive as a single value when given once and as an array when repeated, such as query string parameters, but it works for any argument that accepts either a single value or an array.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `nullish` | `'wrap' \| 'empty' \| 'keep'` | How `null` and `undefined` are treated. `'wrap'` (default) wraps them like any other value, `'empty'` returns an empty array, and `'keep'` returns them as they are. |

```ts
ObjectUtil.ensureArray('a');                             // ['a']
ObjectUtil.ensureArray(['a', 'b']);                      // ['a', 'b'] (the same array)
ObjectUtil.ensureArray(undefined);                       // [undefined]
ObjectUtil.ensureArray(undefined, { nullish: 'empty' }); // []
ObjectUtil.ensureArray(undefined, { nullish: 'keep' });  // undefined
```

**`distinct(array, options?)`**

Returns a new array without duplicate elements. `null` and `undefined` elements are dropped.
Objects are compared by content: the order of their properties does not matter, but the order of array elements does.
Primitive values are compared by type and value, so `1` and `'1'` are different elements. The first occurrence of a duplicate is kept.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `distinct` | `(a: T) => any` | Returns the value used for comparison. Elements for which it returns `null` or `undefined` are dropped. |
| `exclude` | `(a: T) => boolean` | Elements for which it returns `true` are dropped. |

```ts
ObjectUtil.distinct([1, 3, 3, 2, 1]);                            // [1, 3, 2]
ObjectUtil.distinct([1, '1', null, 2]);                          // [1, '1', 2]
ObjectUtil.distinct([{ a: 1, b: 2 }, { b: 2, a: 1 }]);           // [{ a: 1, b: 2 }]
ObjectUtil.distinct([[1, 2], [2, 1]]);                           // [[1, 2], [2, 1]]

const users = [{ id: 1, name: 'a' }, { id: 1, name: 'b' }, { id: 2, name: 'c' }];
ObjectUtil.distinct(users, { distinct: u => u.id });              // [{ id: 1, name: 'a' }, { id: 2, name: 'c' }]
ObjectUtil.distinct(users, { distinct: u => u.id, exclude: u => u.id === 2 }); // [{ id: 1, name: 'a' }]
```

**`compare(a, b)`**

Compares two values and returns a number that can be passed to `Array.prototype.sort`: negative when `a` sorts before `b`, positive when it sorts after, and `0` when they are equal.
`null` and `undefined` sort before everything else and are equal to each other. Note that `Array.prototype.sort` always moves `undefined` elements to the end regardless of the comparator.
Two numbers (or bigints) are compared numerically, two strings with `localeCompare`, two booleans as `false < true`, and two dates by time. Any other combination is compared by the strings that `toString` produces.

```ts
[3, null, 1, 2].sort(ObjectUtil.compare);                       // [null, 1, 2, 3]
['b', 'a', 'c'].sort(ObjectUtil.compare);                       // ['a', 'b', 'c']
items.sort((a, b) => ObjectUtil.compare(a.price, b.price));
```

**`compareAs(a, b, type)`**

Interprets both values as the given type before comparing them. Use it to sort a column whose values are not all of the same type, such as numbers that arrive as formatted strings.
`null` and `undefined` sort before everything else regardless of the type.

| Type | Behavior |
| ---- | -------- |
| `'boolean'` | `false < true`. The strings `'true'`, `'1'` and `'on'` (case-insensitive) are `true`, other strings are `false`. Numbers and bigints are `true` unless they are `0`. |
| `'number'` | Thousands separators are removed and the values are compared numerically. Values that cannot be read as a number (including `''`) sort after all numbers and are compared with each other as strings. |
| `'string'` | The values are converted with `toString` and compared with `localeCompare`. |

```ts
['10', '9', '1,000'].sort((a, b) => ObjectUtil.compareAs(a, b, 'number'));    // ['9', '10', '1,000']
['9', 'n/a', '10'].sort((a, b) => ObjectUtil.compareAs(a, b, 'number'));      // ['9', '10', 'n/a']
['on', 'off', 'true'].sort((a, b) => ObjectUtil.compareAs(a, b, 'boolean'));  // ['off', 'on', 'true']
rows.sort((a, b) => ObjectUtil.compareAs(a[column.key], b[column.key], column.type));
```

**`hashCode(value)`**

Returns a 32-bit hash of a value as an integer between `0` and `4294967295`.
Objects are converted to the same JSON representation that `distinct` uses, so objects that `distinct` treats as equal share a hash.

```ts
ObjectUtil.hashCode('foobar');                                  // 3214735720
ObjectUtil.hashCode({ a: 1, b: 2 }) === ObjectUtil.hashCode({ b: 2, a: 1 }); // true
ObjectUtil.hashCode('abc') % 4;                                 // shard index between 0 and 3
```
