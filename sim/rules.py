"""IDEA-068 福ねこならべ ルールと CPU の参照実装（正しさの基準）。sim/core.js と同じ動き。
招き猫の番号 0〜15 の4ビット：bit3 大(1)/小(0)、bit2 白(1)/黒(0)、bit1 右手(1)/左手(0)、bit0 小判あり(1)/なし(0)
マス 0〜15 は左上から右へ。
"""
FEATURES = [(8, 'big', 'small'), (4, 'white', 'black'), (2, 'right', 'left'), (1, 'coin', 'nocoin')]
LINES = [[0,1,2,3],[4,5,6,7],[8,9,10,11],[12,13,14,15],[0,4,8,12],[1,5,9,13],[2,6,10,14],[3,7,11,15],[0,5,10,15],[3,6,9,12]]
SQUARES = [[r*4+c, r*4+c+1, r*4+c+4, r*4+c+5] for r in range(3) for c in range(3)]

def mulberry32(a):
    a &= 0xffffffff
    def rnd():
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xffffffff
        t = a
        t = ((t ^ (t >> 15)) * (1 | t)) & 0xffffffff
        t = (t + (((t ^ (t >> 7)) * (61 | t)) & 0xffffffff) ^ t) & 0xffffffff
        return ((t ^ (t >> 14)) & 0xffffffff) / 4294967296
    return rnd

def lines_of(square_rule):
    return LINES + (SQUARES if square_rule else [])

LINES_THROUGH = {False: [[l for l in LINES if c in l] for c in range(16)],
                 True: [[l for l in LINES + SQUARES if c in l] for c in range(16)]}

def shared(pieces):
    """4匹が共有している特徴のリスト [(bit, 値1/0)]"""
    a, o = 15, 0
    for p in pieces: a &= p; o |= p
    out = []
    for bit, _, _ in FEATURES:
        if a & bit: out.append((bit, 1))
        elif not (o & bit): out.append((bit, 0))
    return out

def win_at(board, c, sq):
    for l in LINES_THROUGH[sq][c]:
        ps = [board[i] for i in l]
        if -1 in ps: continue
        a, o = 15, 0
        for p in ps: a &= p; o |= p
        if a or (~o & 15): return True
    return False

def win_lines(board, sq):
    out = []
    for l in lines_of(sq):
        ps = [board[i] for i in l]
        if -1 in ps: continue
        s = shared(ps)
        if s: out.append((l, s))
    return out

def new_game(seed, square_rule=False, first=None):
    rnd = mulberry32(seed)
    if first is None: first = 0 if rnd() < 0.5 else 1
    return {'board': [-1]*16, 'avail': list(range(16)), 'hand': -1, 'cur': first, 'first': first,
            'phase': 'give', 'sq': square_rule, 'placed': 0, 'winner': None, 'draw': False, 'lines': [], 'last_gift_by': None, '_rnd': rnd}

def give(st, p):
    assert st['phase'] == 'give' and p in st['avail']
    st['avail'].remove(p); st['hand'] = p; st['last_gift_by'] = st['cur']
    st['cur'] = 1 - st['cur']; st['phase'] = 'place'

def place(st, c):
    assert st['phase'] == 'place' and st['board'][c] == -1
    st['board'][c] = st['hand']; st['hand'] = -1; st['placed'] += 1
    if win_at(st['board'], c, st['sq']):
        st['winner'] = st['cur']; st['phase'] = 'over'; st['lines'] = [x for x in win_lines(st['board'], st['sq']) if c in x[0]]
    elif not st['avail']:
        st['draw'] = True; st['phase'] = 'over'
    else:
        st['phase'] = 'give'

# ---------- CPU ----------
def empties(b): return [i for i in range(16) if b[i] == -1]

def win_cells(b, p, sq):
    out = []
    for c in empties(b):
        b[c] = p; w = win_at(b, c, sq); b[c] = -1
        if w: out.append(c)
    return out

def is_safe(b, g, sq): return not win_cells(b, g, sq)
def safe_gifts(b, avail, sq): return [g for g in avail if is_safe(b, g, sq)]

def pick(rnd, xs): return xs[int(rnd() * len(xs))]

EXACT_EMPTY = 9      # 空きがこれ以下なら最後まで読み切る
NODE_LIMIT = 300000  # 読み切りの上限（局面の数）。超えたら読み切りをやめて、3手先までの見積もりで選ぶ

class Abort(Exception): pass

