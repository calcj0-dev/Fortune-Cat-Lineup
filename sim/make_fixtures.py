"""TS のテスト用の答えを作る（crosscheck.py と同じ 120 局を、並列で）。使い方：python sim/make_fixtures.py → tests/fixtures/crosscheck-120.json"""
import json, os, random
from multiprocessing import Pool
from rules import *
here = os.path.dirname(os.path.abspath(__file__))

def play(c):
    st = new_game(c['seed'], c['sq']); planned = None; log = []
    while st['phase'] != 'over':
        if st['phase'] == 'give':
            p = cpu_give(st, c['lv'][st['cur']], planned); give(st, p); log.append('g%d' % p); planned = None
        else:
            m, planned = cpu_place(st, c['lv'][st['cur']]); place(st, m); log.append('p%d' % m)
    return {**c, 'log': log, 'winner': st['winner'], 'draw': st['draw'], 'lines': [[l, [list(x) for x in s]] for l, s in st['lines']]}

if __name__ == '__main__':
    rr = random.Random(68); L = ['easy', 'normal', 'strong']; cases = []
    for _ in range(120):
        lv = [rr.choice(L), rr.choice(L)]; sq = rr.random() < 0.4; seed = rr.randrange(1, 10**9)
        cases.append({'lv': lv, 'sq': sq, 'seed': seed})
    with Pool(max(2, (os.cpu_count() or 4) // 2)) as pool: out = pool.map(play, cases, chunksize=1)
    path = os.path.join(here, '..', 'tests', 'fixtures', 'crosscheck-120.json')
    with open(path, 'w', encoding='utf-8') as f: json.dump(out, f, separators=(',', ':'))
    print(f'{len(out)} games')
