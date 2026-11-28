/* ===== 비밀 코드: 덱·조건·문제 생성 ===== */
const SC = (() => {
  const SUITS = ['♠', '♥', '◆', '♣'], SUITN = ['스페이드', '하트', '다이아', '클로버'];
  const COLN = ['빨강', '파랑', '초록', '노랑'];
  const POS = ['첫 번째', '두 번째', '세 번째', '네 번째'];
  const RK = ['가장 작은', '두 번째로 작은', '세 번째로 작은', '가장 큰'];
  const FR = ['가장 많은', '두 번째로 많은', '세 번째로 많은', '가장 적은'];
  const VOW = new Set([0, 4, 8, 14, 20]);
  const L = i => String.fromCharCode(65 + i);
  const ri = n => Math.floor(Math.random() * n);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const COMBOS = [];
  for (let a = 0; a < 26; a++) for (let b = a + 1; b < 26; b++) for (let c = b + 1; c < 26; c++) for (let d = c + 1; d < 26; d++) COMBOS.push([a, b, c, d]);

  const sum = cs => cs.reduce((s, c) => s + c.n, 0);
  const kinds = (cs, a) => new Set(cs.map(c => c[a])).size;
  const cnt = (cs, a, v) => { let k = 0; for (const c of cs) if (c[a] === v) k++; return k; };
  const byNum = cs => cs.slice().sort((x, y) => x.n - y.n || x.i - y.i);
  const tag = c => `${L(c.i)}(${c.n})`;

  function counts(D, a) { const k = [0, 0, 0, 0]; for (const c of D) k[c[a]]++; return k; }
  function newDeck() {
    for (; ;) {
      const D = Array.from({ length: 26 }, (_, i) => ({ i, n: 1 + ri(20), s: ri(4), c: ri(4) }));
      const cc = counts(D, 'c'), sc = counts(D, 's');
      // 전체 빈도 순위가 겹치지 않아야 '가장 많은 색' 같은 조건이 하나로 정해짐
      if (new Set(cc).size === 4 && new Set(sc).size === 4 && Math.min(...cc, ...sc) >= 3) return D;
    }
  }
  function stats(D) {
    const cc = counts(D, 'c'), sc = counts(D, 's');
    const rank = k => { const o = [0, 1, 2, 3].sort((x, y) => k[y] - k[x]), r = []; o.forEach((v, i) => r[v] = i); return r; };
    return { cc, sc, cRank: rank(cc), sRank: rank(sc) };
  }
  const pick2 = () => { const i = ri(4); let j = ri(3); if (j >= i) j++; return i < j ? [i, j] : [j, i]; };

  // 정답 tc(알파벳 순 4장)에 대해 참인 조건 후보들
  function genConds(D, tc, ST) {
    const out = [], add = (id, k, t, f, ex) => out.push({ id, k, t, f, ex });
    const ns = tc.map(c => c.n), S = sum(tc);
    add('sum', 1, `숫자 합이 ${S}`, cs => sum(cs) === S, cs => `${cs.map(c => c.n).join(' + ')} = ${sum(cs)}`);
    { const up = Math.random() < .5, b = up ? S - 1 - ri(5) : S + 1 + ri(5);
      add('sumR', 1, `숫자 합이 ${b} ${up ? '이상' : '이하'}`, up ? cs => sum(cs) >= b : cs => sum(cs) <= b, cs => `합 ${sum(cs)}`); }
    { const k = kinds(tc, 'c'); add('ck', 1, `색이 ${k}종류`, cs => kinds(cs, 'c') === k, cs => cs.map(c => COLN[c.c]).join('·')); }
    { const k = kinds(tc, 's'); add('sk', 1, `문양이 ${k}종류`, cs => kinds(cs, 's') === k, cs => cs.map(c => SUITS[c.s]).join(' ')); }
    { const x = ri(4), m = cnt(tc, 'c', x);
      add('cc', 1, m ? `${COLN[x]} 카드가 정확히 ${m}장` : `${COLN[x]} 카드는 없어요`, cs => cnt(cs, 'c', x) === m, cs => `${COLN[x]} ${cnt(cs, 'c', x)}장`); }
    { const x = ri(4), m = cnt(tc, 's', x);
      add('scn', 1, m ? `${SUITS[x]} 카드가 정확히 ${m}장` : `${SUITS[x]} 카드는 없어요`, cs => cnt(cs, 's', x) === m, cs => `${SUITS[x]} ${cnt(cs, 's', x)}장`); }
    { const ev = cs => cs.filter(c => c.n % 2 === 0).length, m = ev(tc);
      add('ev', 1, m ? `짝수 카드가 ${m}장` : '짝수 카드는 없어요', cs => ev(cs) === m, cs => `짝수 ${ev(cs)}장 (${cs.filter(c => c.n % 2 === 0).map(tag).join(', ') || '없음'})`); }
    { const vw = cs => cs.filter(c => VOW.has(c.i)).length, m = vw(tc);
      add('vw', 1, m ? `모음(A·E·I·O·U) 카드가 ${m}장` : '모음(A·E·I·O·U) 카드는 없어요', cs => vw(cs) === m, cs => `모음 ${vw(cs)}장`); }
    { const dif = cs => new Set(cs.map(c => c.n)).size === 4, d = dif(tc);
      add('dif', 1, d ? '숫자가 모두 달라요' : '숫자가 같은 카드가 있어요', cs => dif(cs) === d, cs => cs.map(c => c.n).join(', ')); }
    { const x = tc[ri(4)]; add('has', 0, `${L(x.i)} 카드가 들어 있어요`, cs => cs.includes(x), () => `${L(x.i)} 포함`); }
    { const [i, j] = pick2(), d = Math.abs(ns[i] - ns[j]);
      add('pd', 2, `${POS[i]} 카드와 ${POS[j]} 카드의 숫자 차이가 ${d}`, cs => Math.abs(cs[i].n - cs[j].n) === d, cs => `${tag(cs[i])}, ${tag(cs[j])} → 차이 ${Math.abs(cs[i].n - cs[j].n)}`); }
    { const [i, j] = pick2(), r = Math.sign(ns[i] - ns[j]);
      add('pc', 2, r ? `${POS[i]} 카드 숫자가 ${POS[j]} 카드보다 ${r > 0 ? '커요' : '작아요'}` : `${POS[i]} 카드와 ${POS[j]} 카드의 숫자가 같아요`, cs => Math.sign(cs[i].n - cs[j].n) === r, cs => `${tag(cs[i])}, ${tag(cs[j])}`); }
    { const [i, j] = pick2(), P = ns[i] * ns[j], up = Math.random() < .5, w = Math.ceil(P / 5) + 1, b = up ? Math.max(1, P - ri(w)) : P + ri(w);
      add('pp', 2, `${POS[i]} 카드와 ${POS[j]} 카드 숫자의 곱이 ${b} ${up ? '이상' : '이하'}`, up ? cs => cs[i].n * cs[j].n >= b : cs => cs[i].n * cs[j].n <= b, cs => `${cs[i].n} × ${cs[j].n} = ${cs[i].n * cs[j].n}`); }
    { const mm = cs => { const b = byNum(cs); return b[0].n + b[3].n; }, v = mm(tc), up = Math.random() < .5, b = up ? v - ri(4) : v + ri(4);
      add('mm', 2, `가장 큰 숫자와 가장 작은 숫자의 합이 ${b} ${up ? '이상' : '이하'}`, up ? cs => mm(cs) >= b : cs => mm(cs) <= b, cs => { const o = byNum(cs); return `${o[3].n} + ${o[0].n} = ${o[3].n + o[0].n}`; }); }
    { const rg = cs => { const b = byNum(cs); return b[3].n - b[0].n; }, v = rg(tc);
      add('rg', 2, `가장 큰 숫자와 가장 작은 숫자의 차이가 ${v}`, cs => rg(cs) === v, cs => { const o = byNum(cs); return `${o[3].n} − ${o[0].n} = ${o[3].n - o[0].n}`; }); }
    { const x = tc[ri(4)].c, cs2 = cs => cs.filter(c => c.c === x).reduce((s, c) => s + c.n, 0), v = cs2(tc);
      add('csum', 2, `${COLN[x]} 카드 숫자의 합이 ${v}`, cs => cs2(cs) === v, cs => `${COLN[x]}: ${cs.filter(c => c.c === x).map(c => c.n).join(' + ') || '없음'} = ${cs2(cs)}`); }
    { const i = ri(4), r = ST.cRank[tc[i].c];
      add('pcs', 2, `${POS[i]} 카드의 색은 전체 26장에서 ${FR[r]} 색`, cs => ST.cRank[cs[i].c] === r, cs => `${L(cs[i].i)}: ${COLN[cs[i].c]} (전체 ${ST.cc[cs[i].c]}장)`); }
    { const k = ri(4), r = ST.sRank[byNum(tc)[k].s];
      add('rs', 3, `숫자가 ${RK[k]} 카드의 문양은 전체 26장에서 ${FR[r]} 문양`, cs => ST.sRank[byNum(cs)[k].s] === r, cs => { const v = byNum(cs)[k]; return `${tag(v)}: ${SUITS[v.s]} (전체 ${ST.sc[v.s]}장)`; }); }
    { const k = ri(4), r = ST.cRank[byNum(tc)[k].c];
      add('rc', 3, `숫자가 ${RK[k]} 카드의 색은 전체 26장에서 ${FR[r]} 색`, cs => ST.cRank[byNum(cs)[k].c] === r, cs => { const v = byNum(cs)[k]; return `${tag(v)}: ${COLN[v.c]} (전체 ${ST.cc[v.c]}장)`; }); }
    { const k = ri(4), p = tc.indexOf(byNum(tc)[k]);
      add('rp', 3, `숫자가 ${RK[k]} 카드는 알파벳 순서로 ${POS[p]} 카드`, cs => byNum(cs)[k] === cs[p], cs => `${RK[k]}: ${tag(byNum(cs)[k])}`); }
    return out;
  }

  // 단계별 문제 성격: kmax 조건 복잡도 상한, has 포함 카드 조건 허용, prune 불필요 조건 제거, need3 통계 조건 필수
  const LCFG = [
    { kmax: 1, has: true, minC: 4, maxC: 7, prune: false, need3: false, w: [3, 1, 0, 0], sumR: 0 },
    { kmax: 2, has: false, minC: 5, maxC: 7, prune: false, need3: false, w: [0, 1, .45, 0], sumR: 0 },
    { kmax: 2, has: false, minC: 5, maxC: 6, prune: true, need3: false, w: [0, 1, .8, 0], sumR: 0 },
    { kmax: 3, has: false, minC: 5, maxC: 6, prune: true, need3: true, w: [0, 1, 1, .8], sumR: .3 },
    { kmax: 3, has: false, minC: 5, maxC: 6, prune: true, need3: true, w: [0, .6, 1, 1], sumR: .6 }
  ];
  function makePuzzle(D, level) {
    const cf = LCFG[Math.max(0, Math.min(4, level))], ST = stats(D);
    const CC = COMBOS.map(t => t.map(i => D[i]));
    const filt = (idx, f) => idx.filter(x => f(CC[x]));
    const all = COMBOS.map((_, i) => i);
    let best = null;
    for (let tries = 0; tries < 300; tries++) {
      const T = COMBOS[ri(COMBOS.length)], tc = T.map(i => D[i]);
      const pool = genConds(D, tc, ST).filter(c => c.k <= cf.kmax && (c.k > 0 || cf.has));
      const sumId = Math.random() < cf.sumR ? 'sumR' : 'sum';
      const head = [pool.find(c => c.id === sumId)];
      if (cf.need3) { const k3 = shuffle(pool.filter(c => c.k === 3)); if (k3.length) head.push(k3[0]); }
      if (cf.has) head.push(pool.find(c => c.id === 'has'));
      const rest = pool.filter(c => !head.includes(c) && c.id !== 'sum' && c.id !== 'sumR' && c.id !== 'has')
        .map(c => [c, Math.random() * (cf.w[c.k] || .01)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
      let cand = all, chosen = [];
      for (const c of [...head, ...rest]) {
        const nc = filt(cand, c.f);
        if (nc.length < cand.length) { chosen.push(c); cand = nc; }
        if (cand.length === 1) break;
      }
      if (cand.length !== 1) continue;
      if (cf.prune) {
        for (const c of chosen.slice().reverse()) {
          if (c === head[0] || chosen.length <= 2) continue;
          const others = chosen.filter(x => x !== c);
          let idx = all; for (const o of others) idx = filt(idx, o.f);
          if (idx.length === 1) chosen = others;
        }
      }
      if (cf.need3 && !chosen.some(c => c.k === 3)) continue;
      if (chosen.length > cf.maxC) { if (!best || chosen.length < best.conds.length) best = { T, conds: chosen }; continue; }
      // 너무 적으면 정답에 맞는 보조 조건을 덧붙임
      for (const c of rest) { if (chosen.length >= cf.minC) break; if (!chosen.includes(c)) chosen.push(c); }
      return finish(T, chosen);
    }
    return finish(best.T, best.conds);
  }
  function finish(T, conds) {
    const head = conds.filter(c => c.id === 'sum' || c.id === 'sumR');
    const tail = shuffle(conds.filter(c => !head.includes(c))).sort((a, b) => a.k - b.k);
    return { T: T.slice(), conds: head.concat(tail) };
  }
  function check(D, P, A) { const cs = A.slice().sort((a, b) => a - b).map(i => D[i]); return P.conds.map(c => c.f(cs)); }
  function solutions(D, P) {
    const out = []; for (const t of COMBOS) { const cs = t.map(i => D[i]); if (P.conds.every(c => c.f(cs))) out.push(t); } return out;
  }
  // 컴퓨터 오답: 조건 하나만 어긋나는 그럴듯한 조합
  function wrongAnswer(D, P) {
    const near = [];
    for (const t of COMBOS) {
      const cs = t.map(i => D[i]); let bad = 0;
      for (const c of P.conds) if (!c.f(cs) && ++bad > 1) break;
      if (bad === 1) near.push(t);
    }
    if (near.length) return near[ri(near.length)];
    for (; ;) { const t = COMBOS[ri(COMBOS.length)]; if (t.join() !== P.T.join()) return t; }
  }
  const AIT = [[330, 480], [220, 330], [150, 230], [100, 160], [60, 100]];
  const AIW = [.4, .3, .2, .12, .06];
  function aiPlan(level) { const [a, b] = AIT[level]; return { ms: Math.round((a + Math.random() * (b - a)) * 1000), ok: Math.random() >= AIW[level] }; }
  return { SUITS, SUITN, COLN, L, VOW, COMBOS, newDeck, stats, genConds, makePuzzle, check, solutions, wrongAnswer, aiPlan, byNum, sum, kinds, AIT, AIW };
})();
if (typeof module !== 'undefined') module.exports = { SC };
