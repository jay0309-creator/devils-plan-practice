/* ===== 공통 ===== */
const R = Math.random;
const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
const pick = a => a[Math.floor(R() * a.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
const NOW = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/* ===== 포인트 오목 ===== */
const PG = (() => {
  const N = 19, SZ = N * N, DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
  const VAL = [0, 2, 12, 80, 600, 0], WIN = 100000, DEF = 1.15;
  const inb = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
  const newBoard = () => new Int8Array(SZ);
  const clampE = v => Math.max(-8000, Math.min(8000, v));

  function allTriplets(b) {
    const res = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const p = y * N + x; if (b[p]) continue;
      for (const [dx, dy] of DIRS) {
        const x2 = x + 2 * dx, y2 = y + 2 * dy; if (!inb(x2, y2)) continue;
        const p1 = (y + dy) * N + x + dx, p2 = y2 * N + x2;
        if (!b[p1] && !b[p2]) res.push([p, p1, p2]);
      }
    }
    return res;
  }
  // 3점이 직선/대각선으로 연속되고 모두 빈칸이면 정렬된 배열, 아니면 null
  function checkTriplet(b, pts) {
    if (pts.length !== 3 || new Set(pts).size !== 3 || pts.some(p => b[p])) return null;
    const c = pts.map(p => [p % N, Math.floor(p / N)]).sort((u, v) => u[0] - v[0] || u[1] - v[1]);
    const dx = c[1][0] - c[0][0], dy = c[1][1] - c[0][1];
    if (c[2][0] - c[1][0] !== dx || c[2][1] - c[1][1] !== dy) return null;
    if (!DIRS.some(([a, d]) => a === dx && d === dy)) return null;
    return c.map(([x, y]) => y * N + x);
  }
  // pts 중 색 c 돌을 지나는 '정확히 5목' 줄 목록 (6목 이상 제외)
  function fivesThrough(b, c, pts) {
    const seen = new Map();
    for (const p of pts) {
      if (b[p] !== c) continue;
      const x = p % N, y = (p - x) / N;
      for (let d = 0; d < 4; d++) {
        const [dx, dy] = DIRS[d];
        let sx = x, sy = y;
        while (inb(sx - dx, sy - dy) && b[(sy - dy) * N + sx - dx] === c) { sx -= dx; sy -= dy; }
        let len = 0, ex = sx, ey = sy; const line = [];
        while (inb(ex, ey) && b[ey * N + ex] === c) { line.push(ey * N + ex); len++; ex += dx; ey += dy; }
        if (len === 5) seen.set((sy * N + sx) * 4 + d, line);
      }
    }
    return [...seen.values()];
  }
  function windowsFor(pts) {
    const keys = new Set(), out = [];
    for (const p of pts) {
      const x = p % N, y = (p - x) / N;
      for (let d = 0; d < 4; d++) {
        const [dx, dy] = DIRS[d];
        for (let o = -1; o <= 5; o++) {
          const sx = x - o * dx, sy = y - o * dy;
          if (!inb(sx, sy) || !inb(sx + 4 * dx, sy + 4 * dy)) continue;
          const k = (sy * N + sx) * 4 + d; if (keys.has(k)) continue;
          keys.add(k); out.push(sx, sy, d);
        }
      }
    }
    return out;
  }
  function wscore(b, c, sx, sy, d) {
    const [dx, dy] = DIRS[d], o = 3 - c; let n = 0;
    for (let k = 0; k < 5; k++) { const v = b[(sy + k * dy) * N + sx + k * dx]; if (v === o) return 0; if (v === c) n++; }
    if (!n) return 0;
    const bx = sx - dx, by = sy - dy; if (inb(bx, by) && b[by * N + bx] === c) return 0;
    const ax = sx + 5 * dx, ay = sy + 5 * dy; if (inb(ax, ay) && b[ay * N + ax] === c) return 0;
    return VAL[n];
  }
  function localEval(b, me, W) {
    let s = 0; const op = 3 - me;
    for (let i = 0; i < W.length; i += 3) s += wscore(b, me, W[i], W[i + 1], W[i + 2]) - DEF * wscore(b, op, W[i], W[i + 1], W[i + 2]);
    return s;
  }
  // 8가지 결과(비트 i=1이면 me가 i번 칸 차지)의 평가값
  function outcomes(b, trip, me) {
    const op = 3 - me, W = windowsFor(trip), base = localEval(b, me, W), E = new Array(8);
    for (let o = 0; o < 8; o++) {
      for (let i = 0; i < 3; i++) b[trip[i]] = (o >> i & 1) ? me : op;
      const fm = fivesThrough(b, me, trip).length, fo = fivesThrough(b, op, trip).length;
      E[o] = fm > fo ? WIN : fo > fm ? -WIN : localEval(b, me, W) - base;
    }
    for (let i = 0; i < 3; i++) b[trip[i]] = 0;
    return E;
  }
  function nearMask(b, dist) {
    const m = new Uint8Array(SZ); let any = false;
    for (let p = 0; p < SZ; p++) if (b[p]) {
      any = true; const x = p % N, y = (p - x) / N;
      for (let yy = Math.max(0, y - dist); yy <= Math.min(N - 1, y + dist); yy++)
        for (let xx = Math.max(0, x - dist); xx <= Math.min(N - 1, x + dist); xx++) m[yy * N + xx] = 1;
    }
    return any ? m : null;
  }
  function candTriplets(b) {
    const all = allTriplets(b), m = nearMask(b, 2);
    if (!m) return all.filter(t => { const p = t[1], x = p % N, y = (p - x) / N; return Math.abs(x - 9) <= 2 && Math.abs(y - 9) <= 2; });
    const f = all.filter(t => m[t[0]] || m[t[1]] || m[t[2]]);
    return f.length ? f : all;
  }
  const ALLOC = {};
  function allocs(P) {
    P = Math.min(P, 45);
    if (ALLOC[P]) return ALLOC[P];
    const r = [];
    for (let a = 1; a <= P - 2; a++) for (let c = 1; a + c <= P - 1; c++) for (let d = 1; a + c + d <= P; d++) r.push([a, c, d]);
    return (ALLOC[P] = r);
  }
  function marg(E) {
    const m = [0, 0, 0];
    for (let i = 0; i < 3; i++) { let s1 = 0, s0 = 0; for (let o = 0; o < 8; o++) { const v = clampE(E[o]); if (o >> i & 1) s1 += v; else s0 += v; } m[i] = (s1 - s0) / 4; }
    return m;
  }
  function stakeOf(E) { const c = E.map(clampE); return Math.max(...c) - Math.min(...c); }
  // 상대(사람) 베팅 분포 샘플
  function oppModel(E, Popp, n) {
    const m = marg(E), stake = stakeOf(E), want = m.map(v => Math.max(0.5, v));
    const big = E.some(v => Math.abs(v) >= WIN / 2);
    const S = [];
    for (let k = 0; k < n; k++) {
      const frac = big ? 0.7 + 0.3 * R() : stake > 600 ? 0.4 + 0.6 * R() : 0.1 + 0.7 * R();
      const T = Math.max(3, Math.min(Popp, Math.round(3 + (Popp - 3) * frac)));
      const b = [1, 1, 1], extra = T - 3;
      if (R() < 0.3) {
        let i;
        if (R() < 0.7) { const w = want.map(v => v * (0.6 + 0.8 * R())); i = w.indexOf(Math.max(...w)); } else i = ri(0, 2);
        b[i] += extra;
      } else {
        const w = want.map(v => (v + stake * 0.03 + 1) * (0.4 + R()));
        const ws = w[0] + w[1] + w[2]; let given = 0;
        for (let i = 0; i < 3; i++) { const g = Math.floor(extra * w[i] / ws); b[i] += g; given += g; }
        while (given < extra) { b[ri(0, 2)]++; given++; }
      }
      S.push(b);
    }
    return S;
  }
  function bestBid(E, P, S, meSel, lam) {
    const A = allocs(P); let best = A[0], bu = -Infinity;
    for (const a of A) {
      let u = 0;
      for (const b of S) { let o = 0; for (let i = 0; i < 3; i++) if (a[i] > b[i] || (a[i] === b[i] && !meSel)) o |= 1 << i; u += E[o]; }
      u = u / S.length + lam * Math.floor((P - a[0] - a[1] - a[2]) / 2) + R() * 1e-6;
      if (u > bu) { bu = u; best = a; }
    }
    return { bet: best.slice(), u: bu };
  }
  function quickScore(E) { const c = E.map(clampE); let mean = 0; for (const v of c) mean += v; mean /= 8; return 0.5 * mean + 0.5 * c[7]; }
  let LAM = 80, TOPK = 10;
  // 단계별 설정 (0 하, 1 중, 2 중+, 3 상-, 4 상)
  const PCFG = [null, null, { samples: 30, lam: 20 }, { topk: 5, sSel: 40, samples: 60, lam: 50 }, { topk: 10, sSel: 60, samples: 120, lam: 80 }];

  // ctx: {myPts, oppPts(추정)}
  function aiSelect(b, me, level, ctx) {
    let C = candTriplets(b);
    if (!C.length) return null;
    if (level === 0) { if (R() < 0.25) C = allTriplets(b); return pick(C); }
    const scored = C.map(t => { const E = outcomes(b, t, me); return { t, E, s: quickScore(E) }; });
    if (level === 1) {
      for (const x of scored) x.s += (R() - 0.5) * Math.max(20, Math.abs(x.s) * 0.3);
      scored.sort((a, c) => c.s - a.s); return scored[0].t;
    }
    scored.sort((a, c) => c.s - a.s);
    if (level === 2) return scored[0].t;
    const cf = level === 4 ? { topk: TOPK, sSel: 60, lam: LAM } : PCFG[level];
    const top = scored.slice(0, cf.topk);
    let best = top[0].t, bu = -Infinity;
    for (const x of top) {
      const S = oppModel(x.E, ctx.oppPts, cf.sSel);
      const r = bestBid(x.E, ctx.myPts, S, true, cf.lam);
      if (r.u > bu) { bu = r.u; best = x.t; }
    }
    return best;
  }
  function aiBet(b, trip, me, level, ctx, meSel) {
    const P = ctx.myPts;
    if (level === 0) {
      const T = ri(3, Math.max(3, Math.floor(P * 0.7))); const a = [1, 1, 1];
      const E0 = outcomes(b, trip, me);
      if (E0.some(v => v <= -WIN / 2) && R() < 0.6) { // 상대 5목 위기면 가끔 한 칸에 몰아서 막기
        const m = marg(E0); a[m.indexOf(Math.max(...m))] += P - 3; return a;
      }
      for (let k = 3; k < T; k++) a[ri(0, 2)]++;
      return a;
    }
    const E = outcomes(b, trip, me);
    if (level === 1) {
      const m = marg(E).map(v => Math.max(1, Math.abs(v)));
      const big = E.some(v => Math.abs(v) >= WIN / 2), stake = stakeOf(E);
      const frac = big ? 1 : 0.3 + 0.7 * Math.min(1, stake / 1200);
      const T = Math.max(3, Math.min(P, Math.round(P * frac)));
      const a = [1, 1, 1], extra = T - 3, ms = m[0] + m[1] + m[2]; let given = 0;
      for (let i = 0; i < 3; i++) { const g = Math.floor(extra * m[i] / ms); a[i] += g; given += g; }
      while (given < extra) { a[m.indexOf(Math.max(...m))]++; given++; }
      return a;
    }
    const cf = level === 4 ? { samples: 120, lam: LAM } : PCFG[level];
    const S = oppModel(E, ctx.oppPts, cf.samples);
    return bestBid(E, P, S, meSel, cf.lam).bet;
  }
  // 라운드 결과 후 상대 점수 추정 갱신
  function estUpdate(est, myBet, winners, me, meSel) {
    let spend = 0;
    for (let i = 0; i < 3; i++) {
      if (winners[i] !== me) spend += myBet[i] + (meSel ? 0 : 1) + 1;
      else spend += Math.max(1, Math.round((myBet[i] - (meSel ? 1 : 0)) * 0.5));
    }
    est.carry = Math.floor(Math.max(0, est.pts - spend) / 2);
  }
  // 라운드 처리: bets[1], bets[2]; selector 1|2
  function resolve(b, trip, bets, selector) {
    const winners = [];
    for (let i = 0; i < 3; i++) {
      const a = bets[1][i], c = bets[2][i];
      const w = a > c ? 1 : c > a ? 2 : 3 - selector;
      b[trip[i]] = w; winners.push(w);
    }
    const f1 = fivesThrough(b, 1, trip), f2 = fivesThrough(b, 2, trip);
    const winner = f1.length > f2.length ? 1 : f2.length > f1.length ? 2 : 0;
    return { winners, winner, lines: winner === 1 ? f1 : winner === 2 ? f2 : [], tieFives: f1.length && f1.length === f2.length };
  }
  return { _set: (l, k) => { LAM = l; TOPK = k; }, N, SZ, newBoard, allTriplets, checkTriplet, candTriplets, fivesThrough, outcomes, aiSelect, aiBet, estUpdate, resolve, WIN };
})();

/* ===== 그라데이션 ===== */
const GR = (() => {
  const shade = i => Math.min(i, 6 - i); // 0=양 끝(가장 진함) … 3=가운데(가장 연함)
  let ALL = null, HARDPOOL = null;
  const sum = a => a.reduce((x, y) => x + y, 0);
  function all() {
    if (ALL) return ALL;
    const res = [], cur = [];
    (function rec(v, cnt, s) {
      if (cnt === 7) { res.push(cur.slice()); return; }
      if (v > 9) return;
      for (let k = 0; k <= 2 && cnt + k <= 7; k++) {
        if (s + k * v > 30) break;
        for (let j = 0; j < k; j++) cur.push(v);
        rec(v + 1, cnt + k, s + k * v);
        for (let j = 0; j < k; j++) cur.pop();
      }
    })(0, 0, 0);
    return (ALL = res);
  }
  function validate(vals) {
    if (vals.length !== 7) return '컵 7개를 모두 채워야 해요';
    const cnt = Array(10).fill(0); let s = 0;
    for (let i = 0; i < 7; i++) {
      const v = vals[i]; cnt[v]++;
      if (cnt[v] > 2) return '같은 숫자는 2개까지예요';
      if (i && vals[i] < vals[i - 1]) return '왼쪽부터 같거나 커져야 해요';
      s += v;
    }
    if (s > 30) return '합계가 30을 넘었어요';
    return null;
  }
  function prior(A) { const s = sum(A); return s === 30 ? 1 : s === 29 ? 0.6 : s === 28 ? 0.4 : s >= 25 ? 0.2 : 0.08; }
  // rev: [{s,v}] 공개된 컵들 → 위치 배정 가능 여부(가능하면 used 배열)
  function assign(A, rev, rnd) {
    const used = new Array(7).fill(false);
    function rec(k) {
      if (k === rev.length) return true;
      const { s, v } = rev[k];
      let opts = s === 3 ? [3] : [s, 6 - s];
      if (rnd && opts.length === 2 && R() < 0.5) opts = [opts[1], opts[0]];
      for (const p of opts) if (!used[p] && A[p] === v) { used[p] = true; if (rec(k + 1)) return true; used[p] = false; }
      return false;
    }
    return rec(0) ? used : null;
  }
  function consistent(rev) { return all().filter(A => assign(A, rev, false)); }
  function wpicker(list) {
    const w = list.map(prior), tot = w.reduce((a, b) => a + b, 0);
    return () => { let r = R() * tot; for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; } return list[list.length - 1]; };
  }
  function secondPick(cups, oppV, noise) {
    const est = oppV + (R() * 2 - 1) * noise;
    const sorted = cups.slice().sort((a, b) => a.v - b.v);
    for (const c of sorted) if (c.v > est) return c;
    return sorted[0];
  }
  function rm(arr, x) { const i = arr.indexOf(x); if (i >= 0) arr.splice(i, 1); }
  // 남은 라운드 시뮬레이션. 2=컴퓨터, 1=사람
  function rollout(aiC, huC, first, sa, sh) {
    while (aiC.length) {
      let a, h;
      if (first === 2) { a = pick(aiC); h = R() < 0.15 ? pick(huC) : secondPick(huC, a.v, 2.5); }
      else { h = pick(huC); a = R() < 0.1 ? pick(aiC) : secondPick(aiC, h.v, 1.5); }
      rm(aiC, a); rm(huC, h);
      if (a.v > h.v) { sa++; first = 2; } else if (h.v > a.v) { sh++; first = 1; }
    }
    return sa > sh ? 1 : sa === sh ? 0.5 : 0;
  }
  function hardPool() {
    if (HARDPOOL) return HARDPOOL;
    const cand = shuffle(all().filter(a => sum(a) >= 28)).slice(0, 160);
    const opps = all().filter(a => sum(a) >= 26);
    const toCups = A => A.map((v, p) => ({ v, s: shade(p) }));
    const sc = cand.map(A => {
      let w = 0;
      for (let k = 0; k < 120; k++) { const B = pick(opps); w += rollout(toCups(A), toCups(B), k % 2 ? 1 : 2, 0, 0); }
      return { A, w };
    }).sort((x, y) => y.w - x.w);
    return (HARDPOOL = sc.slice(0, 30).map(x => x.A));
  }
  function aiArrange(level) {
    const A = all();
    if (level === 0) return pick(A).slice();
    if (level === 1) return pick(A.filter(x => sum(x) >= 27)).slice();
    if (level === 2) return pick(A.filter(x => sum(x) >= 27)).slice();
    if (level === 3) return pick(A.filter(x => sum(x) >= 28)).slice();
    return pick(hardPool()).slice();
  }
  // my: [{v,used}] 위치순, hRev: 사람 공개 컵 [{s,v}], hCur: 이번 라운드 사람이 먼저 낸 컵 색(없으면 null)
  function aiChoose(level, my, hRev, hCur, score, first) {
    const avail = my.map((c, pos) => ({ pos, v: c.v, s: shade(pos), used: c.used })).filter(c => !c.used);
    if (level === 0 || avail.length === 1) return pick(avail).pos;
    const cons = consistent(hRev);
    if (!cons.length) return pick(avail).pos;
    const draw = wpicker(cons);
    if (level === 1) {
      if (hCur === null) return pick(avail).pos;
      const vals = [];
      for (let k = 0; k < 150; k++) {
        const A = draw(), used = assign(A, hRev, true); if (!used) continue;
        const opts = [0, 1, 2, 3, 4, 5, 6].filter(p => !used[p] && shade(p) === hCur);
        if (opts.length) vals.push(A[pick(opts)]);
      }
      const sorted = avail.slice().sort((a, b) => a.v - b.v);
      for (const c of sorted) { const p = vals.filter(v => c.v > v).length / Math.max(1, vals.length); if (p >= 0.6) return c.pos; }
      return sorted[0].pos;
    }
    const acts = []; const keys = new Set();
    for (const c of avail) { const k = c.v + '_' + c.s; if (!keys.has(k)) { keys.add(k); acts.push(c); } }
    const tot = new Array(acts.length).fill(0);
    const NS = [0, 0, 10, 40, 600][level];
    for (let k = 0; k < NS; k++) {
      const A = draw(), used = assign(A, hRev, true); if (!used) continue;
      let rem = [0, 1, 2, 3, 4, 5, 6].filter(p => !used[p]).map(p => ({ v: A[p], s: shade(p) }));
      let hc = null;
      if (hCur !== null) {
        const idx = rem.map((c, i) => i).filter(i => rem[i].s === hCur);
        if (!idx.length) continue;
        const i = pick(idx); hc = rem[i]; rem = rem.filter((_, j) => j !== i);
      }
      for (let a = 0; a < acts.length; a++) {
        const act = acts[a];
        const aiRest = avail.filter(c => c !== act).map(c => ({ v: c.v, s: c.s }));
        let h = hc, huRest;
        if (h) huRest = rem.slice();
        else { h = R() < 0.15 ? pick(rem) : secondPick(rem, act.v, 2.5); huRest = rem.filter(c => c !== h); }
        let sa = score.ai, sh = score.hu, nf = first;
        if (act.v > h.v) { sa++; nf = 2; } else if (h.v > act.v) { sh++; nf = 1; }
        tot[a] += rollout(aiRest, huRest, nf, sa, sh);
      }
    }
    let bi = 0; for (let a = 1; a < acts.length; a++) if (tot[a] > tot[bi]) bi = a;
    return acts[bi].pos;
  }
  return { shade, all, validate, aiArrange, aiChoose, sum };
})();

