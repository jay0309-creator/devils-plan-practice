/* ===== 벽바둑 2 (1:1) ===== */
const WG = (() => {
  const N = 7, SZ = 49;
  const DR = [-1, 0, 1, 0], DC = [0, 1, 0, -1]; // 0 위, 1 오른쪽, 2 아래, 3 왼쪽
  const rc = p => [Math.floor(p / N), p % N];
  // 선공(1) 원형 말 B2·F6, 후공(2) 원형 말 F2·B6 — 시즌2 1:1 고정 자리 준용(가정)
  const FIXED = { 1: [1 * N + 1, 5 * N + 5], 2: [1 * N + 5, 5 * N + 1] };
  function newState() {
    return { H: new Uint8Array(42), V: new Uint8Array(42), brk: { 1: true, 2: true }, pcs: [
      { p: FIXED[1][0], t: 'o', o: 1 }, { p: FIXED[1][1], t: 'o', o: 1 },
      { p: FIXED[2][0], t: 'o', o: 2 }, { p: FIXED[2][1], t: 'o', o: 2 }] };
  }
  const clone = s => ({ H: s.H.slice(), V: s.V.slice(), brk: { ...s.brk }, pcs: s.pcs.map(x => ({ ...x })) });
  // 벽 배열 위치 (가장자리면 -1)
  function wallRef(p, s) {
    const [r, c] = rc(p);
    if (s === 0) return r === 0 ? null : ['H', (r - 1) * N + c];
    if (s === 2) return r === N - 1 ? null : ['H', r * N + c];
    if (s === 3) return c === 0 ? null : ['V', r * 6 + c - 1];
    return c === N - 1 ? null : ['V', r * 6 + c];
  }
  function isWall(st, p, s) { const w = wallRef(p, s); return !w || st[w[0]][w[1]] > 0; }
  function canBuild(st, p, s) { const w = wallRef(p, s); return !!w && !st[w[0]][w[1]]; }
  function setWall(st, p, s, o) { const w = wallRef(p, s); st[w[0]][w[1]] = o; }
  const occ = st => { const m = new Int8Array(SZ); for (const x of st.pcs) m[x.p] = x.o; return m; };
  function step(st, p, s, O) {
    if (isWall(st, p, s)) return -1;
    const [r, c] = rc(p), q = (r + DR[s]) * N + c + DC[s];
    return O[q] ? -1 : q;
  }
  // 말 i의 도착 가능 칸 (도착 후 벽을 세울 면이 있어야 함)
  function dests(st, i, O) {
    O = O || occ(st);
    const x = st.pcs[i], out = new Set();
    O[x.p] = 0;
    for (let s = 0; s < 4; s++) {
      const a = step(st, x.p, s, O); if (a < 0) continue;
      out.add(a);
      if (x.t === 's') { const b = step(st, a, s, O); if (b >= 0) out.add(b); }
      else for (const t of [(s + 1) % 4, (s + 3) % 4]) { const b = step(st, a, t, O); if (b >= 0) out.add(b); }
    }
    O[x.p] = x.o;
    return [...out].filter(q => [0, 1, 2, 3].some(s => canBuild(st, q, s)));
  }
  // 벽 부수기 이동: 경로에서 벽 하나를 부수고 그 벽을 지나 도착하는 칸들 [{q, b:[배열,번호]}]
  function brkDests(st, i, O) {
    O = O || occ(st);
    const x = st.pcs[i], out = [], seen = new Set();
    function stepB(p, s, allow) {
      const w = wallRef(p, s); if (!w) return null;
      const walled = st[w[0]][w[1]] > 0; if (walled && !allow) return null;
      const [r, c] = rc(p), q = (r + DR[s]) * N + c + DC[s];
      if (O[q]) return null;
      return { q, b: walled ? w : null };
    }
    function add(q, b) {
      if (!b) return; const k = q + ':' + b.join(); if (seen.has(k)) return;
      const old = st[b[0]][b[1]]; st[b[0]][b[1]] = 0;
      const ok = [0, 1, 2, 3].some(s => canBuild(st, q, s)); st[b[0]][b[1]] = old;
      if (ok) { seen.add(k); out.push({ q, b }); }
    }
    O[x.p] = 0;
    for (let s = 0; s < 4; s++) {
      const a = stepB(x.p, s, true); if (!a) continue;
      add(a.q, a.b);
      const nexts = x.t === 's' ? [s] : [(s + 1) % 4, (s + 3) % 4];
      for (const t of nexts) { const c2 = stepB(a.q, t, !a.b); if (c2) add(c2.q, a.b || c2.b); }
    }
    O[x.p] = x.o;
    return out;
  }
  function actions(st, o) {
    const O = occ(st), acts = [];
    st.pcs.forEach((x, i) => {
      if (x.o !== o) return;
      for (const q of dests(st, i, O)) for (let s = 0; s < 4; s++) if (canBuild(st, q, s)) acts.push([i, q, s, null]);
      if (st.brk[o]) for (const d of brkDests(st, i, O)) {
        const old = st[d.b[0]][d.b[1]]; st[d.b[0]][d.b[1]] = 0;
        for (let s = 0; s < 4; s++) if (canBuild(st, d.q, s)) acts.push([i, d.q, s, d.b]);
        st[d.b[0]][d.b[1]] = old;
      }
    });
    return acts;
  }
  function apply(st, a, o) {
    if (a[3]) { st[a[3][0]][a[3][1]] = 0; st.brk[o] = false; }
    st.pcs[a[0]].p = a[1]; setWall(st, a[1], a[2], o);
  }
  // 구역 나누기
  function regions(st) {
    const id = new Int8Array(SZ).fill(-1), regs = [];
    for (let p = 0; p < SZ; p++) {
      if (id[p] >= 0) continue;
      const R = { cells: [], owners: new Set() }, stack = [p]; id[p] = regs.length;
      while (stack.length) {
        const u = stack.pop(); R.cells.push(u);
        for (let s = 0; s < 4; s++) { if (isWall(st, u, s)) continue; const [r, c] = rc(u), v = (r + DR[s]) * N + c + DC[s]; if (id[v] < 0) { id[v] = regs.length; stack.push(v); } }
      }
      regs.push(R);
    }
    for (const x of st.pcs) regs[id[x.p]].owners.add(x.o);
    return { regs, id };
  }
  function score(st) {
    const { regs, id } = regions(st);
    const res = { 1: 0, 2: 0, big: { 1: 0, 2: 0 }, over: true, id, regs };
    for (const R of regs) {
      if (R.owners.size > 1) res.over = false;
      if (R.owners.size === 1) { const o = [...R.owners][0]; res[o] += R.cells.length; res.big[o] = Math.max(res.big[o], R.cells.length); }
    }
    return res;
  }
  // 종료 판정: 모든 말이 갈라졌거나, 남은 섞인 구역이 모두 '굳었을' 때
  // 굳은 구역 = 그 안의 말이 하나도 (일반 이동으로) 움직일 수 없는 섞인 구역. 더는 바뀔 수 없으므로 갈라진 것으로 보고,
  // 그 구역은 각 말이 선 칸만 그 말의 점수로 계산. 방송 규칙처럼 벽 부수기가 남아 있어도 게임은 끝남
  function ended(st) {
    const sc = score(st);
    if (sc.over) return sc;
    const O = occ(st);
    const canMove = i => dests(st, i, O).length > 0;
    for (const R of sc.regs) if (R.owners.size > 1) {
      const rid = sc.id[R.cells[0]];
      if (st.pcs.some((x, i) => sc.id[x.p] === rid && canMove(i))) return null;
    }
    for (const R of sc.regs) if (R.owners.size > 1) for (const x of st.pcs) if (sc.id[x.p] === sc.id[R.cells[0]]) { sc[x.o]++; sc.big[x.o] = Math.max(sc.big[x.o], 1); }
    sc.over = true; sc.stuck = true; return sc;
  }
  function winner(sc) {
    if (sc[1] !== sc[2]) return sc[1] > sc[2] ? 1 : 2;
    if (sc.big[1] !== sc.big[2]) return sc.big[1] > sc.big[2] ? 1 : 2;
    return 0;
  }
  // 보로노이식 영역 추정: 더 가까운 쪽이 차지할 칸 수 차이
  function voronoi(st, me) {
    const O = occ(st), d = [new Int16Array(SZ).fill(99), new Int16Array(SZ).fill(99)];
    for (const o of [1, 2]) {
      const D = d[o - 1], q = [];
      for (const x of st.pcs) if (x.o === o) { D[x.p] = 0; q.push(x.p); }
      for (let h = 0; h < q.length; h++) {
        const u = q[h];
        for (let s = 0; s < 4; s++) {
          if (isWall(st, u, s)) continue;
          const [r, c] = rc(u), v = (r + DR[s]) * N + c + DC[s];
          if (O[v] || D[v] <= D[u] + 1) continue;
          D[v] = D[u] + 1; q.push(v);
        }
      }
    }
    let m = 0, t = 0;
    for (let p = 0; p < SZ; p++) {
      const a = d[me - 1][p], b = d[2 - me][p];
      if (a < b) m++; else if (b < a) t++;
    }
    return m - t;
  }
  function evalState(st, me) {
    const sc = score(st);
    if (sc.over) { const w = winner(sc); return (sc[me] - sc[3 - me]) * 100 + (w === me ? 5000 : w ? -5000 : 0); }
    return voronoi(st, me) * 10 + ((st.brk[me] ? 1 : 0) - (st.brk[3 - me] ? 1 : 0)) * 15 + (Math.random() - 0.5) * 0.01;
  }
  // 컴퓨터 행동 선택 (level 0 하, 1 중, 2 상)
  function aiAction(st, me, level) {
    const acts = actions(st, me);
    if (!acts.length) return null;
    if (level === 0) {
      if (Math.random() < 0.5) return acts[Math.floor(Math.random() * acts.length)];
    }
    const scored = acts.map(a => { const s2 = clone(st); apply(s2, a, me); return { a, v: evalState(s2, me), s2 }; });
    scored.sort((x, y) => y.v - x.v);
    if (level === 0) return scored[Math.floor(Math.random() * Math.min(6, scored.length))].a;
    if (level === 1) { const k = Math.min(3, scored.length); return scored[Math.floor(Math.random() * k)].a; }
    if (level === 2) return scored[0].a;
    const op = 3 - me;
    if (level === 4) { // 3수 읽기: 내 수 → 상대 유력 응수 8개 → 내 최선 응수
      let best = scored[0].a, bv = -Infinity;
      for (const c of scored.slice(0, 10)) {
        if (score(c.s2).over) { if (c.v > bv) { bv = c.v; best = c.a; } continue; }
        const reps = actions(c.s2, op).map(r => { const s3 = clone(c.s2); apply(s3, r, op); return { s3, v: evalState(s3, op) }; }).sort((x, y) => y.v - x.v).slice(0, 8);
        let worst = reps.length ? Infinity : c.v;
        for (const r of reps) {
          let v;
          if (score(r.s3).over) v = evalState(r.s3, me);
          else {
            const mine = actions(r.s3, me); v = mine.length ? -Infinity : evalState(r.s3, me);
            for (const m of mine) { const s4 = clone(r.s3); apply(s4, m, me); const e = evalState(s4, me); if (e > v) v = e; }
          }
          if (v < worst) worst = v;
          if (worst <= bv) break;
        }
        if (worst > bv) { bv = worst; best = c.a; }
      }
      return best;
    }
    const top = scored.slice(0, 6);
    let best = top[0].a, bv = -Infinity;
    for (const c of top) {
      if (score(c.s2).over) { if (c.v > bv) { bv = c.v; best = c.a; } continue; }
      const replies = actions(c.s2, op);
      let worst = replies.length ? Infinity : c.v;
      for (const r of replies) {
        const s3 = clone(c.s2); apply(s3, r, op);
        const v = evalState(s3, me); if (v < worst) worst = v;
        if (worst <= bv) break;
      }
      if (worst > bv) { bv = worst; best = c.a; }
    }
    return best;
  }
  // 사각 말 배치 위치 선택
  function aiPlace(st, me, level) {
    const O = occ(st), empty = []; for (let p = 0; p < SZ; p++) if (!O[p]) empty.push(p);
    if (level === 0) return empty[Math.floor(Math.random() * empty.length)];
    const sc = empty.map(p => { const s2 = clone(st); s2.pcs.push({ p, t: 's', o: me }); return { p, v: voronoi(s2, me) + Math.random() * 0.5 }; }).sort((a, b) => b.v - a.v);
    if (level === 1) return sc[Math.floor(Math.random() * Math.min(3, sc.length))].p;
    if (level === 2) return sc[0].p;
    let best = sc[0].p, bv = -Infinity;
    for (const c of sc.slice(0, level === 3 ? 6 : 10)) {
      const s2 = clone(st); s2.pcs.push({ p: c.p, t: 's', o: me });
      const O2 = occ(s2); let worst = Infinity;
      for (let q = 0; q < SZ; q++) if (!O2[q]) { const s3 = clone(s2); s3.pcs.push({ p: q, t: 's', o: 3 - me }); worst = Math.min(worst, voronoi(s3, me)); }
      if (worst > bv) { bv = worst; best = c.p; }
    }
    return best;
  }
  return { brkDests, ended, N, SZ, FIXED, newState, clone, isWall, canBuild, setWall, occ, dests, actions, apply, regions, score, winner, aiAction, aiPlace, rc };
})();
if (typeof module !== 'undefined') module.exports = { WG };
