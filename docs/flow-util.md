#### FlowUtil

Helpers for controlling execution flow.

```ts
import { FlowUtil } from '@digitalwalletcorp/utils';

await FlowUtil.wait(1000);                                   // resumes after 1 second
await FlowUtil.waitUntil(() => isReady(), { timeout: 5000 }); // resumes when isReady() returns true
```

##### 📝 Types

| Type | Definition | Description |
| ---- | ---------- | ----------- |
| `Awaitable<T>` | `T \| Promise<T>` | A value, or a promise that resolves to it. |

##### 📚 API Reference

**`wait(milliseconds)`**

Waits for the given number of milliseconds.

```ts
await FlowUtil.wait(500);
```

**`waitUntil(fn, options)`**

Waits until `fn` returns `true`.
`fn` is called repeatedly, and can return a `boolean` or a promise of one.
Throws an `Error` if `fn` has not returned `true` within `timeout`.
An error thrown by `fn` is passed through as is.

| Option | Type | Description |
| ------ | ---- | ----------- |
| `timeout` | `number` | Maximum time to wait, in milliseconds. Required. |
| `interval` | `number` | Time between calls of `fn`, in milliseconds. Defaults to `100`. |

```ts
let loading = true;
setTimeout(() => {
  loading = false;
}, 300);

await FlowUtil.waitUntil(() => !loading, { timeout: 3000 }); // resumes after about 300ms

await FlowUtil.waitUntil(async () => (await fetch('/status')).ok, {
  timeout: 60000,
  interval: 1000
}); // checks the status every second, for up to 1 minute

await FlowUtil.waitUntil(() => false, { timeout: 300 }); // Error: Condition was not met within 300ms
```
