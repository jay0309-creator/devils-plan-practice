/* ===== 히든 워드: 유사도·컴퓨터 출제/추측 ===== */
const HW = (() => {
  const PASS = 150; // 정답과 가까운 150위 안 = 95% 이상
  let W, IDX, N, DM, V, NORM, POOL, ready = false;
  const cache = new Map();
  function init() {
    if (ready) return;
    DM = KW_DIM; W = KW_WORDS.split(' '); N = W.length; IDX = new Map(W.map((w, i) => [w, i]));
    const b = atob(KW_VEC); V = new Int8Array(b.length);
    for (let i = 0; i < b.length; i++) V[i] = (b.charCodeAt(i) << 24) >> 24;
    NORM = new Float32Array(N);
    for (let w = 0; w < N; w++) { let s = 0; const o = w * DM; for (let k = 0; k < DM; k++) s += V[o + k] * V[o + k]; NORM[w] = Math.sqrt(s) || 1; }
    POOL = KW_ANS.split(' ').map(w => IDX.get(w)).filter(x => x !== undefined);
    ready = true;
  }
  const ri = n => Math.floor(Math.random() * n);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function cos(a, b) { let s = 0; const o = a * DM, q = b * DM; for (let k = 0; k < DM; k++) s += V[o + k] * V[q + k]; return s / (NORM[a] * NORM[b]); }
  function cosAll(h) {
    const c = new Float32Array(N), o = h * DM, nh = NORM[h];
    for (let w = 0; w < N; w++) { let s = 0; const q = w * DM; for (let k = 0; k < DM; k++) s += V[o + k] * V[q + k]; c[w] = s / (nh * NORM[w]); }
    c[h] = -9; return c;
  }
  // 히든 워드 h 기준 전체 단어의 순위
  function field(h) {
    if (cache.has(h)) return cache.get(h);
    const c = cosAll(h), order = Array.from({ length: N }, (_, i) => i).filter(i => i !== h).sort((x, y) => c[y] - c[x]);
    const rank = new Int32Array(N); order.forEach((w, i) => rank[w] = i + 1);
    const F = { h, cos: c, order, rank };
    if (cache.size > 12) cache.delete(cache.keys().next().value);
    cache.set(h, F); return F;
  }
  function score(r) {
    if (r <= PASS) return 99.99 - 4.99 * Math.log(r) / Math.log(PASS);
    return Math.max(0, 95 * (1 - Math.log(r / PASS) / Math.log(N / PASS)) - 0.01);
  }
  const pct = r => (Math.floor(score(r) * 10) / 10).toFixed(1);
  const overlap = (a, b) => W[a].includes(W[b]) || W[b].includes(W[a]);
  function word(s) { return IDX.get(String(s || '').trim().replace(/\s+/g, '')); }
  function clueCheck(h, s, used) {
    const t = String(s || '').trim().replace(/\s+/g, '');
    if (!t) return { why: '힌트 단어를 입력하세요' };
    const w = IDX.get(t);
    if (w === undefined) return { why: `‘${t}’는 사전에 없어요. 띄어쓰기 없는 명사로 써 주세요` };
    if (w === h) return { why: '히든 워드 자체는 힌트로 쓸 수 없어요' };
    if (overlap(w, h)) return { why: '히든 워드와 글자가 겹치는 단어는 쓸 수 없어요' };
    if (used.includes(w)) return { why: '이미 나온 단어예요' };
    return { w };
  }
  function envelopes() { const a = shuffle(POOL.slice()); return [a.slice(0, 5), a.slice(5, 10)]; }
  function topValid(F, n, used = []) { const out = []; for (const w of F.order) { if (out.length >= n) break; if (!overlap(w, F.h) && !used.includes(w)) out.push(w); } return out; }

  // ----- 컴퓨터 출제 -----
  const SET = [
    { pre: [2, 2], preR: [151, 400], pass: [1, 6] },
    { pre: [1, 2], preR: [151, 800], pass: [3, 25] },
    { pre: [1, 1], preR: [200, 1500], pass: [15, 70] },
    { pre: [0, 1], preR: [400, 3000], pass: [50, 120] },
    { pre: [0, 0], preR: [0, 0], pass: [100, 150] }
  ];
  let PS = null; const poolSet = () => PS || (PS = new Set(POOL));
  function pickInRank(F, lo, hi, used) {
    const ok = w => !used.includes(w) && !overlap(w, F.h);
    const common = [], any = [];
    for (let r = Math.max(1, lo); r <= Math.min(hi, N - 1); r++) { const w = F.order[r - 1]; if (!ok(w)) continue; (poolSet().has(w) ? common : any).push(w); }
    const a = common.length ? common : any;
    return a.length ? a[ri(a.length)] : null;
  }
  function aiClues(F, level, stage, used) {
    const cf = SET[level], u = used.slice(), out = [];
    let [plo, phi] = cf.pass;
    if (level <= 1 && stage > 1) { plo = Math.max(1, Math.round(plo / (stage + 1))); phi = Math.max(plo, Math.round(phi / stage)); }
    const npre = cf.pre[0] + ri(cf.pre[1] - cf.pre[0] + 1);
    for (let i = 0; i < npre; i++) { const w = pickInRank(F, cf.preR[0], cf.preR[1], u); if (w !== null) { out.push(w); u.push(w); } }
    let p = pickInRank(F, plo, phi, u);
    for (let widen = 1; p === null && widen < 6; widen++) p = pickInRank(F, 1, Math.min(PASS, phi * (widen + 1)), u);
    if (p === null) p = topValid(F, 1, u)[0];
    out.push(p); return out;
  }
  function aiHidden(env, level) { return env[ri(env.length)]; }

  // ----- 컴퓨터 추측 -----
  // q: 순위가 높은 후보부터 고를 확률 감소율(작을수록 정확), fine: 정밀 계산할 후보 수
  const GS = [{ q: .9, K: 40, fine: 0 }, { q: .6, K: 20, fine: 0 }, { q: .55, K: 12, fine: 12 }, { q: .33, K: 10, fine: 18 }, { q: .2, K: 8, fine: 25 }];
  const tcos = r => r <= 10 ? .62 - .02 * Math.log10(r) : r <= 100 ? .60 - .125 * (Math.log10(r) - 1) : r <= 1000 ? .475 - .14 * (Math.log10(r) - 2) : Math.max(.05, .335 - .14 * (Math.log10(r) - 3));
  const wt = r => r <= PASS ? 3 : r <= 600 ? 1.2 : r <= 3000 ? .6 : .3;
  function rankIn(c, ws) { // 후보 c 기준 단서 단어들의 순위
    const all = cosAll(c), out = ws.map(w => ({ t: all[w], r: 1 }));
    for (let x = 0; x < N; x++) { const v = all[x]; for (const o of out) if (v > o.t) o.r++; }
    return out.map(o => o.r);
  }
  function aiGuess(clues, level, exclude, n = 1) {
    const g = GS[level], ws = clues.map(c => c.w), rs = clues.map(c => c.r);
    const cand = [];
    for (const c of POOL) {
      if (exclude.has(c) || ws.includes(c) || ws.some(w => overlap(w, c))) continue;
      let s = 0; for (let i = 0; i < ws.length; i++) s -= wt(rs[i]) * Math.abs(cos(c, ws[i]) - tcos(rs[i]));
      cand.push([c, s]);
    }
    cand.sort((a, b) => b[1] - a[1]);
    let top = cand.slice(0, Math.max(g.K, g.fine));
    if (g.fine) {
      const fine = top.slice(0, g.fine).map(([c]) => { const rr = rankIn(c, ws); let e = 0; for (let i = 0; i < ws.length; i++) e += wt(rs[i]) * Math.abs(Math.log(rr[i]) - Math.log(rs[i])); return [c, -e]; });
      fine.sort((a, b) => b[1] - a[1]); top = fine.concat(top.slice(g.fine));
    }
    top = top.slice(0, g.K);
    const out = [];
    while (out.length < n && top.length) {
      let i = 0; while (i < top.length - 1 && Math.random() < g.q) i++;
      out.push(top[i][0]); top.splice(i, 1);
    }
    return out;
  }
  // 찬스(추가 답)를 쓸지: 남은 찬스, 단계, 난이도
  function aiUseChance(level, left, stage, round) { if (!left) return false; return Math.random() < [.2, .35, .5, .6, .7][level] * (round === 2 ? 1.4 : 1) * (stage >= 2 ? 1.3 : 1); }
  return {
    PASS, init, get N() { return N; }, get W() { return W; }, get POOL() { return POOL; },
    word, field, score, pct, clueCheck, envelopes, topValid, aiClues, aiHidden, aiGuess, aiUseChance, overlap, rankIn
  };
})();
if (typeof module !== 'undefined') module.exports = { HW };
