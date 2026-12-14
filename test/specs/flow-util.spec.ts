import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as FlowUtil from '@/flow-util';

describe('@/flow-util.ts', () => {

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('wait', () => {
    it('指定した時間が経過するまで解決しないこと', async () => {
      let resolved = false;
      void FlowUtil.wait(1000).then(() => {
        resolved = true;
      });
      await vi.advanceTimersByTimeAsync(999);
      expect(resolved).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(resolved).toBe(true);
    });
  });

  describe('waitUntil', () => {
    it('最初から条件が成立している場合は待たずに解決すること', async () => {
      const fn = vi.fn(() => true);
      await FlowUtil.waitUntil(fn, { timeout: 1000 });
      expect(fn).toHaveBeenCalledTimes(1);
    });
    it('条件が成立するまで待機すること', async () => {
      let ready = false;
      let resolved = false;
      void FlowUtil.waitUntil(() => ready, { timeout: 1000 }).then(() => {
        resolved = true;
      });
      await vi.advanceTimersByTimeAsync(300);
      expect(resolved).toBe(false);
      ready = true;
      await vi.advanceTimersByTimeAsync(100);
      expect(resolved).toBe(true);
    });
    it('Promiseを返す関数を受け付けること', async () => {
      let count = 0;
      const promise = FlowUtil.waitUntil(async () => 3 <= ++count, { timeout: 1000 });
      await vi.advanceTimersByTimeAsync(200);
      await promise;
      expect(count).toBe(3);
    });
    it('intervalを指定しない場合は100ミリ秒ごとに条件を確認すること', async () => {
      const fn = vi.fn(() => false);
      const assertion = expect(FlowUtil.waitUntil(fn, { timeout: 10000 })).rejects.toThrow();
      await vi.advanceTimersByTimeAsync(250);
      expect(fn).toHaveBeenCalledTimes(3); // 0ms, 100ms, 200ms
      await vi.advanceTimersByTimeAsync(10000);
      await assertion;
    });
    it('intervalで指定した間隔で条件を確認すること', async () => {
      const fn = vi.fn(() => false);
      const assertion = expect(FlowUtil.waitUntil(fn, {
        timeout: 10000,
        interval: 10
      })).rejects.toThrow();
      await vi.advanceTimersByTimeAsync(35);
      expect(fn).toHaveBeenCalledTimes(4); // 0ms, 10ms, 20ms, 30ms
      await vi.advanceTimersByTimeAsync(10000);
      await assertion;
    });
    it('timeoutを超えても条件が成立しない場合はエラーを送出すること', async () => {
      const assertion = expect(FlowUtil.waitUntil(() => false, { timeout: 300 })).rejects.toThrow('Condition was not met within 300ms');
      await vi.advanceTimersByTimeAsync(500);
      await assertion;
    });
    it('fnが送出したエラーをそのまま送出すること', async () => {
      await expect(FlowUtil.waitUntil(() => {
        throw new Error('failed');
      }, { timeout: 300 })).rejects.toThrow('failed');
    });
  });
});
