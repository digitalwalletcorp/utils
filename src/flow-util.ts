/**
 * 値そのもの、またはその値で解決されるPromise
 */
export type Awaitable<T> = T | Promise<T>;

/**
 * waitUntilのオプション
 */
export interface WaitUntilOptions {
  /** 条件が成立するまで待つ上限(ミリ秒) */
  timeout: number;
  /** 条件を確認する間隔(ミリ秒)。未指定の場合は100ms */
  interval?: number;
}

/**
 * 指定した時間待機する
 *
 * @param {number} milliseconds ミリ秒
 * @returns {Promise<void>}
 */
export function wait(milliseconds: number): Promise<void> {
  return new Promise<void>(resolve => setTimeout(resolve, milliseconds));
}

/**
 * fnがtrueを返すまで待機する
 * timeoutを超えても成立しない場合はエラーを送出する
 *
 * @param {() => Awaitable<boolean>} fn 条件を判定する関数
 * @param {WaitUntilOptions} options
 * @returns {Promise<void>}
 */
export async function waitUntil(fn: () => Awaitable<boolean>, options: WaitUntilOptions): Promise<void> {
  const interval = options.interval ?? 100;
  const start = performance.now();
  while (!await fn()) {
    if (options.timeout < performance.now() - start) {
      throw new Error(`Condition was not met within ${options.timeout}ms`);
    }
    await wait(interval);
  }
}
