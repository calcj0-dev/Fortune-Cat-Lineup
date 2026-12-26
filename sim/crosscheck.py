"""試作のルールと CPU（core.js）が rules.py と同じかを照合。強さ・四角ルール・種を変えた CPU 対局で、置いた順番・勝った人・そろった列まで比べる。使い方：python3 crosscheck.py（node が必要）"""
import json, os, random, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rules import *
here = os.path.dirname(os.path.abspath(__file__))
rr = random.Random(68); cases = []
L = ['easy', 'normal', 'strong']
for g in range(120):
    lv = [rr.choice(L), rr.choice(L)]; sq = rr.random() < 0.4; seed = rr.randrange(1, 10**9)
    st = new_game(seed, sq); planned = None; log = []
    while st['phase'] != 'over':
        if st['phase'] == 'give':
            p = cpu_give(st, lv[st['cur']], planned); give(st, p); log.append('g%d' % p); planned = None
        else:
            c, planned = cpu_place(st, lv[st['cur']]); place(st, c); log.append('p%d' % c)
    cases.append({'lv': lv, 'sq': sq, 'seed': seed, 'log': log, 'winner': st['winner'], 'draw': st['draw'], 'lines': [[l, [list(x) for x in s]] for l, s in st['lines']]})
js = r"""const R=require(process.argv[1]+'/core.js');let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const cs=JSON.parse(s);let bad=0,first='';
for(const c of cs){const st=R.playCpuGame(c.lv,c.seed,c.sq);const got={log:st.log,winner:st.winner,draw:st.draw,lines:st.lines};
for(const k of ['log','winner','draw','lines'])if(JSON.stringify(got[k])!==JSON.stringify(c[k])){bad++;if(!first)first=k+' seed '+c.seed+' '+JSON.stringify(got[k]).slice(0,90)+' / '+JSON.stringify(c[k]).slice(0,90)}}
console.log(`照合 ${cs.length}局（強さ3段階の組み合わせ、四角ルールあり・なし）：置いた順・渡した猫・勝ち負け・そろった列、食い違い ${bad}件 ${first}`)})"""
p = subprocess.run(['node', '-e', js, here], input=json.dumps(cases), capture_output=True, text=True)
print(p.stdout.strip() or p.stderr[:800])
