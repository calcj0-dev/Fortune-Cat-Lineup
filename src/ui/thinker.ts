// CPU の手を求める。「つよい」は別スレッド（使えない環境ではその場で計算）
import { cpuPlace, type Level, type Move, type WorkerReply, type WorkerRequest } from '../core/cpu';
import type { State } from '../core/rules';
import { cpuParams } from '../data';

let worker: Worker | null | undefined;
let nextId = 0;
let worst = 0;
/** 「つよい」が1手に使った時間の最大（ミリ秒）。スマホで測るため */
export const worstThinkMs = (): number => Math.round(worst);

export async function think(st: State, level: Level): Promise<Move> {
  if (level !== 'strong') return cpuPlace(st, level, cpuParams);
  const local = (): Move => {
    const t = performance.now();
    const m = cpuPlace(st, level, cpuParams);
    worst = Math.max(worst, performance.now() - t);
    return m;
  };
  try {
    if (worker === undefined) worker = new Worker(new URL('../core/cpu.worker.ts', import.meta.url), { type: 'module' });
  } catch {
    worker = null;
  }
  const w = worker;
  if (!w) return local();
  const id = ++nextId;
  return new Promise((resolve) => {
    const end = (m: Move) => {
      w.removeEventListener('message', onMsg);
      w.removeEventListener('error', onErr);
      resolve(m);
    };
    const onMsg = (e: MessageEvent<WorkerReply>) => {
      if (e.data.id !== id) return;
      worst = Math.max(worst, e.data.ms);
      end(e.data.move);
    };
    const onErr = () => {
      worker = null;
      end(local());
    };
    w.addEventListener('message', onMsg);
    w.addEventListener('error', onErr);
    const req: WorkerRequest = { id, board: st.board, hand: st.hand, avail: st.avail, sq: st.sq, seed: Math.floor(Math.random() * 2 ** 31), level, prm: cpuParams };
    w.postMessage(req);
  });
}