def danger(b, sq):
    """3匹並んで1マス空いている列ごとに (A, N)。A＝3匹がみな持つ特徴、N＝3匹がみな持たない特徴。
    猫 g は (g & A) or (~g & N) なら、その列をそろえられる"""
    out = []
    for l in lines_of(sq):
        a, n, k = 15, 15, 0
        for i in l:
            p = b[i]
            if p < 0: continue
            a &= p; n &= ~p & 15; k += 1
        if k == 3 and (a or n): out.append((a, n))
    return out

def hits(D, g):
    for a, n in D:
        if (g & a) or (~g & n & 15): return True
    return False

def solve(b, hand, avail, sq, tt, ctr):
    """hand を置く番の人から見た結果：1 勝ち / 0 引き分け / -1 負け"""
    ctr[0] += 1
    if ctr[0] > NODE_LIMIT: raise Abort()
    if hits(danger(b, sq), hand): return 1
    if not avail: return 0
    key = (tuple(b), hand)
    if key in tt: return tt[key]
    best = -1
    for c in empties(b):
        b[c] = hand
        D = danger(b, sq)
        for g in avail:
            if hits(D, g): continue
            r = -solve(b, g, [x for x in avail if x != g], sq, tt, ctr)
            if r > best: best = r
            if best == 1: break
        b[c] = -1
        if best == 1: break
    tt[key] = best
    return best

def heuristic_moves(b, hand, avail, sq):
    """(置く場所, 渡す猫) ごとに点をつける：相手がどこに置いても、相手に残る「安全に渡せる猫」が少ないほどよい"""
    scored = []
    for c in empties(b):
        b[c] = hand
        for g in avail:
            if not is_safe(b, g, sq): continue
            rest = [x for x in avail if x != g]
            worst = 0
            for c2 in empties(b):
                b[c2] = g
                n = len(safe_gifts(b, rest, sq)) if rest else 1
                b[c2] = -1
                if n > worst: worst = n
            scored.append((-worst, c, g))
        b[c] = -1
    return scored

def cpu_place(st, level):
    """置く場所と、続けて渡す猫（決めていれば）を返す"""
    b, h, sq, rnd, av = st['board'], st['hand'], st['sq'], st['_rnd'], st['avail']
    wins = win_cells(b, h, sq)
    if level == 'easy':
        if wins and rnd() < 0.5: return wins[0], None
        return pick(rnd, empties(b)), None
    if wins: return wins[0], None
    if level == 'normal':
        best, cells = -1, []
        for c in empties(b):
            b[c] = h; n = len(safe_gifts(b, av, sq)); b[c] = -1
            if n > best: best, cells = n, [c]
            elif n == best: cells.append(c)
        return pick(rnd, cells), None
    # strong
    if len(empties(b)) <= EXACT_EMPTY:
        bb = list(b); tt = {}; ctr = [0]; res = {1: [], 0: [], -1: []}   # 盤の写しで読む（途中でやめても本物の盤は変わらない）
        try:
            for c in empties(bb):
                bb[c] = h
                D = danger(bb, sq)
                for g in av:
                    v = -1 if hits(D, g) else -solve(bb, g, [x for x in av if x != g], sq, tt, ctr)
                    if v == 1: return (c, g)          # 勝てる手が見つかったらすぐそれにする
                    res[v].append((c, g))
                bb[c] = -1
            for v in (1, 0, -1):
                if res[v]: return pick(rnd, res[v])
        except Abort:
            pass
    sc = heuristic_moves(b, h, av, sq)
    if not sc: return pick(rnd, empties(b)), None
    top = max(s for s, _, _ in sc)
    return pick(rnd, [(c, g) for s, c, g in sc if s == top])

def cpu_give(st, level, planned=None):
    b, sq, rnd, av = st['board'], st['sq'], st['_rnd'], st['avail']
    if planned is not None and planned in av: return planned
    safe = safe_gifts(b, av, sq)
    if level == 'easy':
        if rnd() < 1/3 or not safe: return pick(rnd, av)
        return pick(rnd, safe)
    if level == 'normal' or len(empties(b)) == 16:
        return pick(rnd, safe) if safe else pick(rnd, av)
    # strong（置く前に決めていなかったとき＝最初の1匹など）
    return pick(rnd, safe) if safe else pick(rnd, av)

def play_cpu_game(levels, seed, square_rule=False):
    st = new_game(seed, square_rule)
    planned = None
    while st['phase'] != 'over':
        lv = levels[st['cur']]
        if st['phase'] == 'give':
            give(st, cpu_give(st, lv, planned)); planned = None
        else:
            c, planned = cpu_place(st, lv); place(st, c)
    return st