/* ===== 수식 신호등 ===== */
const EQ = (() => {
  const CH = '0123456789+-*/^=';
  const isD = c => c >= '0' && c <= '9';
  const LIM = 1e15;
  let ERR = '';
  const MSG = {
    lead: '두 자리 이상 수는 0으로 시작할 수 없어요', div0: '0으로 나눌 수 없어요', frac: '나눗셈은 나누어떨어져야 해요',
    zz: '0^0은 쓸 수 없어요', big: '수가 너무 커요 (1000조 초과)', edge: '숫자로 시작하고 숫자로 끝나야 해요', adj: '기호끼리 붙을 수 없어요'
  };
  function ipow(a, b) {
    if (a === 0 && b === 0) return -1;
    if (b === 0) return 1; if (a === 0 || a === 1) return a;
    let r = 1; for (let k = 0; k < b; k++) { r *= a; if (r > LIM) return -2; }
    return r;
  }
  function ev(s) {
    const n = s.length;
    if (!n || !isD(s[0]) || !isD(s[n - 1])) { ERR = 'edge'; return NaN; }
    const nums = [], ops = []; let i = 0;
    while (i < n) {
      let j = i; while (j < n && isD(s[j])) j++;
      if (j === i) { ERR = 'adj'; return NaN; }
      if (j - i > 1 && s[i] === '0') { ERR = 'lead'; return NaN; }
      const v = Number(s.slice(i, j)); if (v > LIM) { ERR = 'big'; return NaN; }
      nums.push(v);
      if (j < n) { ops.push(s[j]); j++; if (j < n && !isD(s[j])) { ERR = 'adj'; return NaN; } }
      i = j;
    }
    const n2 = [], o2 = []; i = 0;
    while (i < nums.length) {
      let j = i; while (j < ops.length && ops[j] === '^') j++;
      let v = nums[j];
      for (let k = j - 1; k >= i; k--) { v = ipow(nums[k], v); if (v < 0) { ERR = v === -1 ? 'zz' : 'big'; return NaN; } }
      n2.push(v); if (j < ops.length) o2.push(ops[j]); i = j + 1;
    }
    const n3 = [n2[0]], o3 = [];
    for (let k = 0; k < o2.length; k++) {
      const op = o2[k], b = n2[k + 1], t = n3.length - 1;
      if (op === '*') { const v = n3[t] * b; if (v > LIM) { ERR = 'big'; return NaN; } n3[t] = v; }
      else if (op === '/') { if (b === 0) { ERR = 'div0'; return NaN; } if (n3[t] % b !== 0) { ERR = 'frac'; return NaN; } n3[t] = n3[t] / b; }
      else { n3.push(b); o3.push(op); }
    }
    let acc = n3[0];
    for (let k = 0; k < o3.length; k++) { acc = o3[k] === '+' ? acc + n3[k + 1] : acc - n3[k + 1]; if (Math.abs(acc) > LIM) { ERR = 'big'; return NaN; } }
    return acc;
  }
  function validate(q) {
    if (q.length < 9) return '9칸을 모두 채워야 해요';
    if ((q.match(/=/g) || []).length !== 1) return '등호(=)는 정확히 1개여야 해요';
    for (let i = 1; i < 9; i++) if (!isD(q[i]) && !isD(q[i - 1])) return MSG.adj;
    if (!isD(q[0]) || !isD(q[8])) return MSG.edge;
    const [L, Rr] = q.split('=');
    const a = ev(L); if (isNaN(a)) return MSG[ERR] || '식이 올바르지 않아요';
    const b = ev(Rr); if (isNaN(b)) return MSG[ERR] || '식이 올바르지 않아요';
    if (a !== b) return `양변이 달라요 (${a} ≠ ${b})`;
    return null;
  }
  function feedback(g, s) {
    const res = [0, 0, 0, 0, 0, 0, 0, 0, 0], cnt = {};
    for (let i = 0; i < 9; i++) { if (g[i] === s[i]) res[i] = 2; else cnt[s[i]] = (cnt[s[i]] || 0) + 1; }
    for (let i = 0; i < 9; i++) if (res[i] !== 2 && cnt[g[i]] > 0) { res[i] = 1; cnt[g[i]]--; }
    return res;
  }
  function fbKey(g, s) { const f = feedback(g, s); let k = 0; for (let i = 0; i < 9; i++) k = k * 3 + f[i]; return k; }

  // 피드백 기록 → 제약조건
  function cons(hist, easy) {
    const allow = []; for (let i = 0; i < 9; i++) allow.push(new Set(CH));
    const minC = {}, maxC = {}; for (const c of CH) { minC[c] = 0; maxC[c] = 9; }
    for (const { g, fb } of hist) {
      if (!fb) continue;
      const nr = {}, red = {};
      for (let i = 0; i < 9; i++) { const c = g[i]; if (fb[i] > 0) nr[c] = (nr[c] || 0) + 1; else red[c] = 1; }
      for (let i = 0; i < 9; i++) { const c = g[i]; if (fb[i] === 2) allow[i] = new Set([c]); else if (!easy) allow[i].delete(c); }
      if (!easy) for (const c in nr) minC[c] = Math.max(minC[c], nr[c]);
      for (const c in red) { if (easy) { if (!nr[c]) maxC[c] = 0; } else maxC[c] = Math.min(maxC[c], nr[c] || 0); }
    }
    for (const c of CH) if (maxC[c] === 0) for (let i = 0; i < 9; i++) if (allow[i].size > 1) allow[i].delete(c);
    maxC['='] = 1; minC['='] = 1;
    return { allow: allow.map(s => [...s]), aset: allow, minC, maxC };
  }
  function countsOk(full, C) {
    const cnt = {}; for (const c of full) cnt[c] = (cnt[c] || 0) + 1;
    for (const c of CH) { const k = cnt[c] || 0; if (k < C.minC[c] || k > C.maxC[c]) return false; }
    return true;
  }
  let SHORT = null;
  function short() {
    if (SHORT) return SHORT;
    SHORT = new Map(); const A = '0123456789+-*/^';
    for (let len = 1; len <= 4; len++) {
      const tot = 15 ** len;
      for (let k = 0; k < tot; k++) {
        let s = '', x = k; for (let j = 0; j < len; j++) { s += A[x % 15]; x = Math.floor(x / 15); }
        const v = ev(s);
        if (!isNaN(v)) { const key = len + '|' + v; const l = SHORT.get(key); if (l) l.push(s); else SHORT.set(key, [s]); }
      }
    }
    return SHORT;
  }
  const SPLITW = [0, 1, 1, 2, 3, 4, 4, 2];
  // 제약조건을 만족하는 올바른 수식 후보 탐색기
  function Searcher(C, target, budgetMs) {
    const SH = short();
    const out = [], seen = new Set();
    const splits = [];
    for (let e = 1; e <= 7; e++) {
      if (!C.aset[e].has('=')) continue;
      let ok = true; for (let i = 0; i < 9; i++) if (i !== e && C.allow[i].length === 1 && C.allow[i][0] === '=') { ok = false; break; }
      if (!ok) continue;
      const lhs = [], rhs = []; for (let i = 0; i < e; i++) lhs.push(i); for (let i = e + 1; i < 9; i++) rhs.push(i);
      const longIsL = e >= 8 - e, longP = longIsL ? lhs : rhs, shortP = longIsL ? rhs : lhs;
      const allowL = longP.map(p => C.allow[p].filter(c => c !== '='));
      let est = 1; for (const a of allowL) est *= Math.max(1, a.length);
      splits.push({ e, longP, shortP, longIsL, allowL, est, w: SPLITW[e] });
    }
    const used = {}; for (const c of CH) used[c] = 0;
    const buf = []; let cap = Infinity;
    function leaf(sp) {
      const ls = buf.join(''), v = ev(ls); if (isNaN(v)) return;
      let list = SH.get(sp.shortP.length + '|' + v); if (!list) return;
      if (list.length > cap) { const l2 = []; for (let k = 0; k < cap; k++) l2.push(pick(list)); list = l2; }
      for (const t of list) {
        let ok = true;
        for (let j = 0; j < t.length; j++) if (!C.aset[sp.shortP[j]].has(t[j])) { ok = false; break; }
        if (!ok) continue;
        const full = sp.longIsL ? ls + '=' + t : t + '=' + ls;
        if (seen.has(full) || !countsOk(full, C)) continue;
        seen.add(full); out.push(full);
      }
    }
    function order(opts) {
      const o = shuffle(opts.slice());
      if (R() < 0.45) o.sort((a, b) => (isD(a) ? 1 : 0) - (isD(b) ? 1 : 0));
      return o;
    }
    function dfs(sp, k, prevD, prev2D, prevC, bud, rnd) {
      if (bud.n <= 0) return; bud.n--;
      const L = sp.allowL.length;
      if (k === L) { leaf(sp); if (rnd) bud.n = 0; return; }
      const opts = rnd ? order(sp.allowL[k]) : sp.allowL[k];
      for (const c of opts) {
        const d = isD(c);
        if (!d) { if (k === 0 || k === L - 1 || !prevD) continue; }
        else if (k > 0 && prevC === '0' && (k === 1 || !prev2D)) continue;
        if (used[c] + 1 > C.maxC[c]) continue;
        used[c]++; buf[k] = c;
        dfs(sp, k + 1, d, prevD, c, bud, rnd);
        used[c]--;
        if (bud.n <= 0) return;
      }
    }
    const totEst = splits.reduce((a, s) => a + s.est, 0);
    const t0 = NOW(); let phase = splits.length ? (totEst <= 3e5 ? 'ex' : 'rand') : 'done';
    const wsum = splits.reduce((a, s) => a + s.w, 0);
    function pickSplit() { let r = R() * wsum; for (const s of splits) { r -= s.w; if (r <= 0) return s; } return splits[splits.length - 1]; }
    function step(ms) {
      const ts = NOW();
      if (phase === 'ex') {
        for (const sp of splits) { buf.length = sp.allowL.length; dfs(sp, 0, false, false, '', { n: 4e6 }, false); }
        phase = 'done'; return true;
      }
      if (phase === 'rand') {
        cap = 6;
        while (NOW() - ts < ms) {
          for (let r = 0; r < 60; r++) { const sp = pickSplit(); buf.length = sp.allowL.length; dfs(sp, 0, false, false, '', { n: 30 }, true); }
          if (out.length >= target || NOW() - t0 > budgetMs) {
            if (!out.length) { phase = 'ex2'; return false; }
            phase = 'done'; return true;
          }
        }
        return false;
      }
      if (phase === 'ex2') { // 후보를 못 찾았을 때: 작은 분할부터 끝까지 탐색
        cap = Infinity;
        const sorted = splits.slice().sort((a, b) => a.est - b.est);
        const bud = { n: 3e6 };
        for (const sp of sorted) { buf.length = sp.allowL.length; dfs(sp, 0, false, false, '', bud, false); if (out.length >= target || bud.n <= 0) break; }
        phase = 'done'; return true;
      }
      return true;
    }
    return { step, out, get done() { return phase === 'done'; }, get exact() { return totEst <= 3e5; } };
  }
  function runSync(s) { while (!s.done) s.step(50); return s.out; }

  function chooseGuess(pool, level) {
    if (!pool.length) return null;
    if (level < 2 || pool.length <= 2) return pick(pool);
    const [nS, nG] = [null, null, [80, 20], [150, 60], [300, 120]][level];
    const S = pool.length > nS ? shuffle(pool.slice()).slice(0, nS) : pool;
    const G = S.length > nG ? shuffle(S.slice()).slice(0, nG) : S;
    let best = G[0], bh = -1;
    for (const g of G) {
      const m = new Map();
      for (const s of S) { const k = fbKey(g, s); m.set(k, (m.get(k) || 0) + 1); }
      let h = 0; for (const c of m.values()) { const p = c / S.length; h -= p * Math.log2(p); }
      h += R() * 1e-6;
      if (h > bh) { bh = h; best = g; }
    }
    return best;
  }
  function fallbackGuess(C) {
    let s = '';
    for (let i = 0; i < 9; i++) { const a = C.allow[i].filter(c => c !== '=' || i === 5); s += a.length ? pick(a) : '1'; }
    return s;
  }
  const LV = [{ easy: true, target: 60, ms: 350 }, { easy: false, target: 120, ms: 600 }, { easy: false, target: 100, ms: 600 }, { easy: false, target: 200, ms: 850 }, { easy: false, target: 300, ms: 1100 }];
  // 컴퓨터 추측 (비동기): hist=[{g,fb}] 컴퓨터가 한 추측 기록
  function aiGuessAsync(hist, level, cb) {
    const cfg = LV[level], C = cons(hist, cfg.easy);
    const s = Searcher(C, cfg.target, cfg.ms); let stop = false;
    (function tick() {
      if (stop) return;
      s.step(25);
      if (s.done) { cb(chooseGuess(s.out, level) || fallbackGuess(C)); return; }
      setTimeout(tick, 0);
    })();
    return () => { stop = true; };
  }
  function aiGuessSync(hist, level) {
    const cfg = LV[level], C = cons(hist, cfg.easy);
    return chooseGuess(runSync(Searcher(C, cfg.target, cfg.ms)), level) || fallbackGuess(C);
  }
  function randomEquation(level) {
    const C = cons([], false);
    const pool = runSync(Searcher(C, 400, 400));
    let p = pool;
    const plain = s => !/(\D|^)0(\D|$)/.test(s);
    if (level === 0) p = pool.filter(s => !/[*/^]/.test(s) && /=\d+$/.test(s) && plain(s));
    else if (level === 1) p = pool.filter(plain);
    else if (level >= 3) p = pool.filter(s => new Set(s.replace(/[\d=]/g, '')).size >= 2);
    if (!p.length) p = pool;
    return pick(p);
  }
  return { CH, isD, ev, validate, feedback, cons, Searcher, runSync, aiGuessAsync, aiGuessSync, randomEquation, short };
})();

if (typeof module !== 'undefined') module.exports = { PG, GR, EQ };
