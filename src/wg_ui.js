/* ---------- 벽바둑 2 화면 ---------- */
const WG_COL = { me: '#ff8a5c', ai: '#6cb6ff', meD: '#c4542a', aiD: '#2f7fc9' };
const WG_ART = (() => {
  let g = '';
  for (let i = 0; i <= 7; i++) { const c = 30 + i * 20; g += `<line x1="30" y1="${c - 20}" x2="170" y2="${c - 20}"/><line x1="${c}" y1="10" x2="${c}" y2="150"/>`; }
  const walls = [[50, 50, 50, 90, '#c4542a'], [50, 90, 90, 90, '#c4542a'], [130, 30, 130, 70, '#2f7fc9'], [110, 70, 150, 70, '#2f7fc9'], [90, 110, 90, 150, '#c4542a']];
  const w = walls.map(([a, b, c, d, col]) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${col}" stroke-width="5" stroke-linecap="round"/>`).join('');
  return `<svg viewBox="0 0 200 150" aria-hidden="true"><rect x="30" y="10" width="140" height="140" fill="#2a5a4b"/><rect x="30" y="10" width="40" height="80" fill="#ff8a5c" opacity=".22"/>
  <g stroke="#f3eee3" stroke-opacity=".18" stroke-width="1">${g}</g>${w}
  <rect x="34" y="34" width="12" height="12" rx="3" fill="#ff8a5c"/><circle cx="60" cy="60" r="7" fill="#ff8a5c"/><rect x="134" y="34" width="12" height="12" rx="3" fill="#6cb6ff"/><circle cx="120" cy="120" r="7" fill="#6cb6ff"/><circle cx="140" cy="100" r="7" fill="#6cb6ff"/></svg>`;
})();
const WG_RULES = `<ul>
<li>7×7 판에서 1:1로 둬요. 각자 사각 말 2개와 원형 말 2개를 써요</li>
<li>원형 말은 고정 자리에서 시작해요: 선공 B2·F6, 후공 F2·B6. 사각 말은 선공 → 후공 → 후공 → 선공 순서로 빈 칸에 놓아요</li>
<li>내 차례에 말 하나를 반드시 움직여요. 사각 말은 한 방향으로 1~2칸 직진, 원형 말은 1칸 간 뒤 왼쪽·오른쪽으로 꺾어 1칸 더 갈 수 있어요 (1칸에서 멈춰도 됨)</li>
<li>다른 말이 있는 칸과 벽은 지나갈 수 없어요</li>
<li>벽 부수기: 각자 게임당 1번. 지금 가려는 길을 막는 벽 하나를 부수고 그 벽을 지나 이동해요 (다른 말은 못 지나감)</li>
<li>움직인 말이 선 칸의 네 면 중 한 곳에 벽을 세워요. 이미 벽이 있거나 판 가장자리인 면은 안 돼요</li>
<li>모든 플레이어의 말이 벽으로 서로 다른 영역에 완전히 분리되면 즉시 끝나요. 내 말끼리는 같은 영역에 있어도 괜찮아요 (상대 말과 섞여 있지만 않으면 됨)</li><li>자기 말이 속한 영역의 칸 수 합계가 큰 쪽이 이기고, 같으면 가장 넓은 단일 영역이 큰 쪽이 이겨요. 그래도 같으면 무승부</li>
<li>한 차례 90초. 넘기면 무작위로 움직이고 벽을 세워요</li></ul>
<p class="note">가정: 판 7×7 · 원형 말 고정 자리는 시즌2 1:1 자리를 따름 · 도착한 뒤 벽 세울 면이 없는 칸으로는 이동 불가 · 움직일 말이 없으면 차례가 자동으로 넘어감 · 상대 말과 같은 영역에 있어도 그 영역의 말이 모두 더 움직일 수 없으면 더 바뀔 수 없으므로 분리된 것으로 보고 즉시 끝냄 (그 영역은 각 말이 선 칸만 점수) · 선공은 무작위</p>`;
const WG_SIDE = ['위쪽', '오른쪽', '아래쪽', '왼쪽'];
/* 기보: 수마다 판 상태를 압축해 저장하고, 끝난 뒤 앞뒤로 넘겨 봄 */
const WG_RECKEY = 'dp3-wg-recs', WG_RECMAX = 10;
function wgPack(S) { return { H: Array.from(S.H).join(''), V: Array.from(S.V).join(''), b: [S.brk[1] ? 1 : 0, S.brk[2] ? 1 : 0], p: S.pcs.map(x => [x.p, x.t, x.o]) }; }
function wgUnpack(k) { return { H: Uint8Array.from(k.H, c => +c), V: Uint8Array.from(k.V, c => +c), brk: { 1: !!k.b[0], 2: !!k.b[1] }, pcs: k.p.map(([p, t, o]) => ({ p, t, o })) }; }
function wgRecs() { try { const a = JSON.parse(localStorage.getItem(WG_RECKEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function wgSaveRec(r) { try { const a = wgRecs(); a.unshift(r); localStorage.setItem(WG_RECKEY, JSON.stringify(a.slice(0, WG_RECMAX))); } catch (e) { } }
function wgRecLabel(r) {
  const d = new Date(r.date || Date.now()), z = n => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${z(d.getHours())}:${z(d.getMinutes())} · 난이도 ${LVN[r.lv] || ''} · ${r.res ? `${r.res.label} ${r.res.me}:${r.res.ai}` : '진행 중'}`;
}
// 판 그림 (영역·벽·말·마지막 벽 표시, 기보용 이동 표시)
function wgBoardBase(S, me, o) {
  o = o || {};
  const col = k => k === me ? WG_COL.me : WG_COL.ai, colD = k => k === me ? WG_COL.meD : WG_COL.aiD;
  const X = p => 15 + (p % 7) * 50, Y = p => 15 + Math.floor(p / 7) * 50;
  const sc = WG.score(S), owned = new Map();
  sc.regs.forEach((R, k) => { if (R.owners.size === 1) owned.set(k, [...R.owners][0]); });
  let s = `<rect width="380" height="380" fill="#163f33"/>`;
  for (let p = 0; p < 49; p++) { const w = owned.get(sc.id[p]); s += `<rect x="${X(p)}" y="${Y(p)}" width="50" height="50" fill="${w ? col(w) : '#215244'}" fill-opacity="${w ? .28 : 1}"/>`; }
  s += '<g stroke="#f3eee3" stroke-opacity=".16" stroke-width="1">';
  for (let i = 0; i <= 7; i++) { const c = 15 + i * 50; s += `<line x1="15" y1="${c}" x2="365" y2="${c}"/><line x1="${c}" y1="15" x2="${c}" y2="365"/>`; }
  s += '</g><g font-size="9" fill="#b4c2b9" text-anchor="middle">';
  for (let i = 0; i < 7; i++) s += `<text x="${40 + i * 50}" y="11">${'ABCDEFG'[i]}</text><text x="7" y="${44 + i * 50}">${i + 1}</text>`;
  s += '</g><rect x="15" y="15" width="350" height="350" fill="none" stroke="#f3eee3" stroke-opacity=".6" stroke-width="3"/>';
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) { const w = S.H[r * 7 + c]; if (w) s += `<line x1="${15 + c * 50 + 3}" y1="${15 + (r + 1) * 50}" x2="${15 + (c + 1) * 50 - 3}" y2="${15 + (r + 1) * 50}" stroke="${colD(w)}" stroke-width="7" stroke-linecap="round"/>`; }
  for (let r = 0; r < 7; r++) for (let c = 0; c < 6; c++) { const w = S.V[r * 6 + c]; if (w) s += `<line x1="${15 + (c + 1) * 50}" y1="${15 + r * 50 + 3}" x2="${15 + (c + 1) * 50}" y2="${15 + (r + 1) * 50 - 3}" stroke="${colD(w)}" stroke-width="7" stroke-linecap="round"/>`; }
  if (o.mv) { const p = o.mv[0]; s += `<circle cx="${X(p) + 25}" cy="${Y(p) + 25}" r="13" fill="none" stroke="#f3eee3" stroke-opacity=".7" stroke-width="2" stroke-dasharray="4 4"/>`; }
  if (o.last) { const [p, sd] = o.last; const cx = X(p) + 25, cy = Y(p) + 25, d = [[0, -25], [25, 0], [0, 25], [-25, 0]][sd]; s += `<circle cx="${cx + d[0]}" cy="${cy + d[1]}" r="4.5" fill="#fff"/>`; }
  S.pcs.forEach(x => {
    const cx = X(x.p) + 25, cy = Y(x.p) + 25;
    s += x.t === 's' ? `<rect x="${cx - 14}" y="${cy - 14}" width="28" height="28" rx="5" fill="${col(x.o)}" stroke="${colD(x.o)}" stroke-width="2.5"/>`
      : `<circle cx="${cx}" cy="${cy}" r="14.5" fill="${col(x.o)}" stroke="${colD(x.o)}" stroke-width="2.5"/>`;
  });
  if (o.mk !== undefined && o.mk !== null) s += `<circle cx="${X(o.mk) + 25}" cy="${Y(o.mk) + 25}" r="21" fill="none" stroke="#fff" stroke-width="2.5"/>`;
  return s;
}
function wgRecList() {
  const a = wgRecs();
  modal('지난 기보', a.length ? `<p class="msg">최근 ${WG_RECMAX}판까지 이 기기에 저장돼요.</p><div class="reclist">${a.map((r, k) => `<button class="btn" data-rk="${k}">${wgRecLabel(r)}</button>`).join('')}</div>` : '<p>저장된 기보가 없어요.</p>', [{ label: '닫기' }]);
  document.querySelectorAll('.ov [data-rk]').forEach(b => b.onclick = () => { b.closest('.ov').remove(); wgViewer(a[+b.dataset.rk]); });
}
function wgViewer(rec) {
  clearView(); location.hash = 'wall-go-2';
  const me = rec.me, ai = 3 - me, M = rec.moves; let i = 0;
  app.innerHTML = gameBar('벽바둑 2 · 기보', WG_RULES) + `<div class="status" id="vst"></div>
  <div class="pgl"><div><div class="bwrap" style="background:#163f33"><svg id="vb" viewBox="0 0 380 380" role="img" aria-label="기보 판"></svg></div></div>
  <div><div class="panel" id="vp"></div><div class="log vlist" id="vl"></div></div></div>`;
  bindBar();
  const go = k => { const n = Math.max(0, Math.min(M.length - 1, k)); if (n === i && $('#vb').innerHTML) return; i = n; show(); };
  function show() {
    const m = M[i], S = wgUnpack(m.s), sc = WG.score(S), end = i === M.length - 1;
    $('#vb').innerHTML = wgBoardBase(S, me, { last: m.last, mv: m.mv, mk: m.mk });
    $('#vst').innerHTML = `<span><b>기보 ${i} / ${M.length - 1}</b> · ${wgRecLabel(rec)}</span>
      <span class="row"><span class="pill"><i class="dot" style="background:${WG_COL.me}"></i>나 <b>${sc[me]}칸</b></span><span class="pill"><i class="dot" style="background:${WG_COL.ai}"></i>컴퓨터 <b>${sc[ai]}칸</b></span></span>`;
    $('#vp').innerHTML = `<h3>${i === 0 ? '시작' : `${i}번째`}</h3><p>${m.t}</p>
      <div class="row vnav"><button class="btn" data-v="first" ${i ? '' : 'disabled'} aria-label="처음으로">⏮</button><button class="btn pri" data-v="prev" ${i ? '' : 'disabled'}>◀ 이전</button><button class="btn pri" data-v="next" ${end ? 'disabled' : ''}>다음 ▶</button><button class="btn" data-v="last" ${end ? 'disabled' : ''} aria-label="끝으로">⏭</button></div>
      ${end && rec.res ? `<p class="msg">최종 결과: 나 ${rec.res.me}칸 · 컴퓨터 ${rec.res.ai}칸 (${rec.res.label === '승' ? '승리' : rec.res.label === '패' ? '패배' : '무승부'})${rec.res.stuck ? ' · 맞붙어 굳은 영역이 남아 종료' : ''}</p>` : ''}
      <p class="msg">흰 테두리: 이번에 움직인 말 · 점선: 출발 칸 · 흰 점: 이번에 세운 벽. 키보드 ← → 로도 넘길 수 있어요.</p>
      <div class="row" style="margin-top:8px"><button class="btn sm" data-v="again">새 게임</button><button class="btn sm" data-v="list">지난 기보</button></div>`;
    const box = $('#vl');
    box.innerHTML = `<ol start="0">${M.map((x, k) => `<li class="${k === i ? 'cur' : ''}"><button data-k="${k}">${x.t}</button></li>`).join('')}</ol>`;
    const cur = $('.cur', box); if (cur) box.scrollTop = Math.max(0, cur.offsetTop - box.clientHeight / 2);
  }
  $('#vp').onclick = e => {
    const v = e.target.closest('[data-v]')?.dataset.v; if (!v) return;
    if (v === 'first') go(0); else if (v === 'prev') go(i - 1); else if (v === 'next') go(i + 1); else if (v === 'last') go(M.length - 1);
    else if (v === 'again') startWG(); else if (v === 'list') wgRecList();
  };
  $('#vl').onclick = e => { const b = e.target.closest('[data-k]'); if (b) go(+b.dataset.k); };
  window.onkeydown = e => {
    if (document.querySelector('.ov')) return;
    if (e.key === 'ArrowLeft') go(i - 1); else if (e.key === 'ArrowRight') go(i + 1); else if (e.key === 'Home') go(0); else if (e.key === 'End') go(M.length - 1);
  };
  addDispose(() => { window.onkeydown = null; });
  show();
}
function startWG() {
  clearView(); location.hash = 'wall-go-2';
  const lv = settings.level, me = Math.random() < 0.5 ? 1 : 2, ai = 3 - me;
  const st = { s: WG.newState(), queue: [1, 2, 2, 1], phase: 'place', turn: 1, sel: null, from: null, dest: null, log: [], last: null, over: false, rec: { me, lv, date: null, moves: [] } };
  st.rec.moves.push({ s: wgPack(st.s), last: null, t: `시작: 원형 말 고정 배치 (나 ${me === 1 ? '선공' : '후공'})`, o: 0 });
  // 기록 한 줄 + 기보 한 수 저장
  function act(t, o, extra) { st.log.unshift(t); st.rec.moves.push(Object.assign({ s: wgPack(st.s), last: st.last ? st.last.slice() : null, t, o }, extra || {})); }
  const nm = p => 'ABCDEFG'[p % 7] + (Math.floor(p / 7) + 1);
  const col = o => o === me ? WG_COL.me : WG_COL.ai, colD = o => o === me ? WG_COL.meD : WG_COL.aiD;
  const who = o => o === me ? '나' : '컴퓨터';
  let stopT = () => { };
  app.innerHTML = gameBar('벽바둑 2', WG_RULES) + `<div class="status" id="wst"></div>
  <div class="pgl"><div><div class="bwrap" style="background:#163f33"><svg id="wb" viewBox="0 0 380 380" role="img" aria-label="7×7 벽바둑 판"></svg></div></div>
  <div><div class="panel" id="wp"></div><div class="log" id="wl"></div></div></div>`;
  bindBar();
  const svg = $('#wb'), X = p => 15 + (p % 7) * 50, Y = p => 15 + Math.floor(p / 7) * 50;
  svg.addEventListener('click', e => {
    const side = e.target.closest('[data-side]');
    if (side && st.phase === 'wall') { buildWall(+side.dataset.side); return; }
    const m = svg.getScreenCTM(); if (!m) return;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(m.inverse());
    const c = Math.floor((q.x - 15) / 50), r = Math.floor((q.y - 15) / 50);
    if (c < 0 || r < 0 || c > 6 || r > 6) return;
    cellTap(r * 7 + c);
  });
  function cellTap(p) {
    const O = WG.occ(st.s);
    if (st.phase === 'place') { if (O[p] || st.queue[0] !== me) return; placeHuman(p); return; }
    if (st.phase === 'move') {
      const i = st.s.pcs.findIndex(x => x.p === p && x.o === me);
      if (i >= 0) { st.sel = targets(i).length ? i : null; draw(); if (st.sel === null) say(st.brkMode ? '이 말은 부술 벽이 없어요' : '이 말은 지금 움직일 수 없어요', true); return; }
      if (st.sel === null) return;
      if (st.brkMode) {
        const d = WG.brkDests(st.s, st.sel).find(x => x.q === p); if (!d) return;
        st.broken = { b: d.b, old: st.s[d.b[0]][d.b[1]] }; st.s[d.b[0]][d.b[1]] = 0;
      } else if (!WG.dests(st.s, st.sel).includes(p)) return;
      st.from = st.s.pcs[st.sel].p; st.s.pcs[st.sel].p = p; st.dest = p; st.phase = 'wall'; draw();
    }
  }
  const targets = i => st.brkMode ? WG.brkDests(st.s, i).map(d => d.q) : WG.dests(st.s, i);
  function say(t, err) { const m = $('#wmsg'); if (m) { m.textContent = t; m.className = 'msg' + (err ? ' err' : ''); } }
  function drawBoard() {
    let s = wgBoardBase(st.s, me, { last: st.last });
    if (st.phase === 'move' && st.sel !== null) for (const q of new Set(targets(st.sel))) s += `<circle cx="${X(q) + 25}" cy="${Y(q) + 25}" r="7" fill="${st.brkMode ? '#ff6b57' : '#f3eee3'}" opacity="${st.brkMode ? .9 : .55}"/>`;
    if (st.phase === 'place') { const O = WG.occ(st.s); for (let p = 0; p < 49; p++) if (!O[p]) s += `<circle cx="${X(p) + 25}" cy="${Y(p) + 25}" r="3" fill="#f3eee3" opacity=".35"/>`; }
    st.s.pcs.forEach((x, i) => {
      if ((st.phase === 'move' && st.sel === i) || (st.phase === 'wall' && x.p === st.dest)) s += `<circle cx="${X(x.p) + 25}" cy="${Y(x.p) + 25}" r="21" fill="none" stroke="#fff" stroke-width="2.5"/>`;
    });
    if (st.phase === 'wall') {
      const p = st.dest, x0 = X(p), y0 = Y(p);
      const bars = [[x0 + 4, y0 - 7, 42, 14], [x0 + 43, y0 + 4, 14, 42], [x0 + 4, y0 + 43, 42, 14], [x0 - 7, y0 + 4, 14, 42]];
      bars.forEach((b, sd) => { if (WG.canBuild(st.s, p, sd)) s += `<rect data-side="${sd}" x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" rx="5" fill="${WG_COL.me}" opacity=".75" style="cursor:pointer"/>`; });
    }
    svg.innerHTML = s;
  }
  function drawStatus() {
    const sc = WG.score(st.s);
    $('#wst').innerHTML = `<span><b>${st.phase === 'place' ? '사각 말 배치' : st.over ? '대국 종료' : (st.turn === me ? '내 차례' : '컴퓨터 차례')}</b> · 나 ${me === 1 ? '선공' : '후공'}</span>
      <span class="row"><span class="pill"><i class="dot" style="background:${WG_COL.me}"></i>나 <b>${sc[me]}칸</b></span><span class="pill"><i class="dot" style="background:${WG_COL.ai}"></i>컴퓨터 <b>${sc[ai]}칸</b></span><span class="pill" style="color:#b4c2b9">벽 부수기 나 ${st.s.brk[me] ? 1 : 0} · 컴 ${st.s.brk[ai] ? 1 : 0}</span></span>`;
  }
  function drawPanel() {
    const wp = $('#wp');
    if (st.phase === 'place') {
      wp.innerHTML = st.queue[0] === me ? `<h3>사각 말 놓기</h3><p>빈 칸을 눌러 사각 말을 놓으세요. (남은 배치: 나 ${st.queue.filter(o => o === me).length}개)</p><p class="msg" id="wmsg"></p>${wgRecs().length ? `<button class="btn sm" id="recs">지난 기보 보기 (${wgRecs().length}판)</button>` : ''}`
        : `<h3>컴퓨터가 사각 말을 놓는 중</h3><p><span class="think"></span> 잠시만요</p>`;
      const rb = $('#recs'); if (rb) rb.onclick = wgRecList;
      return;
    }
    if (st.over) return;
    if (st.turn !== me) { wp.innerHTML = `<h3>컴퓨터 차례</h3><p><span class="think"></span> 이동하고 벽을 세우는 중</p>`; return; }
    if (st.phase === 'move') {
      wp.innerHTML = `<div id="tm"></div><h3>말을 움직이세요</h3><p>${st.sel === null ? '움직일 내 말을 누르세요.' : '점으로 표시된 칸 중 하나를 누르세요. 다른 말을 누르면 바꿀 수 있어요.'}</p>
        <p class="msg">사각 말 ■ 직진 1~2칸 · 원형 말 ● 1칸 + 꺾어서 1칸</p>
        ${st.s.brk[me] ? `<div class="row" style="margin:8px 0"><button class="btn sm" id="brk" aria-pressed="${!!st.brkMode}" style="${st.brkMode ? 'background:#ff6b57;color:#1b0f0c;border-color:#ff6b57' : ''}">${st.brkMode ? '벽 부수기 켜짐 (끄기)' : '벽 부수기 쓰기 (1회)'}</button></div>${st.brkMode ? '<p class="msg">빨간 점: 벽 하나를 부수고 갈 수 있는 칸</p>' : ''}` : ''}<p class="msg" id="wmsg"></p>`;
      const bb = $('#brk'); if (bb) bb.onclick = () => { st.brkMode = !st.brkMode; st.sel = null; draw(); };
      if (!WG.actions(st.s, me).some(a => !a[3])) {
        wp.insertAdjacentHTML('beforeend', '<p class="msg err">보통 이동으로 움직일 수 있는 말이 없어요. 벽 부수기를 쓰거나 차례를 넘기세요.</p><div class="row"><button class="btn sm" id="pass">차례 넘기기</button></div>');
        $('#pass').onclick = passTurn;
      }
      if (!st.tmOn) { stopT(); stopT = timer($('#tm'), 90, timeout); st.tmEl = $('#tm'); st.tmOn = true; } else $('#tm').replaceWith(st.tmEl);
      return;
    }
    if (st.phase === 'wall') {
      wp.innerHTML = `<div id="tm"></div><h3>벽 세우기</h3><p>${nm(st.from)} → ${nm(st.dest)}로 옮겼어요${st.broken ? ' (벽 부숨)' : ''}. 이 칸의 어느 면에 벽을 세울까요?</p>
        <div class="row" style="margin:8px 0">${[0, 1, 2, 3].map(sd => `<button class="btn" data-w="${sd}" ${WG.canBuild(st.s, st.dest, sd) ? '' : 'disabled'}>${WG_SIDE[sd]}</button>`).join('')}</div>
        <div class="row"><button class="btn sm" id="undo">이동 취소</button></div><p class="msg">판 위 주황색 막대를 눌러도 돼요.</p>`;
      $('#tm').replaceWith(st.tmEl);
      wp.querySelectorAll('[data-w]').forEach(b => b.onclick = () => buildWall(+b.dataset.w));
      $('#undo').onclick = () => { st.s.pcs[st.sel].p = st.from; if (st.broken) { st.s[st.broken.b[0]][st.broken.b[1]] = st.broken.old; st.broken = null; } st.dest = null; st.phase = 'move'; draw(); };
    }
  }
  function drawLog() { $('#wl').innerHTML = st.log.length ? `<ol reversed>${st.log.slice(0, 8).map(t => `<li>${t}</li>`).join('')}</ol>` : ''; }
  function draw() { drawStatus(); drawBoard(); drawPanel(); drawLog(); }
  // 배치
  function placeHuman(p) { st.s.pcs.push({ p, t: 's', o: me }); act(`나: 사각 말 ${nm(p)}에 배치`, me, { mk: p }); st.queue.shift(); nextPlace(); }
  function nextPlace() {
    if (!st.queue.length) { st.phase = 'move'; st.turn = 1; startTurn(); return; }
    draw();
    if (st.queue[0] === ai) later(() => { const p = WG.aiPlace(st.s, ai, lv); st.s.pcs.push({ p, t: 's', o: ai }); act(`컴퓨터: 사각 말 ${nm(p)}에 배치`, ai, { mk: p }); st.queue.shift(); nextPlace(); }, 500);
  }
  // 차례 진행
  function startTurn() {
    const done = WG.ended(st.s); if (done) return finish(done);
    const acts = WG.actions(st.s, st.turn);
    if (!acts.length) { act(`${who(st.turn)}: 움직일 말이 없어 차례를 넘김`, st.turn); st.turn = 3 - st.turn; return startTurn(); }
    st.sel = null; st.dest = null; st.tmOn = false; st.brkMode = false; st.broken = null;
    if (st.turn === me) { st.phase = 'move'; draw(); return; }
    st.phase = 'ai'; draw();
    later(() => {
      const a = WG.aiAction(st.s, ai, lv); if (!a) { st.turn = me; return startTurn(); }
      const from = st.s.pcs[a[0]].p, t = st.s.pcs[a[0]].t; WG.apply(st.s, a, ai); st.last = [a[1], a[2]];
      act(`컴퓨터: ${t === 's' ? '사각' : '원형'} ${nm(from)}→${nm(a[1])}${a[3] ? ' (벽 부숨)' : ''}, ${WG_SIDE[a[2]]} 벽`, ai, { mv: [from, a[1]], mk: a[1] });
      if (a[3]) toast('컴퓨터가 벽 부수기를 썼어요');
      st.turn = me; startTurn();
    }, 550);
  }
  function buildWall(sd) {
    if (st.phase !== 'wall' || !WG.canBuild(st.s, st.dest, sd)) return;
    stopT(); WG.setWall(st.s, st.dest, sd, me); st.last = [st.dest, sd];
    if (st.broken) st.s.brk[me] = false;
    act(`나: ${st.s.pcs[st.sel].t === 's' ? '사각' : '원형'} ${nm(st.from)}→${nm(st.dest)}${st.broken ? ' (벽 부숨)' : ''}, ${WG_SIDE[sd]} 벽`, me, { mv: [st.from, st.dest], mk: st.dest }); st.broken = null;
    st.phase = 'move'; st.turn = ai; startTurn();
  }
  function passTurn() {
    if (st.over || st.turn !== me) return;
    stopT(); act('나: 보통 이동이 없어 차례를 넘김', me); st.phase = 'move'; st.turn = ai; startTurn();
  }
  function timeout() {
    if (st.phase === 'wall') { st.s.pcs[st.sel].p = st.from; if (st.broken) { st.s[st.broken.b[0]][st.broken.b[1]] = st.broken.old; st.broken = null; } st.phase = 'move'; }
    const all = WG.actions(st.s, me), plain = all.filter(x => !x[3]);
    if (!plain.length) { toast('시간 초과: 움직일 말이 없어 차례를 넘겼어요'); return passTurn(); }
    const acts = plain, a = acts[Math.floor(Math.random() * acts.length)];
    const from = st.s.pcs[a[0]].p; WG.apply(st.s, a, me); st.last = [a[1], a[2]];
    act(`나(시간 초과): ${nm(from)}→${nm(a[1])}, ${WG_SIDE[a[2]]} 벽`, me, { mv: [from, a[1]], mk: a[1] }); toast('시간 초과: 무작위로 움직이고 벽을 세웠어요');
    st.turn = ai; startTurn();
  }
  function finish(sc) {
    stopT(); st.over = true; st.phase = 'over'; draw();
    const w = WG.winner(sc), tie = sc[1] === sc[2];
    st.rec.date = new Date().toISOString();
    st.rec.res = { me: sc[me], ai: sc[ai], label: w === me ? '승' : w === ai ? '패' : '무', stuck: !!sc.stuck };
    wgSaveRec(st.rec);
    $('#wp').innerHTML = `<h3>대국 종료</h3><p>나 ${sc[me]}칸 · 컴퓨터 ${sc[ai]}칸</p><div class="row"><button class="btn pri" id="again">다시 하기</button><button class="btn" id="review">기보 보기</button></div><p class="msg">기보는 이 기기에 최근 ${WG_RECMAX}판까지 저장돼요.</p>`;
    $('#again').onclick = startWG; $('#review').onclick = () => wgViewer(st.rec);
    modal(w === me ? '승리했어요' : w === ai ? '컴퓨터 승리' : '무승부',
      `<p>나 <b>${sc[me]}칸</b> · 컴퓨터 <b>${sc[ai]}칸</b></p>${tie && w ? `<p class="msg">칸 수가 같아 가장 큰 구역으로 갈랐어요 (나 ${sc.big[me]}칸 · 컴퓨터 ${sc.big[ai]}칸)</p>` : ''}${sc.stuck ? '<p class="msg">상대 말과 맞붙은 채 더 움직일 수 없는 영역이 남아, 그 영역은 각 말이 선 칸만 세고 끝냈어요.</p>' : ''}`,
      [{ label: '다시 하기', pri: true, fn: startWG }, { label: '기보 보기', fn: () => wgViewer(st.rec) }, { label: '판 보기' }, { label: '게임 선택', fn: home }]);
  }
  later(() => toast(`나는 ${me === 1 ? '선공' : '후공'}이에요. 원형 말 ${me === 1 ? 'B2·F6' : 'F2·B6'}`), 50);
  nextPlace();
}
