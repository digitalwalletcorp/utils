import { describe, it, expect } from 'vitest';
import * as ObjectUtil from '@/object-util';

describe('@/object-util.ts', () => {

  describe('create', () => {
    it('コンストラクタ引数を渡してインスタンスを生成すること', () => {
      class Point {
        constructor(public x: number, public y: number) {}
      }
      const point = ObjectUtil.create(Point, 1, 2);
      expect(point).toBeInstanceOf(Point);
      expect(point).toEqual({ x: 1, y: 2 });
    });
  });

  describe('appendObjectHierarchy', () => {
    it('空のオブジェクトに階層を作って値を設定すること', () => {
      const obj = {};
      ObjectUtil.appendObjectHierarchy(obj, 'a', 'b', 'c', 100);
      expect(obj).toEqual({ a: { b: { c: 100 } } });
    });
    it('末尾の値がオブジェクトでも設定すること', () => {
      const obj = {};
      ObjectUtil.appendObjectHierarchy(obj, 'a', 'b', 'c', { d: 100 });
      expect(obj).toEqual({ a: { b: { c: { d: 100 } } } });
    });
    it('既存の階層を残して別のキーを追加すること', () => {
      const obj = { 2020: { '01': { 10: ['10', '11'] } } };
      ObjectUtil.appendObjectHierarchy(obj, '2021', '01', '10', ['00']);
      ObjectUtil.appendObjectHierarchy(obj, '2020', '01', '11', ['02']);
      expect(obj).toEqual({
        2020: { '01': { 10: ['10', '11'], 11: ['02'] } },
        2021: { '01': { 10: ['00'] } }
      });
    });
    it('設定先が配列の場合は要素を追加すること', () => {
      const obj: any = { a: { b: ['10'] }, c: [] };
      ObjectUtil.appendObjectHierarchy(obj, 'a', 'b', ['11', '12']);
      ObjectUtil.appendObjectHierarchy(obj, 'a', 'b', '13');
      ObjectUtil.appendObjectHierarchy(obj, 'c', ['x']);
      expect(obj).toEqual({ a: { b: ['10', '11', '12', '13'] }, c: ['x'] });
    });
    it('途中の階層がプリミティブの場合は新しいオブジェクトで置き換えること', () => {
      const obj = { a: 1 };
      ObjectUtil.appendObjectHierarchy(obj, 'a', 'b', 2);
      expect(obj).toEqual({ a: { b: 2 } });
    });
    it('キーがない場合は何もしないこと', () => {
      const obj = { a: 1 };
      ObjectUtil.appendObjectHierarchy(obj);
      ObjectUtil.appendObjectHierarchy(obj, 'a');
      expect(obj).toEqual({ a: 1 });
    });
    it('キーに __proto__ / constructor / prototype が含まれる場合は何もしないこと', () => {
      const obj: any = { a: {} };
      ObjectUtil.appendObjectHierarchy(obj, '__proto__', 'polluted', 1);
      ObjectUtil.appendObjectHierarchy(obj, 'constructor', 'prototype', 'polluted', 1);
      ObjectUtil.appendObjectHierarchy(obj, 'a', '__proto__', 'polluted', 1);
      ObjectUtil.appendObjectHierarchy(obj, 'a', 'b', 'prototype', 1);
      expect(({} as any).polluted).toBeUndefined();
      expect(Object.hasOwn(Object.prototype, 'polluted')).toBe(false);
      expect(obj).toEqual({ a: {} });
    });
  });

  describe('getValue', () => {
    const object = {
      a: { b: { c: 'ccc', list: [1, 2, 3], nullValue: null } }
    };
    it('ドット区切りで階層をたどること', () => {
      expect(ObjectUtil.getValue(object, 'a')).toBe(object.a);
      expect(ObjectUtil.getValue(object, 'a.b.c')).toBe('ccc');
    });
    it('配列の要素を [n] で取得すること', () => {
      expect(ObjectUtil.getValue(object, 'a.b.list[1]')).toBe(2);
      expect(ObjectUtil.getValue(object, 'a.b.list[9]')).toBeUndefined();
    });
    it('nullの値はnullを返すこと', () => {
      expect(ObjectUtil.getValue(object, 'a.b.nullValue')).toBeNull();
    });
    it('存在しないキーはundefinedを返すこと', () => {
      expect(ObjectUtil.getValue(object, 'x.y')).toBeUndefined();
      expect(ObjectUtil.getValue(object, 'a.x.y')).toBeUndefined();
      expect(ObjectUtil.getValue(object, 'a.b.c.d')).toBeUndefined();
      expect(ObjectUtil.getValue(object, 'a.b.nullValue.d')).toBeUndefined();
    });
    it('第1引数がnull / undefinedの場合はundefinedを返すこと', () => {
      expect(ObjectUtil.getValue(null, 'a')).toBeUndefined();
      expect(ObjectUtil.getValue(undefined, 'a')).toBeUndefined();
    });
    it('循環参照をたどれること', () => {
      const obj: any = { a: 'a' };
      obj.self = obj;
      expect(ObjectUtil.getValue(obj, 'self.self.a')).toBe('a');
    });
  });

  describe('setValue', () => {
    it('空のオブジェクトに階層を作って値を設定すること', () => {
      const obj = {};
      ObjectUtil.setValue(obj, 'a.b.c', 100);
      expect(obj).toEqual({ a: { b: { c: 100 } } });
    });
    it('既存の階層を残して値を設定すること', () => {
      const obj = { a: { b: { c: 'ccc' }, x: 1 } };
      ObjectUtil.setValue(obj, 'a.b.d', 'ddd');
      ObjectUtil.setValue(obj, 'a.b.c', 'new');
      ObjectUtil.setValue(obj, 'y', 2);
      expect(obj).toEqual({ a: { b: { c: 'new', d: 'ddd' }, x: 1 }, y: 2 });
    });
    it('設定先が配列でも、追加せずに値を置き換えること', () => {
      const obj = { a: { list: [1, 2] } };
      ObjectUtil.setValue(obj, 'a.list', [3]);
      expect(obj).toEqual({ a: { list: [3] } });
    });
    it('配列の要素を [n] で設定すること', () => {
      const obj = { a: { list: [1, 2, 3], items: [{ v: 1 }, { v: 2 }] } };
      ObjectUtil.setValue(obj, 'a.list[1]', 20);
      ObjectUtil.setValue(obj, 'a.items[1].v', 200);
      expect(obj).toEqual({ a: { list: [1, 20, 3], items: [{ v: 1 }, { v: 200 }] } });
    });
    it('[n] で指定した階層がない場合は配列を作ること', () => {
      const obj: any = {};
      ObjectUtil.setValue(obj, 'a.list[0]', 'x');
      ObjectUtil.setValue(obj, 'a.items[0].v', 1);
      expect(obj).toEqual({ a: { list: ['x'], items: [{ v: 1 }] } });
    });
    it('[n] が配列の長さを超える場合は、間を空けて設定すること', () => {
      const obj: any = { list: [1] };
      ObjectUtil.setValue(obj, 'list[3]', 4);
      expect(obj.list).toHaveLength(4);
      expect(obj.list[3]).toBe(4);
      expect(1 in obj.list).toBe(false);
    });
    it('途中の階層がプリミティブ / null の場合は新しいオブジェクトで置き換えること', () => {
      const obj: any = { a: 1, b: null, c: 'text' };
      ObjectUtil.setValue(obj, 'a.x', 1);
      ObjectUtil.setValue(obj, 'b.x', 2);
      ObjectUtil.setValue(obj, 'c.x.y', 3);
      expect(obj).toEqual({ a: { x: 1 }, b: { x: 2 }, c: { x: { y: 3 } } });
    });
    it('[n] で指定した階層が配列でない場合は新しい配列で置き換えること', () => {
      const obj: any = { a: { list: { x: 1 } }, b: 'text' };
      ObjectUtil.setValue(obj, 'a.list[0]', 'x');
      ObjectUtil.setValue(obj, 'b[1].v', 1);
      expect(obj.a.list).toEqual(['x']);
      expect(Array.isArray(obj.b)).toBe(true);
      expect(obj.b[1]).toEqual({ v: 1 });
    });
    it('null / undefined を値として設定できること', () => {
      const obj: any = { a: { b: 1, c: 2 } };
      ObjectUtil.setValue(obj, 'a.b', null);
      ObjectUtil.setValue(obj, 'a.c', undefined);
      expect(obj.a.b).toBeNull();
      expect(obj.a.c).toBeUndefined();
      expect(Object.hasOwn(obj.a, 'c')).toBe(true);
    });
    it('設定した値を同じキーの getValue で取得できること', () => {
      const obj: any = { a: 1, list: { x: 1 } };
      for (const key of ['x', 'a.b.c', 'list[2]', 'items[1].v', 'p.q[0].r.s[3]']) {
        const value = { key: key };
        ObjectUtil.setValue(obj, key, value);
        expect(ObjectUtil.getValue(obj, key)).toBe(value);
      }
    });
    it('キーに __proto__ / constructor / prototype が含まれる場合は何もしないこと', () => {
      const obj: any = { a: {} };
      ObjectUtil.setValue(obj, '__proto__.polluted', 1);
      ObjectUtil.setValue(obj, 'constructor.prototype.polluted', 1);
      ObjectUtil.setValue(obj, 'a.__proto__.polluted', 1);
      ObjectUtil.setValue(obj, 'a.b.prototype', 1);
      ObjectUtil.setValue(obj, '__proto__[0]', 1);
      ObjectUtil.setValue(obj, '__proto__', { polluted: 1 });
      expect(({} as any).polluted).toBeUndefined();
      expect(Object.hasOwn(Object.prototype, 'polluted')).toBe(false);
      expect(Object.getPrototypeOf(obj)).toBe(Object.prototype);
      expect(obj).toEqual({ a: {} });
    });
  });

  describe('findLeafReferences', () => {
    it('ドット区切りで階層をたどり、該当箇所の parent と key を返すこと', () => {
      const obj = { a: { b: { c: 'ccc' } } };
      const refs = [...ObjectUtil.findLeafReferences(obj, 'a.b.c')];
      expect(refs).toEqual([{ parent: obj.a.b, key: 'c' }]);
      expect(refs[0].parent).toBe(obj.a.b);
    });
    it('参照経由で値を書き換えられること', () => {
      const obj = { a: { b: 1 } };
      for (const ref of ObjectUtil.findLeafReferences(obj, 'a.b')) {
        ref.parent[ref.key] = 2;
      }
      expect(obj).toEqual({ a: { b: 2 } });
    });
    it('途中の配列は全要素に展開すること', () => {
      const obj = { items: [{ price: 100 }, { price: 200 }, { name: 'x' }] };
      const refs = [...ObjectUtil.findLeafReferences(obj, 'items.price')];
      expect(refs).toEqual([{ parent: obj.items[0], key: 'price' }, { parent: obj.items[1], key: 'price' }]);
    });
    it('入れ子の配列も展開すること', () => {
      const obj = { rows: [[{ v: 1 }, { v: 2 }], [{ v: 3 }]] };
      const refs = [...ObjectUtil.findLeafReferences(obj, 'rows.v')];
      expect(refs.map(ref => ref.parent[ref.key])).toEqual([1, 2, 3]);
    });
    it('配列の要素を [n] で指定できること', () => {
      const obj = { items: [{ price: 100 }, { price: 200 }], list: [1, 2, 3] };
      expect([...ObjectUtil.findLeafReferences(obj, 'items[1].price')]).toEqual([{ parent: obj.items[1], key: 'price' }]);
      expect([...ObjectUtil.findLeafReferences(obj, 'list[2]')]).toEqual([{ parent: obj.list, key: 2 }]);
      expect([...ObjectUtil.findLeafReferences(obj, 'list[9]')]).toEqual([]);
    });
    it('配列そのものが末端のときは配列への参照を返すこと', () => {
      const obj = { list: [1, 2, 3] };
      expect([...ObjectUtil.findLeafReferences(obj, 'list')]).toEqual([{ parent: obj, key: 'list' }]);
    });
    it('第1引数が配列の場合は各要素を対象にすること', () => {
      const array = [{ a: 1 }, { a: 2 }];
      expect([...ObjectUtil.findLeafReferences(array, 'a')]).toEqual([{ parent: array[0], key: 'a' }, { parent: array[1], key: 'a' }]);
    });
    it('存在しないキー、途中が null / undefined の経路は列挙しないこと', () => {
      const obj = { a: { b: null, c: undefined }, list: [{ x: 1 }, null, { y: 2 }] };
      expect([...ObjectUtil.findLeafReferences(obj, 'a.b.c')]).toEqual([]);
      expect([...ObjectUtil.findLeafReferences(obj, 'a.c.d')]).toEqual([]);
      expect([...ObjectUtil.findLeafReferences(obj, 'x.y')]).toEqual([]);
      expect([...ObjectUtil.findLeafReferences(obj, 'list.x')]).toEqual([{ parent: obj.list[0], key: 'x' }]);
      expect([...ObjectUtil.findLeafReferences(null, 'a')]).toEqual([]);
    });
    it('値が null / undefined でもキーが存在すれば参照を返すこと', () => {
      const obj = { a: null, b: undefined };
      expect([...ObjectUtil.findLeafReferences(obj, 'a')]).toEqual([{ parent: obj, key: 'a' }]);
      expect([...ObjectUtil.findLeafReferences(obj, 'b')]).toEqual([{ parent: obj, key: 'b' }]);
    });
  });

  describe('cloneObject', () => {
    it('プリミティブと関数はそのまま返すこと', () => {
      const fn = () => 1;
      expect(ObjectUtil.cloneObject(1)).toBe(1);
      expect(ObjectUtil.cloneObject('a')).toBe('a');
      expect(ObjectUtil.cloneObject(null)).toBeNull();
      expect(ObjectUtil.cloneObject(undefined)).toBeUndefined();
      expect(ObjectUtil.cloneObject(fn)).toBe(fn);
    });
    it('入れ子のオブジェクトと配列を別のインスタンスとして複製すること', () => {
      const object = { a: { a: 'a' }, b: [1, { c: 2 }], d: () => 'd' };
      const actual = ObjectUtil.cloneObject(object);
      expect(actual).toEqual(object);
      expect(actual).not.toBe(object);
      expect(actual.a).not.toBe(object.a);
      expect(actual.b).not.toBe(object.b);
      expect(actual.b[1]).not.toBe(object.b[1]);
      expect(actual.d).toBe(object.d);
    });
    it('Date / RegExp / Map / Set を複製すること', () => {
      const object = {
        date: new Date('2026-01-02T03:04:05.000Z'),
        regexp: /a+/gi,
        map: new Map<any, any>([['k', { v: 1 }]]),
        set: new Set([{ v: 1 }])
      };
      const actual = ObjectUtil.cloneObject(object);
      expect(actual).toEqual(object);
      expect(actual.date).not.toBe(object.date);
      expect(actual.regexp).not.toBe(object.regexp);
      expect(actual.map).not.toBe(object.map);
      expect(actual.map.get('k')).not.toBe(object.map.get('k'));
      expect(actual.set).not.toBe(object.set);
    });
    it('ArrayBufferと型付き配列を複製すること', () => {
      const bytes = new Uint8Array([1, 2, 3]);
      const actual = ObjectUtil.cloneObject({ bytes: bytes, buffer: bytes.buffer });
      expect(Array.from(actual.bytes)).toEqual([1, 2, 3]);
      expect(actual.bytes).not.toBe(bytes);
      expect(actual.buffer).not.toBe(bytes.buffer);
      expect(new Uint8Array(actual.buffer)).toEqual(bytes);
    });
    it('クラスのインスタンスはプロトタイプを維持すること', () => {
      class Point {
        constructor(public x: number, public y: number) {}
        sum(): number {
          return this.x + this.y;
        }
      }
      const actual = ObjectUtil.cloneObject(new Point(1, 2));
      expect(actual).toBeInstanceOf(Point);
      expect(actual.sum()).toBe(3);
    });
    it('Errorは参照のまま返すこと', () => {
      const error = new Error('x');
      expect(ObjectUtil.cloneObject({ error: error }).error).toBe(error);
    });
    it('循環参照と共有参照を保つこと', () => {
      const shared = { a: 'a' };
      const object: any = { x: shared, y: shared };
      object.self = object;
      const actual = ObjectUtil.cloneObject(object);
      expect(actual).not.toBe(object);
      expect(actual.self).toBe(actual);
      expect(actual.x).toBe(actual.y);
      expect(actual.x).not.toBe(shared);
      expect(actual.x).toEqual(shared);
    });
  });

  describe('merge', () => {
    it('originalを書き換えてoriginalを返すこと', () => {
      const original = { a: 'a' };
      const actual = ObjectUtil.merge(original, { b: 'b' });
      expect(actual).toBe(original);
      expect(original).toEqual({ a: 'a', b: 'b' });
    });
    it('プリミティブのプロパティを上書き・追加すること', () => {
      expect(ObjectUtil.merge({ a: 'a', b: 'b' }, { b: 'b2', c: 1 })).toEqual({ a: 'a', b: 'b2', c: 1 });
    });
    it('プレーンオブジェクトは再帰的にマージすること', () => {
      const actual = ObjectUtil.merge({
        a: { text: 'a-text', value: 'a-value', disabled: false },
        b: { text: 'b-text', value: 'b-value', disabled: true }
      }, {
        a: { value: 'a-value-new' },
        b: { disabled: false, b2: { key: 'b2-key-new', additional: true } }
      });
      expect(actual).toEqual({
        a: { text: 'a-text', value: 'a-value-new', disabled: false },
        b: { text: 'b-text', value: 'b-value', disabled: false, b2: { key: 'b2-key-new', additional: true } }
      });
    });
    it('source側がundefinedのプロパティはoriginal側の値を残すこと', () => {
      expect(ObjectUtil.merge({ a: 'a', b: { c: 1 } }, { a: undefined, b: undefined, d: undefined })).toEqual({ a: 'a', b: { c: 1 } });
    });
    it('source側がnullのプロパティはnullを設定すること', () => {
      expect(ObjectUtil.merge({ a: 'a', b: { c: 1 } }, { a: null, b: null })).toEqual({ a: null, b: null });
      expect(ObjectUtil.merge({ a: null }, { a: { c: 1 } })).toEqual({ a: { c: 1 } });
    });
    it('追加するオブジェクトはsource側と参照を共有しないこと', () => {
      const source = { b: { c: [1, 2] } };
      const actual: Record<string, any> = ObjectUtil.merge({ a: 'a' }, source);
      expect(actual.b).toEqual(source.b);
      expect(actual.b).not.toBe(source.b);
      expect(actual.b.c).not.toBe(source.b.c);
    });
    it('配列は既定で置き換えること', () => {
      const actual = ObjectUtil.merge({ a: [1, 2, 3], b: [{ a: [1] }, { b: [2] }] }, { a: ['a', 'b'], b: [{ c: [3] }] });
      expect(actual).toEqual({ a: ['a', 'b'], b: [{ c: [3] }] });
    });
    it('arrays: concat の場合は要素を連結すること', () => {
      const actual = ObjectUtil.merge({ a: [1, 2, 3], b: { c: ['x'] } }, { a: [9], b: { c: ['y'] } }, { arrays: 'concat' });
      expect(actual).toEqual({ a: [1, 2, 3, 9], b: { c: ['x', 'y'] } });
    });
    it('arrays: indexMerge の場合は添字ごとにマージすること', () => {
      const actual = ObjectUtil.merge(
        { a: [1, 2, 3], b: [{ x: 1, y: 1 }, { x: 2 }] },
        { a: [9], b: [{ y: 9 }, undefined, { z: 3 }] },
        { arrays: 'indexMerge' }
      );
      expect(actual).toEqual({ a: [9, 2, 3], b: [{ x: 1, y: 9 }, { x: 2 }, { z: 3 }] });
    });
    it('Dateは同じ時刻の別のインスタンスで置き換えること', () => {
      const date = new Date('2020-12-31T00:01:02.000Z');
      const actual = ObjectUtil.merge({ a: new Date('2000-01-01T00:00:00.000Z') }, { a: date });
      expect(actual.a.getTime()).toBe(date.getTime());
      expect(actual.a).not.toBe(date);
    });
    it('関数とシンボルは参照のまま設定すること', () => {
      const fn = (value: string): string[] => value.split(',');
      const symbol = Symbol('c');
      expect(ObjectUtil.merge({ a: 'a' }, { c: { c1: fn, c2: symbol } })).toEqual({ a: 'a', c: { c1: fn, c2: symbol } });
    });
    it('クラスのインスタンスは再帰せずに複製で置き換えること', () => {
      class Point {
        constructor(public x: number, public y: number) {}
      }
      const original: any = { p: new Point(1, 2) };
      ObjectUtil.merge(original, { p: new Point(9, 9) });
      expect(original.p).toBeInstanceOf(Point);
      expect(original.p).toEqual({ x: 9, y: 9 });
      ObjectUtil.merge(original, { p: { x: 0 } });
      expect(original.p).not.toBeInstanceOf(Point);
      expect(original.p).toEqual({ x: 0 });
    });
    it('source側の循環参照と共有参照を結果に保つこと', () => {
      const shared = { v: 1 };
      const source: any = { a: 'a-1', x: shared, y: shared };
      source.self = source;
      const actual: any = ObjectUtil.merge({ a: 'a', b: 'b' }, source);
      expect(actual.a).toBe('a-1');
      expect(actual.b).toBe('b');
      expect(actual.self).toBe(actual);
      expect(actual.x).toBe(actual.y);
      expect(actual.x).not.toBe(shared);
      expect(actual.x).toEqual(shared);
    });
    it('同じオブジェクトをマージしても変わらないこと', () => {
      const original = { a: 'a', b: { b1: 'b1' }, c: ['c1', 'c2'] };
      expect(ObjectUtil.merge(original, original)).toEqual({ a: 'a', b: { b1: 'b1' }, c: ['c1', 'c2'] });
    });
    it('sourceがnull / undefined / プレーンオブジェクト以外の場合は何もしないこと', () => {
      expect(ObjectUtil.merge({ a: 'a' }, null)).toEqual({ a: 'a' });
      expect(ObjectUtil.merge({ a: 'a' }, undefined)).toEqual({ a: 'a' });
      expect(ObjectUtil.merge({ a: 'a' }, [1, 2])).toEqual({ a: 'a' });
    });
    it('HTTPヘッダのような設定を段階的にマージできること', () => {
      const header1 = { responseType: 'blob', data: {} };
      const header2 = { headers: { 'Content-Type': 'text/csv' }, params: { filename: 'stock' } };
      const header3 = { timeout: 60000, headers: { Authorization: 'Bearer x12345', 'Content-Type': 'application/json', 'Content-Language': 'ja' } };
      const actualA = ObjectUtil.cloneMerge(header1, header2);
      expect(actualA).toEqual({
        headers: { 'Content-Type': 'text/csv' },
        params: { filename: 'stock' },
        responseType: 'blob',
        data: {}
      });
      expect(ObjectUtil.cloneMerge(header3, actualA)).toEqual({
        timeout: 60000,
        headers: { Authorization: 'Bearer x12345', 'Content-Type': 'text/csv', 'Content-Language': 'ja' },
        params: { filename: 'stock' },
        responseType: 'blob',
        data: {}
      });
    });
  });

  describe('cloneMerge', () => {
    it('originalを書き換えずに新しいオブジェクトを返すこと', () => {
      const original = { a: 'a', b: { c: 1 } };
      const actual = ObjectUtil.cloneMerge(original, { b: { d: 2 } });
      expect(actual).toEqual({ a: 'a', b: { c: 1, d: 2 } });
      expect(actual).not.toBe(original);
      expect(original).toEqual({ a: 'a', b: { c: 1 } });
    });
    it('optionsをmergeと同じように適用すること', () => {
      expect(ObjectUtil.cloneMerge({ a: [1] }, { a: [2] }, { arrays: 'concat' })).toEqual({ a: [1, 2] });
    });
  });

  describe('transfer', () => {
    it('originalが持つキーだけを取り込むこと', () => {
      const original = { a: 'a', b: true, c: 100 };
      expect(ObjectUtil.transfer(original, { a: 'aaa', d: 'd' })).toBe(original);
      expect(original).toEqual({ a: 'aaa', b: true, c: 100 });
    });
    it('値がundefinedでもキーがあれば取り込むこと', () => {
      expect(ObjectUtil.transfer({ a: undefined }, { a: 1, b: 2 })).toEqual({ a: 1 });
    });
    it('入れ子のオブジェクトにも同じ限定を適用すること', () => {
      const actual = ObjectUtil.transfer(
        { a: { a: 'a' }, b: { b: true }, c: { c: 1000 } },
        { a: { a: 'a-1', x: 'x' }, d: { d: 'd-1' } }
      );
      expect(actual).toEqual({ a: { a: 'a-1' }, b: { b: true }, c: { c: 1000 } });
    });
    it('original側が形を持たない場合はsource側の複製を設定すること', () => {
      const source = { a: null, b: 1 };
      const actual: any = ObjectUtil.transfer(source, { a: { x: 1, y: 2 }, b: { z: 3 } });
      expect(actual).toEqual({ a: { x: 1, y: 2 }, b: { z: 3 } });
    });
    it('配列は置き換え、original側にないキーの配列は無視すること', () => {
      expect(ObjectUtil.transfer({ a: [1, 2, 3], b: ['1'] }, { a: ['1', '2'], c: ['x'] })).toEqual({ a: ['1', '2'], b: ['1'] });
    });
    it('入力フォームの雛形に取得データを取り込めること', () => {
      const input = { WalletID: '', GivenName: '', ChannelDetails: [] as { Channel: string }[], BankAccount: null };
      const fetched = {
        WalletID: 'W1', GivenName: 'Taro', ChannelDetails: [{ Channel: 'YouTube', URL: 'https://example.com' }],
        BankAccount: { BankName: 'X' }, RegisteredDateTime: '2026-01-01'
      };
      expect(ObjectUtil.transfer(input, fetched)).toEqual({
        WalletID: 'W1',
        GivenName: 'Taro',
        ChannelDetails: [{ Channel: 'YouTube', URL: 'https://example.com' }],
        BankAccount: { BankName: 'X' }
      });
    });
  });

  describe('cloneTransfer', () => {
    it('originalを書き換えずに、originalが持つキーだけを取り込んだ新しいオブジェクトを返すこと', () => {
      const original = { a: 'a', b: { b1: 'b1' } };
      const actual = ObjectUtil.cloneTransfer(original, { a: 'a-1', b: { b1: 'b1-1', b2: 'b2' }, c: 'c' });
      expect(actual).toEqual({ a: 'a-1', b: { b1: 'b1-1' } });
      expect(original).toEqual({ a: 'a', b: { b1: 'b1' } });
    });
  });

  describe('toString', () => {
    it('null / undefined / プリミティブを文字列にすること', () => {
      expect(ObjectUtil.toString(null)).toBe('null');
      expect(ObjectUtil.toString(undefined)).toBe('undefined');
      expect(ObjectUtil.toString(100)).toBe('100');
      expect(ObjectUtil.toString(true)).toBe('true');
      expect(ObjectUtil.toString(123n)).toBe('123');
      expect(ObjectUtil.toString(Symbol('abc'))).toBe('Symbol(abc)');
    });
    it('文字列は空白や改行を含めてそのまま返すこと', () => {
      expect(ObjectUtil.toString('  a\r\nb\n ')).toBe('  a\r\nb\n ');
    });
    it('関数は名前付きの表記にすること', () => {
      function named(): void {}
      expect(ObjectUtil.toString(named)).toBe('[Function: named]');
      expect(ObjectUtil.toString(() => 1)).toBe('[Function (anonymous)]');
    });
    it('Errorは name: message にすること', () => {
      expect(ObjectUtil.toString(new Error('failed'))).toBe('Error: failed');
      expect(ObjectUtil.toString(new TypeError('bad'))).toBe('TypeError: bad');
    });
    it('ArrayBufferと型付き配列をUTF-8として復号すること', () => {
      const bytes = new TextEncoder().encode('あいうえお');
      expect(ObjectUtil.toString(bytes.buffer)).toBe('あいうえお');
      expect(ObjectUtil.toString(bytes)).toBe('あいうえお');
    });
    it('Dateは引用符なしのISO文字列にすること', () => {
      expect(ObjectUtil.toString(new Date('2026-01-02T03:04:05.000Z'))).toBe('2026-01-02T03:04:05.000Z');
    });
    it('オブジェクトはインデント2のJSONにし、値の中身を変えないこと', () => {
      const obj = { a: 'x\ny', p: 'C:\\tmp', q: 'say "hi"', s: Symbol('xxx') };
      expect(ObjectUtil.toString(obj)).toBe(
`{
  "a": "x\\ny",
  "p": "C:\\\\tmp",
  "q": "say \\"hi\\""
}`
      );
    });
    it('循環参照は[Circular]にすること', () => {
      const obj: any = {};
      obj.circularRef = obj;
      obj.list = [obj, obj];
      expect(ObjectUtil.toString(obj)).toBe(
`{
  "circularRef": "[Circular]",
  "list": [
    "[Circular]",
    "[Circular]"
  ]
}`
      );
    });
    it('Mapは { key: value } として、Setは配列としてJSON化すること', () => {
      const map = new Map<any, any>([['a', 1], [2, 'two'], [{ id: 1 }, 'obj']]);
      expect(ObjectUtil.toString(map)).toBe(
`{
  "2": "two",
  "a": 1,
  "{\\"id\\":1}": "obj"
}`
      );
      expect(ObjectUtil.toString(new Set([1, 'a']))).toBe('[\n  1,\n  "a"\n]');
    });
    it('入れ子のError / Map / Set / 関数 / bigint / Dateも変換すること', () => {
      const obj = {
        error: new Error('x'),
        map: new Map([['k', 1]]),
        set: new Set([1]),
        fn: function named() {},
        big: 123n,
        date: new Date('2026-01-02T03:04:05.000Z')
      };
      expect(ObjectUtil.toString(obj)).toBe(
`{
  "error": "Error: x",
  "map": {
    "k": 1
  },
  "set": [
    1
  ],
  "fn": "[Function: named]",
  "big": "123",
  "date": "2026-01-02T03:04:05.000Z"
}`
      );
    });
  });

  describe('ensureArray', () => {
    it('配列はそのまま(同じ参照で)返すこと', () => {
      const array = ['a', 'b'];
      expect(ObjectUtil.ensureArray(array)).toBe(array);
      expect(ObjectUtil.ensureArray([])).toEqual([]);
    });
    it('配列以外は1要素の配列にすること', () => {
      expect(ObjectUtil.ensureArray('a')).toEqual(['a']);
      expect(ObjectUtil.ensureArray(0)).toEqual([0]);
      expect(ObjectUtil.ensureArray('')).toEqual(['']);
      expect(ObjectUtil.ensureArray(false)).toEqual([false]);
      const obj = { a: 1 };
      expect(ObjectUtil.ensureArray(obj)).toEqual([obj]);
    });
    it('null・undefined は既定(wrap)では1要素の配列に包むこと', () => {
      expect(ObjectUtil.ensureArray(null)).toEqual([null]);
      expect(ObjectUtil.ensureArray(undefined)).toEqual([undefined]);
      expect(ObjectUtil.ensureArray(null, { nullish: 'wrap' })).toEqual([null]);
    });
    it('nullish: empty では null・undefined を空配列にすること', () => {
      expect(ObjectUtil.ensureArray(null, { nullish: 'empty' })).toEqual([]);
      expect(ObjectUtil.ensureArray(undefined, { nullish: 'empty' })).toEqual([]);
      expect(ObjectUtil.ensureArray('a', { nullish: 'empty' })).toEqual(['a']);
    });
    it('nullish: keep では null・undefined をそのまま返すこと', () => {
      expect(ObjectUtil.ensureArray(null, { nullish: 'keep' })).toBeNull();
      expect(ObjectUtil.ensureArray(undefined, { nullish: 'keep' })).toBeUndefined();
      expect(ObjectUtil.ensureArray('a', { nullish: 'keep' })).toEqual(['a']);
    });
  });

  describe('distinct', () => {
    it('文字列の配列から重複とnull / undefinedを除くこと', () => {
      const array = ['d', '1', 'undefined', null, 'null', undefined, 'c', 'a', null, undefined, 'c', 'd'];
      expect(ObjectUtil.distinct(array)).toEqual(['d', '1', 'undefined', 'null', 'c', 'a']);
    });
    it('excludeがtrueを返した要素を除くこと', () => {
      const array = [3, 2, null, undefined, 2, null, 1, 4, undefined];
      expect(ObjectUtil.distinct(array, { exclude: a => a === 2 || a === 4 })).toEqual([3, 1]);
    });
    it('型が違う値は別の要素として残すこと', () => {
      expect(ObjectUtil.distinct([1, '1', 2, '2', 1, '1'])).toEqual([1, '1', 2, '2']);
      expect(ObjectUtil.distinct([true, 'true', 1n, 1])).toEqual([true, 'true', 1n, 1]);
    });
    it('distinctで判定用の値を指定できること', () => {
      const array = [
        { userid: '123', name: 'abc' },
        { userid: '456', name: 'xyz' },
        null,
        { userid: null, name: 'null' },
        { userid: '123', name: 'abc2' },
        { userid: '789', name: 'aaa' }
      ];
      expect(ObjectUtil.distinct(array, { distinct: a => a?.userid })).toEqual([
        { userid: '123', name: 'abc' },
        { userid: '456', name: 'xyz' },
        { userid: '789', name: 'aaa' }
      ]);
      expect(ObjectUtil.distinct(array, { distinct: a => a?.userid, exclude: a => a?.name === 'aaa' })).toEqual([
        { userid: '123', name: 'abc' },
        { userid: '456', name: 'xyz' }
      ]);
    });
    it('オブジェクトはプロパティの順序を区別せずに比較すること', () => {
      expect(ObjectUtil.distinct([{ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 }])).toEqual([{ a: 1, b: { c: 2, d: 3 } }]);
    });
    it('配列は順序を区別して比較すること', () => {
      expect(ObjectUtil.distinct([[1, 2, 3], [3, 2, 1], [1, 2, 3]])).toEqual([[1, 2, 3], [3, 2, 1]]);
    });
  });

  describe('compare', () => {
    it('null / undefined を最も小さい値として並べること', () => {
      expect([3, null, 1, 2].sort(ObjectUtil.compare)).toEqual([null, 1, 2, 3]);
      expect(ObjectUtil.compare(undefined, 1)).toBeLessThan(0);
      expect(ObjectUtil.compare(null, undefined)).toBe(0);
      expect(ObjectUtil.compare(null, 0)).toBeLessThan(0);
      expect(ObjectUtil.compare('', undefined)).toBeGreaterThan(0);
    });
    it('number / bigint を数値として比較すること', () => {
      expect([10, 9, 100].sort(ObjectUtil.compare)).toEqual([9, 10, 100]);
      expect(ObjectUtil.compare(2n, 10)).toBeLessThan(0);
      expect(ObjectUtil.compare(1.5, 1.5)).toBe(0);
      expect(ObjectUtil.compare(NaN, 1)).toBe(0);
    });
    it('string を localeCompare で比較すること', () => {
      expect(['b', 'a', 'c'].sort(ObjectUtil.compare)).toEqual(['a', 'b', 'c']);
      expect(ObjectUtil.compare('a', 'b')).toBe('a'.localeCompare('b'));
    });
    it('boolean は false < true、Date は時刻で比較すること', () => {
      expect([true, false, true].sort(ObjectUtil.compare)).toEqual([false, true, true]);
      const older = new Date('2026-01-01T00:00:00Z');
      const newer = new Date('2026-01-02T00:00:00Z');
      expect(ObjectUtil.compare(newer, older)).toBeGreaterThan(0);
      expect(ObjectUtil.compare(older, new Date(older.getTime()))).toBe(0);
    });
    it('型が揃わない値は toString の結果で比較すること', () => {
      expect(ObjectUtil.compare(10, '9')).toBe('10'.localeCompare('9'));
      expect(ObjectUtil.compare({ a: 1 }, { a: 2 })).toBe(ObjectUtil.toString({ a: 1 }).localeCompare(ObjectUtil.toString({ a: 2 })));
      expect(ObjectUtil.compare({ a: 1 }, { a: 1 })).toBe(0);
    });
  });

  describe('compareAs', () => {
    it('null / undefined を型を問わず最も小さい値として扱うこと', () => {
      expect(ObjectUtil.compareAs(null, undefined, 'number')).toBe(0);
      expect(ObjectUtil.compareAs(undefined, 'abc', 'string')).toBeLessThan(0);
      expect(ObjectUtil.compareAs(false, null, 'boolean')).toBeGreaterThan(0);
    });
    it('boolean として比較すること', () => {
      expect(['on', 'off', 'TRUE', '0', 'false', '1'].sort((a, b) => ObjectUtil.compareAs(a, b, 'boolean'))).toEqual(['off', '0', 'false', 'on', 'TRUE', '1']);
      expect(ObjectUtil.compareAs(0, 1n, 'boolean')).toBeLessThan(0);
      expect(ObjectUtil.compareAs(true, 'true', 'boolean')).toBe(0);
    });
    it('number として比較すること。カンマ付きの文字列も数値として扱うこと', () => {
      expect(['10', '9', '1,000', 2].sort((a, b) => ObjectUtil.compareAs(a, b, 'number'))).toEqual([2, '9', '10', '1,000']);
      expect(ObjectUtil.compareAs('1,000', 1000, 'number')).toBe(0);
      expect(ObjectUtil.compareAs(' 12 ', 11.5, 'number')).toBeGreaterThan(0);
    });
    it('number として解釈できない値は数値の後ろに並び、それら同士は文字列として比較すること', () => {
      expect(['b', '10', 'a', '', '9'].sort((a, b) => ObjectUtil.compareAs(a, b, 'number'))).toEqual(['9', '10', '', 'a', 'b']);
      expect(ObjectUtil.compareAs(Infinity, 1, 'number')).toBeGreaterThan(0);
      expect(ObjectUtil.compareAs(true, 'abc', 'number')).toBe('true'.localeCompare('abc'));
    });
    it('string として比較すること', () => {
      expect([10, 9, 'a'].sort((a, b) => ObjectUtil.compareAs(a, b, 'string'))).toEqual([10, 9, 'a']);
      expect(ObjectUtil.compareAs({ a: 1 }, { a: 2 }, 'string')).toBe(ObjectUtil.toString({ a: 1 }).localeCompare(ObjectUtil.toString({ a: 2 })));
    });
  });

  describe('hashCode', () => {
    it('FNV-1a(32bit)の既知の値と一致すること', () => {
      expect(ObjectUtil.hashCode('')).toBe(0x811c9dc5);
      expect(ObjectUtil.hashCode('a')).toBe(0xe40c292c);
      expect(ObjectUtil.hashCode('foobar')).toBe(0xbf9cf968);
    });
    it('マルチバイト文字はUTF-8のバイト列でハッシュ化すること', () => {
      expect(ObjectUtil.hashCode('あ')).toBe(ObjectUtil.hashCode('あ'));
      expect(ObjectUtil.hashCode('あ')).not.toBe(ObjectUtil.hashCode('い'));
    });
    it('0以上の32bit整数を返すこと', () => {
      for (const value of ['', 'a', 'Aa', 'BB', 12345, { a: [1, 2, 3] }]) {
        const hash = ObjectUtil.hashCode(value);
        expect(Number.isInteger(hash)).toBe(true);
        expect(0 <= hash && hash <= 0xffffffff).toBe(true);
      }
    });
    it('プリミティブは文字列にした値でハッシュ化すること', () => {
      expect(ObjectUtil.hashCode(123)).toBe(ObjectUtil.hashCode('123'));
      expect(ObjectUtil.hashCode(true)).toBe(ObjectUtil.hashCode('true'));
      expect(ObjectUtil.hashCode(123n)).toBe(ObjectUtil.hashCode('123'));
      expect(ObjectUtil.hashCode(null)).toBe(ObjectUtil.hashCode('null'));
    });
    it('オブジェクトはプロパティの順序を区別せず、配列の順序は区別すること', () => {
      expect(ObjectUtil.hashCode({ a: 1, b: { c: 2, d: 3 } })).toBe(ObjectUtil.hashCode({ b: { d: 3, c: 2 }, a: 1 }));
      expect(ObjectUtil.hashCode({ a: 1 })).not.toBe(ObjectUtil.hashCode({ a: 2 }));
      expect(ObjectUtil.hashCode([1, 2, 3])).not.toBe(ObjectUtil.hashCode([3, 2, 1]));
    });
    it('MapやSetは中身でハッシュ化すること', () => {
      expect(ObjectUtil.hashCode(new Map([['a', 1]]))).toBe(ObjectUtil.hashCode(new Map([['a', 1]])));
      expect(ObjectUtil.hashCode(new Map([['a', 1]]))).not.toBe(ObjectUtil.hashCode(new Map([['a', 2]])));
      expect(ObjectUtil.hashCode(new Set([1]))).not.toBe(ObjectUtil.hashCode(new Set([2])));
    });
    it('循環参照があっても例外にならないこと', () => {
      const obj: any = { a: 1 };
      obj.self = obj;
      expect(Number.isInteger(ObjectUtil.hashCode(obj))).toBe(true);
    });
  });
});
