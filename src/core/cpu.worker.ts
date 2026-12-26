// 「つよい」の計算を別スレッドで動かす（考え中も画面を止めない）
import { cpuPlace, type WorkerReply, type WorkerRequest } from './cpu';
import { mulberry32 } from './rng';

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const { id, seed, level, prm, ...view } = e.data;
  const t = performance.now();
  const move = cpuPlace({ ...view, rnd: mulberry32(seed) }, level, prm);
  (self as unknown as { postMessage(m: WorkerReply): void }).postMessage({ id, move, ms: performance.now() - t });
};
