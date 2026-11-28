/* ===== 화면 ===== */
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const LVN = ['하', '중', '중+', '상-', '상'];
const DISP = c => c === '*' ? '×' : c === '/' ? '÷' : c === '-' ? '−' : c;
const disp = s => [...s].map(DISP).join('');
const sum3 = a => a[0] + a[1] + a[2];
const settings = { level: 1, timer: true };
try { const s = JSON.parse(localStorage.getItem('dp3-games') || 'null'); if (s) Object.assign(settings, s); } catch (e) { }
if (!settings.v) { if (settings.level === 2) settings.level = 4; settings.v = 2; } // 3단계 → 5단계 전환
function saveSettings() { try { localStorage.setItem('dp3-games', JSON.stringify(settings)); } catch (e) { } }

let disposers = [];
function addDispose(f) { disposers.push(f); }
function clearView() { for (const f of disposers) { try { f(); } catch (e) { } } disposers = []; document.querySelectorAll('.ov,.toast').forEach(x => x.remove()); }
function later(fn, ms) { const id = setTimeout(fn, ms); addDispose(() => clearTimeout(id)); }

function toast(text) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = text; document.body.append(t);
  setTimeout(() => t.remove(), 2600);
}
function modal(title, html, actions) {
  const ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = `<div class="dlg" role="dialog" aria-modal="true" aria-label="${title}"><h3></h3><div class="body">${html}</div><div class="acts"></div></div>`;
  $('h3', ov).textContent = title;
  for (const a of actions) {
    const b = document.createElement('button'); b.className = 'btn' + (a.pri ? ' pri' : ''); b.textContent = a.label;
    b.onclick = () => { ov.remove(); a.fn && a.fn(); };
    $('.acts', ov).append(b);
  }
  document.body.append(ov); $('.acts button', ov)?.focus();
}
// 제한시간 막대
function timer(host, sec, onEnd) {
  host.innerHTML = '';
  if (!settings.timer) return () => { };
  host.innerHTML = '<div class="tmr" role="timer"><i></i><span></span></div>';
  const box = host.firstChild, bar = $('i', box), lab = $('span', box), end = Date.now() + sec * 1000;
  let done = false;
  function tick() {
    if (done) return;
    const left = Math.max(0, end - Date.now()), s = Math.ceil(left / 1000);
    bar.style.width = (left / (sec * 1000) * 100) + '%';
    lab.textContent = `남은 시간 ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    box.classList.toggle('low', s <= 10);
    if (left <= 0) { stop(); onEnd(); }
  }
  const id = setInterval(tick, 250);
  function stop() { done = true; clearInterval(id); }
  addDispose(stop); tick();
  return stop;
}
function gameBar(title, rulesHtml) {
  return `<div class="gbar"><button class="btn sm" id="back">← 게임 선택</button><h2>${title}</h2>
    <span class="chip">난이도 ${LVN[settings.level]}</span><button class="btn sm" id="rbtn" aria-expanded="false">규칙</button></div>
    <div class="rules" id="rules" hidden>${rulesHtml}</div>`;
}
function bindBar(restart) {
  $('#back').onclick = home;
  $('#rbtn').onclick = () => { const r = $('#rules'); r.hidden = !r.hidden; $('#rbtn').setAttribute('aria-expanded', String(!r.hidden)); };
}

/* ---------- 첫 화면 ---------- */
const ART = {
  pg: (() => {
    const g = []; for (let i = 0; i < 9; i++) { const c = 20 + i * 20; g.push(`<line x1="20" y1="${c}" x2="180" y2="${c}"/><line x1="${c}" y1="20" x2="${c}" y2="180"/>`); }
    const st = [[3, 3, 'b'], [4, 4, 'w'], [4, 3, 'b'], [5, 3, 'b'], [3, 5, 'w'], [5, 5, 'w'], [2, 3, 'b'], [4, 5, 'w']];
    const s = st.map(([x, y, c]) => `<circle cx="${20 + x * 20}" cy="${20 + y * 20}" r="8.5" fill="url(#a${c})"/>`).join('');
    const rings = [[6, 3], [7, 3], [8, 3]].map(([x, y], i) => `<circle cx="${20 + x * 20}" cy="${20 + y * 20}" r="8" fill="none" stroke="#ff6b57" stroke-width="2.4"/><text x="${20 + x * 20}" y="${20 + y * 20 + 4.5}" font-size="12" font-weight="700" text-anchor="middle" fill="#ff6b57">${'ABC'[i]}</text>`).join('');
    return `<svg viewBox="0 0 200 150" aria-hidden="true"><defs><radialGradient id="ab" cx=".35" cy=".3"><stop offset="0" stop-color="#6a6a6a"/><stop offset="1" stop-color="#0d0d0d"/></radialGradient><radialGradient id="aw" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#cdc5b5"/></radialGradient><linearGradient id="awd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e5b56c"/><stop offset="1" stop-color="#c88d43"/></linearGradient></defs>
    <rect x="8" y="8" width="184" height="184" rx="8" fill="url(#awd)" transform="translate(0,-25)"/><g transform="translate(0,-25)" stroke="#5b3c19" stroke-width=".9" opacity=".75">${g.join('')}</g><g transform="translate(0,-25)">${s}${rings}</g></svg>`;
  })(),
  gr: (() => {
    const vals = [0, 2, 3, 5, 6, 6, 8], cols = ['#1d4554', '#3a7185', '#7fb1be', '#d3ecf0', '#7fb1be', '#3a7185', '#1d4554'];
    const cups = vals.map((v, i) => { const x = 12 + i * 26.5; const tc = i === 2 || i === 3 || i === 4 ? '#0f2b33' : '#eaf6f8';
      return `<path d="M${x} 52 h22 l-3.5 46 h-15 z" fill="${cols[i]}"/><path d="M${x + 1} 52 h20 l-.4 5 h-19.2 z" fill="#fff" opacity=".25"/><text x="${x + 11}" y="83" font-size="17" text-anchor="middle" fill="${tc}" font-family="Black Han Sans,sans-serif">${i === 1 || i === 5 ? '?' : v}</text>`; }).join('');
    return `<svg viewBox="0 0 200 150" aria-hidden="true"><ellipse cx="100" cy="104" rx="96" ry="12" fill="#0b211b" opacity=".6"/>${cups}<text x="100" y="128" font-size="11" text-anchor="middle" fill="#b4c2b9">진함 ← 연함 → 진함</text></svg>`;
  })(),
  eq: (() => {
    const s = '12×3+4=40', c = [2, 1, 2, 0, 2, 1, 2, 0, 2], col = ['#d9434a', '#e9b92c', '#2fb36b'], tc = ['#fff', '#2a2100', '#06210f'];
    const row = [...s].map((ch, i) => `<rect x="${8 + i * 20.6}" y="58" width="18" height="18" rx="4" fill="${col[c[i]]}"/><text x="${17 + i * 20.6}" y="72" font-size="12.5" font-weight="700" text-anchor="middle" fill="${tc[c[i]]}">${ch}</text>`).join('');
    const row0 = [...'93-7=84+2'].map((ch, i) => `<rect x="${8 + i * 20.6}" y="34" width="18" height="18" rx="4" fill="${col[[0, 0, 0, 0, 2, 1, 0, 1, 0][i]]}" opacity=".55"/>`).join('');
    const blank = Array.from({ length: 9 }, (_, i) => `<rect x="${8 + i * 20.6}" y="82" width="18" height="18" rx="4" fill="none" stroke="#b4c2b9" stroke-opacity=".4"/>`).join('');
    return `<svg viewBox="0 0 200 150" aria-hidden="true">${row0}${row}${blank}<circle cx="80" cy="120" r="7" fill="#d9434a"/><circle cx="100" cy="120" r="7" fill="#e9b92c"/><circle cx="120" cy="120" r="7" fill="#2fb36b"/></svg>`;
  })()
};
function home() {
  clearView(); location.hash = '';
  app.innerHTML = `<h1>두뇌 게임 연습장</h1>
  <p class="lead">데블스 플랜 시즌3에 나온 게임 여섯 개를 컴퓨터와 1:1로 연습해요. 난이도를 고르고 게임을 누르면 바로 시작해요.</p>
  <div class="opts">
    <div class="seg" role="radiogroup" aria-label="컴퓨터 난이도">
      ${LVN.map((n, i) => `<button role="radio" data-lv="${i}" aria-checked="${settings.level === i}"><b>${n}</b><small>${['가볍게', '기본기', '조금 더', '수 읽기', '최강'][i]}</small></button>`).join('')}
    </div>
    <label class="tg"><input type="checkbox" id="opt-timer" ${settings.timer ? 'checked' : ''}> 제한시간 켜기 (방송 기준 시간)</label>
  </div>
  <div class="cards">
    <button class="card" data-g="pg">${ART.pg}<div><h2>포인트 오목</h2><p class="src">유배지 최종전</p><p>지정된 3칸에 점수를 몰래 걸어 돌을 따내요. 19×19, 정확히 5목을 먼저.</p></div></button>
    <button class="card" data-g="gr">${ART.gr}<div><h2>그라데이션</h2><p class="src">6일차 감옥 매치</p><p>합 30 이하 숫자 7개를 컵에 담고, 컵 색만 보고 맞붙어요. 2판 선승.</p></div></button>
    <button class="card" data-g="wg">${WG_ART}<div><h2>벽바둑 2</h2><p class="src">4일차 감옥 매치</p><p>사각 말은 직진, 원형 말은 꺾어서. 움직일 때마다 벽을 세워 더 넓은 땅을 차지해요.</p></div></button>
    <button class="card" data-g="eq">${ART.eq}<div><h2>수식 신호등</h2><p class="src">결승 3국</p><p>9칸 수식을 숨기고 신호등 색 힌트로 상대 수식을 먼저 맞혀요.</p></div></button>
    <button class="card" data-g="sc">${SC_ART}<div><h2>비밀 코드</h2><p class="src">7화 탈락 매치</p><p>카드 26장 중 조건을 모두 만족하는 4장을 찾아 버저를 먼저 눌러요. 혼자 연습도 돼요.</p></div></button>
    <button class="card" data-g="hw">${HW_ART}<div><h2>히든 워드</h2><p class="src">5일차 메인 매치</p><p>내 단어는 숨기고, 힌트의 유사도를 보고 컴퓨터의 숨은 단어를 맞혀요. 단어 데이터가 커서 처음 열 때 조금 걸려요.</p></div></button>
  </div>
  <p class="foot">팬이 만든 연습용 페이지로 넷플릭스·제작사와 관계없어요. 방송에서 확인되지 않은 세부 규칙 일부는 가정으로 채웠고, 각 게임의 ‘규칙’에 표시해 두었어요.</p>`;
  app.querySelectorAll('.seg button').forEach(b => b.onclick = () => { settings.level = +b.dataset.lv; saveSettings(); app.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-checked', String(x === b))); });
  $('#opt-timer').onchange = e => { settings.timer = e.target.checked; saveSettings(); };
  app.querySelectorAll('.card').forEach(c => c.onclick = () => GAMES[c.dataset.g]());
}

/* ---------- 포인트 오목 ---------- */
const PG_RULES = `<ul>
<li>19×19 판에서 나는 흑돌, 컴퓨터는 백돌</li>
<li>매 라운드 선택자가 가로·세로·대각선으로 붙은 빈 점 3개(A·B·C)를 지정. 선택자는 라운드마다 바뀌고 첫 선택자는 무작위</li>
<li>둘 다 매 라운드 10점에 이월 점수를 더해 받고, 세 칸에 최소 1점씩 몰래 걸기 (90초)</li>
<li>칸마다 더 많이 건 쪽이 돌을 놓음. 같으면 선택자가 아닌 쪽이 놓음</li>
<li>쓰고 남은 점수는 절반(내림)만 다음 라운드로 이월. 상대의 베팅과 남은 점수는 비공개</li>
<li>정확히 5목을 먼저 만들면 승리, 6목 이상은 인정 안 됨. 같은 라운드에 둘 다 5목이면 줄 수가 많은 쪽이 이기고, 같으면 계속</li></ul>
<p class="note">가정: 이미 돌이 있는 점은 지정 불가 · 시간 초과 시 지정은 무작위, 베팅은 그때까지 입력한 값으로 제출 · 지정할 3칸이 더 없으면 무승부</p>`;
function startPG() {
  clearView(); location.hash = 'point-gomoku';
  const lv = settings.level, N = PG.N;
  const st = { b: PG.newBoard(), round: 0, selector: R() < 0.5 ? 1 : 2, carry: { 1: 0, 2: 0 }, pts: { 1: 10, 2: 10 }, est: { pts: 10, carry: 0 },
    phase: '', trip: null, sel: [], bet: [1, 1, 1], aiB: null, last: [], lines: [], log: [], aiLog: [], res: null, zoom: false };
  let stopT = () => { };
  function keepTimer(note, mk) {
    if (note === 'keep' && st.tmEl) $('#tm').replaceWith(st.tmEl); else { stopT(); stopT = mk(); }
    st.tmEl = $('#tm');
  }
  app.innerHTML = gameBar('포인트 오목', PG_RULES) + `
  <div class="status" id="pgst"></div>
  <div class="pgl"><div><div class="bwrap" id="bw"><svg id="bd" viewBox="0 0 400 400" role="img" aria-label="19×19 오목판"></svg></div>
  <div class="row" style="margin-top:8px"><button class="btn sm" id="zm">판 확대</button><span class="msg">휴대폰에서는 확대한 뒤 정확히 눌러 보세요.</span></div></div>
  <div><div class="panel" id="pp"></div><div class="log" id="pl"></div></div></div>`;
  bindBar();
  $('#zm').onclick = () => { st.zoom = !st.zoom; $('#bw').classList.toggle('zoom', st.zoom); $('#zm').textContent = st.zoom ? '판 축소' : '판 확대'; };
  const svg = $('#bd');
  svg.addEventListener('click', e => {
    if (st.phase !== 'select') return;
    const m = svg.getScreenCTM(); if (!m) return;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const q = pt.matrixTransform(m.inverse());
    const x = Math.round((q.x - 20) / 20), y = Math.round((q.y - 20) / 20);
    if (x < 0 || y < 0 || x >= N || y >= N) return;
    const p = y * N + x; if (st.b[p]) return;
    const i = st.sel.indexOf(p);
    if (i >= 0) st.sel.splice(i, 1); else { if (st.sel.length >= 3) st.sel.shift(); st.sel.push(p); }
    drawBoard(); drawPanel('keep');
  });
  const X = p => 20 + (p % N) * 20, Y = p => 20 + Math.floor(p / N) * 20;
  function drawBoard() {
    let s = `<defs><radialGradient id="sb" cx=".35" cy=".3"><stop offset="0" stop-color="#6a6a6a"/><stop offset="1" stop-color="#0b0b0b"/></radialGradient><radialGradient id="sw" cx=".35" cy=".3"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cbc3b2"/></radialGradient><linearGradient id="wd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6b96f"/><stop offset="1" stop-color="#c88c42"/></linearGradient></defs>
      <rect width="400" height="400" fill="url(#wd)"/><g stroke="#5b3c19" stroke-width=".9" opacity=".8">`;
    for (let i = 0; i < N; i++) { const c = 20 + i * 20; s += `<line x1="20" y1="${c}" x2="380" y2="${c}"/><line x1="${c}" y1="20" x2="${c}" y2="380"/>`; }
    s += '</g>';
    for (const a of [3, 9, 15]) for (const c of [3, 9, 15]) s += `<circle cx="${20 + a * 20}" cy="${20 + c * 20}" r="2.6" fill="#5b3c19"/>`;
    for (let p = 0; p < PG.SZ; p++) if (st.b[p]) s += `<circle cx="${X(p)}" cy="${Y(p) + 1.2}" r="9" fill="#000" opacity=".25"/><circle cx="${X(p)}" cy="${Y(p)}" r="9" fill="url(#${st.b[p] === 1 ? 'sb' : 'sw'})"/>`;
    for (const p of st.last) s += `<circle cx="${X(p)}" cy="${Y(p)}" r="2.8" fill="#ff6b57"/>`;
    for (const L of st.lines) s += `<polyline points="${L.map(p => X(p) + ',' + Y(p)).join(' ')}" fill="none" stroke="#ff6b57" stroke-width="4" stroke-linecap="round" opacity=".9"/>`;
    if (st.trip && (st.phase === 'bet' || st.phase === 'aisel')) st.trip.forEach((p, i) => {
      s += `<circle cx="${X(p)}" cy="${Y(p)}" r="9.5" fill="rgba(255,107,87,.18)" stroke="#ff6b57" stroke-width="2.4"/><text x="${X(p)}" y="${Y(p) + 4.4}" font-size="12.5" font-weight="700" text-anchor="middle" fill="#b8321f">${'ABC'[i]}</text>`;
    });
    if (st.phase === 'select') for (const p of st.sel) s += `<circle cx="${X(p)}" cy="${Y(p)}" r="8" fill="#ff6b57" opacity=".85"/>`;
    svg.innerHTML = s;
  }
  function drawStatus() {
    $('#pgst').innerHTML = `<span><b>라운드 ${st.round}</b> · 선택자 ${st.selector === 1 ? '나' : '컴퓨터'}</span>
      <span class="row"><span class="pill"><i class="dot b"></i>나 <b>${st.pts[1]}점</b></span><span class="pill"><i class="dot w"></i>컴퓨터 <b>?점</b></span></span>`;
  }
  function drawLog() {
    $('#pl').innerHTML = st.log.length ? `<ol reversed>${st.log.slice(0, 8).map(t => `<li>${t}</li>`).join('')}</ol>` : '';
  }
  function drawPanel(note) {
    const pp = $('#pp');
    if (st.phase === 'select') {
      const ok = st.sel.length === 3 && PG.checkTriplet(st.b, st.sel);
      pp.innerHTML = `<div id="tm"></div><h3>3칸을 지정하세요</h3><p>가로·세로·대각선으로 붙은 빈 점 3개를 누르세요. 다시 누르면 취소돼요.</p>
        <p class="msg ${st.sel.length === 3 && !ok ? 'err' : ''}">${st.sel.length < 3 ? `${st.sel.length}/3 선택` : ok ? '지정 가능' : '한 줄로 붙은 3칸이 아니에요'}</p>
        <div class="row"><button class="btn pri" id="go" ${ok ? '' : 'disabled'}>이 3칸으로 지정</button><button class="btn" id="clr">선택 지우기</button></div>`;
      $('#go').onclick = () => { stopT(); st.trip = PG.checkTriplet(st.b, st.sel); toBet(); };
      $('#clr').onclick = () => { st.sel = []; drawBoard(); drawPanel('keep'); };
      keepTimer(note, () => timer($('#tm'), 90, () => { st.trip = pick(PG.candTriplets(st.b)); toast('시간 초과: 3칸을 무작위로 지정했어요'); toBet(); }));
      return;
    }
    if (st.phase === 'aisel') { stopT(); pp.innerHTML = `<h3>컴퓨터가 3칸을 고르는 중</h3><p><span class="think"></span> 잠시만요</p>`; return; }
    if (st.phase === 'bet') {
      const used = sum3(st.bet), left = st.pts[1] - used;
      pp.innerHTML = `<div id="tm"></div><h3>A·B·C에 점수 걸기</h3><p>칸마다 최소 1점. 같으면 ${st.selector === 1 ? '컴퓨터(선택자 아님)' : '나(선택자 아님)'}가 가져가요.</p>
        ${[0, 1, 2].map(i => `<div class="betrow"><span class="lab">${'ABC'[i]}</span><div class="step"><button data-i="${i}" data-d="-1" aria-label="${'ABC'[i]} 1점 빼기">−</button><output>${st.bet[i]}</output><button data-i="${i}" data-d="1" aria-label="${'ABC'[i]} 1점 더하기">+</button></div></div>`).join('')}
        <div class="sum"><span>걸기 <b>${used}</b> / 보유 ${st.pts[1]}</span><span>남는 ${left}점 → 이월 <b>${Math.floor(left / 2)}점</b></span></div>
        <div class="row"><button class="btn pri" id="go">베팅 확정</button><button class="btn" id="mn">모두 1점</button></div>`;
      pp.querySelectorAll('.step button').forEach(b => b.onclick = () => {
        const i = +b.dataset.i, d = +b.dataset.d, nv = st.bet[i] + d;
        if (nv < 1 || sum3(st.bet) + d > st.pts[1]) return;
        st.bet[i] = nv; drawPanel('keep');
      });
      $('#go').onclick = () => { stopT(); resolveRound(); };
      $('#mn').onclick = () => { st.bet = [1, 1, 1]; drawPanel('keep'); };
      keepTimer(note, () => timer($('#tm'), 90, () => { toast('시간 초과: 입력한 값으로 제출했어요'); resolveRound(); }));
      return;
    }
    if (st.phase === 'reveal') {
      const w = st.res.winners;
      pp.innerHTML = `<h3>라운드 ${st.round} 결과</h3><div class="res">${w.map((x, i) => `<span>${'ABC'[i]} <i class="dot ${x === 1 ? 'b' : 'w'}"></i>${x === 1 ? '나' : '컴퓨터'}</span>`).join('')}</div>
        <p class="msg">${st.res.tieFives ? '둘 다 5목을 같은 줄 수만큼 만들어 계속 진행해요. ' : ''}다음 라운드 내 점수: 10 + 이월 ${st.carry[1]} = <b>${10 + st.carry[1]}점</b></p>
        ${st.res.winner ? '' : '<div class="row"><button class="btn pri" id="nx">다음 라운드</button></div>'}`;
      const nx = $('#nx'); if (nx) { nx.onclick = newRound; nx.focus(); }
    }
  }
  function draw(note) { drawStatus(); drawBoard(); drawPanel(note); drawLog(); }
  function newRound() {
    st.round++; if (st.round > 1) st.selector = 3 - st.selector;
    st.trip = null; st.sel = []; st.bet = [1, 1, 1]; st.aiB = null; st.res = null; st.lines = [];
    if (!PG.allTriplets(st.b).length) return end(0);
    st.pts = { 1: 10 + st.carry[1], 2: 10 + st.carry[2] }; st.est.pts = 10 + st.est.carry;
    if (st.selector === 1) { st.phase = 'select'; draw(); }
    else { st.phase = 'aisel'; draw(); later(() => { st.trip = PG.aiSelect(st.b, 2, lv, { myPts: st.pts[2], oppPts: st.est.pts }); toBet(); }, 500); }
  }
  function toBet() {
    st.phase = 'bet';
    st.aiB = PG.aiBet(st.b, st.trip, 2, lv, { myPts: st.pts[2], oppPts: st.est.pts }, st.selector === 2);
    draw();
  }
  function resolveRound() {
    if (st.phase !== 'bet') return;
    const bets = { 1: st.bet.slice(), 2: st.aiB };
    const res = PG.resolve(st.b, st.trip, bets, st.selector);
    st.carry = { 1: Math.floor((st.pts[1] - sum3(bets[1])) / 2), 2: Math.floor((st.pts[2] - sum3(bets[2])) / 2) };
    PG.estUpdate(st.est, bets[2], res.winners, 2, st.selector === 2);
    st.aiLog.push({ r: st.round, sel: st.selector, b: bets[2].slice(), p: st.pts[2], mine: bets[1].slice() });
    const mine = res.winners.filter(x => x === 1).length;
    st.log.unshift(`라운드 ${st.round} · 선택 ${st.selector === 1 ? '나' : '컴퓨터'} · 나 ${mine}칸 / 컴퓨터 ${3 - mine}칸 · 내 베팅 ${bets[1].join('-')}`);
    st.last = st.trip.slice(); st.lines = res.lines; st.res = res; st.phase = 'reveal'; draw();
    if (res.winner) later(() => end(res.winner), 900);
  }
  function end(w) {
    st.phase = 'over'; drawPanel();
    const rows = st.aiLog.map(x => `<tr><td>${x.r}</td><td>${x.sel === 1 ? '나' : '컴퓨터'}</td><td>${x.mine.join('-')}</td><td>${x.b.join('-')}</td><td>${x.p}</td></tr>`).join('');
    modal(w === 1 ? '승리했어요' : w === 2 ? '컴퓨터 승리' : '무승부',
      `<p>${w ? `${st.round}라운드에 ${w === 1 ? '내가' : '컴퓨터가'} 정확히 5목을 완성했어요.` : '더 지정할 3칸이 없어 무승부예요.'}</p>
       <p class="msg">이제 공개: 라운드별 베팅 (A-B-C)</p><div style="overflow-x:auto"><table><tr><th>R</th><th>선택자</th><th>나</th><th>컴퓨터</th><th>컴퓨터 보유</th></tr>${rows}</table></div>`,
      [{ label: '다시 하기', pri: true, fn: startPG }, { label: '판 보기', fn: () => { $('#pp').innerHTML = '<h3>게임 종료</h3><div class="row"><button class="btn pri" id="again">다시 하기</button></div>'; $('#again').onclick = startPG; } }, { label: '게임 선택', fn: home }]);
  }
  newRound();
}

/* ---------- 그라데이션 ---------- */
const GR_RULES = `<ul>
<li>판마다 0~9 큐브를 2개씩(20개) 새로 받아, 그중 7개를 컵 7개에 하나씩 넣기 (5분)</li>
<li>합계 30 이하, 왼쪽부터 같거나 커지게 배치 → 고른 숫자는 자동으로 작은 순서대로 들어가요</li>
<li>컵 색: 양 끝이 가장 진하고 가운데로 갈수록 연함 (1·7번 / 2·6번 / 3·5번 / 4번). 상대는 색만 볼 수 있음</li>
<li>선공이 컵을 내면 후공은 그 색만 보고 컵을 냄 → 큰 숫자가 1점, 같으면 0점</li>
<li>라운드 승자가 다음 라운드 선공. 7라운드 뒤 점수가 많은 쪽이 판 승리, 동점이면 그 판 재경기</li>
<li>판 승자가 다음 판 선공, 2판을 먼저 이기면 최종 승리</li></ul>
<p class="note">가정: 큐브는 각자 따로 받음 · 동점 라운드 뒤에는 선공 유지 · 첫 판 선공은 무작위 · 시간 초과 시 남은 칸을 무작위로 채움</p>`;
const SHN = ['가장 진함', '진함', '연함', '가장 연함'];
function startGR() {
  clearView(); location.hash = 'gradation';
  const lv = settings.level;
  const st = { wins: { 1: 0, 2: 0 }, match: 1, replay: false, first: R() < 0.5 ? 1 : 2, phase: 'setup', pv: [], my: null, ai: null, round: 0, score: { 1: 0, 2: 0 }, hRev: [], aRev: [], cur: {}, hist: [], allHist: [] };
  let stopT = () => { };
  app.innerHTML = gameBar('그라데이션', GR_RULES) + `<div class="status" id="gst"></div><div class="grl"><div class="tablebox" id="tb"></div><div><div class="panel" id="gp"></div><div class="log" id="gl"></div></div></div>`;
  bindBar();
  const cupHtml = (pos, v, cls = '', attrs = '') => `<button class="cup s${GR.shade(pos)} ${cls}" ${attrs}><span>${v}</span></button>`;
  function drawStatus() {
    $('#gst').innerHTML = `<span><b>${st.match}판${st.replay ? ' 재경기' : ''}</b> · 라운드 ${Math.max(1, Math.min(st.round, 7))}/7 · 판 승수 나 <b>${st.wins[1]}</b> : <b>${st.wins[2]}</b> 컴퓨터</span>
      <span>이번 판 점수 나 <b>${st.score[1]}</b> : <b>${st.score[2]}</b> 컴퓨터</span>`;
  }
  function drawSetup(note) {
    const cnt = Array(10).fill(0); st.pv.forEach(v => cnt[v]++);
    const s = st.pv.reduce((a, b) => a + b, 0), sorted = st.pv.slice().sort((a, b) => a - b);
    $('#tb').innerHTML = `<div class="side"><h3>내 컵 배치 <small>합 ${s} / 30</small></h3>
      <div class="meter ${s > 30 ? 'over' : ''}"><i style="width:${Math.min(100, s / 30 * 100)}%"></i></div>
      <div class="cups" style="margin-top:12px">${Array.from({ length: 7 }, (_, i) => i < sorted.length ? cupHtml(i, sorted[i], '', `data-rm="${sorted[i]}" aria-label="${sorted[i]} 빼기"`) : `<div class="cup empty s${GR.shade(i)}"><span></span></div>`).join('')}</div>
      <p class="msg">컵을 누르면 그 숫자를 빼요. 숫자는 자동으로 작은 순서대로 들어가요.</p>
      <div class="keypad">${Array.from({ length: 10 }, (_, v) => `<button data-v="${v}" ${cnt[v] >= 2 || st.pv.length >= 7 || s + v > 30 ? 'disabled' : ''}>${v}<small>남은 ${2 - cnt[v]}</small></button>`).join('')}</div></div>`;
    $('#tb').querySelectorAll('.keypad button').forEach(b => b.onclick = () => { st.pv.push(+b.dataset.v); drawSetup('keep'); });
    $('#tb').querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { const i = st.pv.lastIndexOf(+b.dataset.rm); if (i >= 0) st.pv.splice(i, 1); drawSetup('keep'); });
    const err = GR.validate(sorted);
    const gp = $('#gp');
    if (note !== 'keep') {
      gp.innerHTML = `<div id="tm"></div><h3>${st.match}판${st.replay ? ' 재경기' : ''} 컵 채우기</h3><p>0~9 큐브(각 2개) 중 7개를 골라요. 합계는 30 이하.</p><p class="msg" id="gm"></p>
        <div class="row"><button class="btn pri" id="ok">이대로 확정</button><button class="btn" id="rnd">무작위 채우기</button><button class="btn" id="clr">비우기</button></div>`;
      stopT = timer($('#tm'), 300, () => { autoFill(); toast('시간 초과: 남은 칸을 채워 확정했어요'); confirmSetup(); });
      $('#ok').onclick = () => { if (!GR.validate(st.pv.slice().sort((a, b) => a - b))) { stopT(); confirmSetup(); } };
      $('#rnd').onclick = () => { st.pv = pick(GR.all().filter(a => GR.sum(a) >= 26)).slice(); drawSetup('keep'); };
      $('#clr').onclick = () => { st.pv = []; drawSetup('keep'); };
    }
    $('#gm').textContent = err || '확정할 수 있어요'; $('#gm').className = 'msg' + (err && st.pv.length === 7 ? ' err' : '');
    $('#ok').disabled = !!err;
  }
  function autoFill() {
    const sorted = st.pv.slice().sort((a, b) => a - b);
    if (!GR.validate(sorted)) return;
    const ok = GR.all().filter(A => { const c = A.slice(); for (const v of st.pv) { const i = c.indexOf(v); if (i < 0) return false; c.splice(i, 1); } return true; });
    st.pv = (ok.length ? pick(ok) : pick(GR.all())).slice();
  }
  function confirmSetup() {
    st.my = st.pv.slice().sort((a, b) => a - b).map(v => ({ v, used: false }));
    st.phase = 'play'; nextRound();
  }
  function drawTable() {
    const used = [0, 0, 0, 0]; st.ai.forEach((c, p) => { if (c.used) used[GR.shade(p)]++; });
    const rem = [0, 1, 2, 3].map(s => (s === 3 ? 1 : 2) - used[s]);
    const remHtml = rem.map((n, s) => Array.from({ length: n }, () => `<div class="cup s${s}" title="${SHN[s]}"><span></span></div>`).join('')).join('');
    const c = st.cur, canPick = st.phase === 'meFirst' || st.phase === 'meSecond';
    const aiSlot = c.a !== undefined ? (c.shown ? cupHtml(c.a, st.ai[c.a].v, '', 'disabled') : cupHtml(c.a, '?', '', 'disabled')) : '<div class="ph"></div>';
    const meSlot = c.h !== undefined ? cupHtml(c.h, st.my[c.h].v, '', 'disabled') : '<div class="ph"></div>';
    $('#tb').innerHTML = `<div class="side"><h3>컴퓨터 <small>남은 컵 색</small></h3><div class="shades">${remHtml || '<span class="msg">모두 사용</span>'}</div></div>
      <div class="duel"><div class="slot">${aiSlot}<span>컴퓨터</span></div><span class="vs">VS</span><div class="slot">${meSlot}<span>나</span></div></div>
      <div class="side"><h3>내 컵 <small>${canPick ? '낼 컵을 누르세요' : ''}</small></h3>
      <div class="cups play">${st.my.map((m, p) => cupHtml(p, m.v, m.used ? 'used' : '', `data-p="${p}" ${m.used || !canPick ? 'disabled' : ''} aria-label="${p + 1}번 컵 ${m.v}"`)).join('')}</div></div>`;
    $('#tb').querySelectorAll('.cups.play .cup').forEach(b => b.onclick = () => humanPick(+b.dataset.p));
  }
  function drawPanel() {
    const gp = $('#gp'), c = st.cur;
    const msg = {
      aiFirst: '<h3>컴퓨터가 선공</h3><p><span class="think"></span> 컵을 고르는 중</p>',
      meSecond: `<h3>내 차례 (후공)</h3><p>컴퓨터가 <b>${c.a !== undefined ? SHN[GR.shade(c.a)] : ''}</b> 컵을 냈어요. 낼 컵을 고르세요.</p>`,
      meFirst: '<h3>내가 선공</h3><p>먼저 낼 컵을 고르세요. 컴퓨터는 색만 보고 응수해요.</p>',
      aiSecond: '<h3>컴퓨터 응수 중</h3><p><span class="think"></span> 색을 보고 고르는 중</p>'
    }[st.phase];
    if (msg) { gp.innerHTML = msg; return; }
    if (st.phase === 'reveal') {
      const r = st.hist[st.hist.length - 1];
      gp.innerHTML = `<h3>${r.w === 1 ? '내가 이겼어요' : r.w === 2 ? '컴퓨터가 이겼어요' : '무승부'}</h3><p>나 <b>${r.hv}</b> vs 컴퓨터 <b>${r.av}</b> · 다음 선공: ${st.first === 1 ? '나' : '컴퓨터'}</p>
        <div class="row"><button class="btn pri" id="nx">${st.round >= 7 ? '판 결과 보기' : '다음 라운드'}</button></div>`;
      $('#nx').onclick = () => st.round >= 7 ? matchEnd() : nextRound(); $('#nx').focus();
    }
  }
  function drawLog() {
    $('#gl').innerHTML = st.hist.length ? `<ol class="hist">${st.hist.map(h => `<li>${h.first === 1 ? '나 선공' : '컴퓨터 선공'} · 나 ${h.hv} vs 컴퓨터 ${h.av}(${SHN[h.as]}) → ${h.w === 1 ? '나' : h.w === 2 ? '컴퓨터' : '무'}</li>`).join('')}</ol>` : '';
  }
  function draw() { drawStatus(); if (st.phase === 'setup') { drawSetup(); } else { drawTable(); drawPanel(); } drawLog(); }
  function newMatch(replay) {
    st.replay = replay; st.phase = 'setup'; st.pv = []; st.ai = GR.aiArrange(lv).map(v => ({ v, used: false }));
    st.my = null; st.round = 0; st.score = { 1: 0, 2: 0 }; st.hRev = []; st.aRev = []; st.hist = []; st.cur = {};
    draw();
  }
  function nextRound() {
    st.round++; st.cur = {};
    if (st.first === 2) {
      st.phase = 'aiFirst'; draw();
      later(() => { st.cur.a = GR.aiChoose(lv, st.ai, st.hRev, null, { ai: st.score[2], hu: st.score[1] }, 2); st.phase = 'meSecond'; draw(); }, 600);
    } else { st.phase = 'meFirst'; draw(); }
  }
  function humanPick(p) {
    if (st.my[p].used) return;
    if (st.phase === 'meFirst') {
      st.cur.h = p; st.phase = 'aiSecond'; draw();
      later(() => { st.cur.a = GR.aiChoose(lv, st.ai, st.hRev, GR.shade(p), { ai: st.score[2], hu: st.score[1] }, 1); reveal(); }, 700);
    } else if (st.phase === 'meSecond') { st.cur.h = p; reveal(); }
  }
  function reveal() {
    const { a, h } = st.cur, av = st.ai[a].v, hv = st.my[h].v;
    st.ai[a].used = true; st.my[h].used = true; st.cur.shown = true;
    st.hRev.push({ s: GR.shade(h), v: hv }); st.aRev.push({ s: GR.shade(a), v: av });
    const w = hv > av ? 1 : av > hv ? 2 : 0;
    st.hist.push({ first: st.first, hv, av, as: GR.shade(a), w });
    if (w) { st.score[w]++; st.first = w; }
    st.phase = 'reveal'; draw();
  }
  function matchEnd() {
    const s1 = st.score[1], s2 = st.score[2], aiVals = st.ai.map(c => c.v).join(' ');
    st.allHist.push(`${st.match}판${st.replay ? ' 재경기' : ''}: 나 ${s1} : ${s2} 컴퓨터 (컴퓨터 배치 ${aiVals})`);
    if (s1 === s2) {
      modal('동점, 재경기', `<p>${s1} : ${s2} 동점이라 ${st.match}판을 다시 해요.</p><p class="msg">컴퓨터 배치였던 숫자: ${aiVals}</p>`, [{ label: '재경기 시작', pri: true, fn: () => newMatch(true) }]);
      return;
    }
    const w = s1 > s2 ? 1 : 2; st.wins[w]++; st.first = w;
    if (st.wins[w] >= 2) {
      modal(w === 1 ? '최종 승리' : '컴퓨터 최종 승리', `<p>판 승수 나 ${st.wins[1]} : ${st.wins[2]} 컴퓨터</p><ul class="hist">${st.allHist.map(x => `<li>${x}</li>`).join('')}</ul>`,
        [{ label: '다시 하기', pri: true, fn: startGR }, { label: '게임 선택', fn: home }]);
      return;
    }
    modal(`${st.match}판 ${w === 1 ? '승리' : '패배'}`, `<p>나 ${s1} : ${s2} 컴퓨터 · 판 승수 ${st.wins[1]} : ${st.wins[2]}</p><p class="msg">컴퓨터 배치였던 숫자: ${aiVals}. 다음 판 선공은 ${w === 1 ? '나' : '컴퓨터'}예요.</p>`,
      [{ label: '다음 판', pri: true, fn: () => { st.match++; newMatch(false); } }]);
  }
  newMatch(false);
}

/* ---------- 수식 신호등 ---------- */
const EQ_RULES = `<ul>
<li>0~9, + − × ÷ ^ = 로 9칸 수식을 만들어 숨기기 (5분)</li>
<li>등호는 1개, 양변이 같아야 함. 나눗셈은 나누어떨어질 때만. 계산 순서는 ^ → ×÷ → +− (^는 오른쪽부터)</li>
<li>기호끼리 붙을 수 없고, 숫자로 시작해 숫자로 끝남. 두 자리 이상 수는 0으로 시작 불가, 0^0 불가</li>
<li>매 턴 서로 상대 수식을 동시에 추측 (식이 성립하지 않아도 됨, 5분)</li>
<li>초록: 자리까지 맞음 · 노랑: 있지만 자리가 다름 · 빨강: 없음. 정답보다 많이 쓴 같은 문자는 초과분이 빨강</li>
<li>시간 안에 못 내면 그 턴 힌트 없음. 먼저 맞히면 승리, 같은 턴에 둘 다 맞히면 새 수식으로 재대결</li></ul>
<p class="note">가정: 나눗셈은 중간 계산까지 나누어떨어져야 함 · 계산 중 1000조를 넘는 수는 불가 · 결과가 음수인 식(예: 1−3=0−2 형태)은 허용 · 수식 만들기 시간 초과 시 무작위 수식</p>`;
function startEQ() {
  clearView(); location.hash = 'equation-light';
  const lv = settings.level;
  const st = { phase: 'make', input: '', mine: '', ai: '', myH: [], aiH: [], turn: 0, aiGuess: null, waiting: false, hide: false, round: 1 };
  let stopT = () => { }, cancelAI = () => { };
  addDispose(() => cancelAI());
  app.innerHTML = gameBar('수식 신호등', EQ_RULES) + `<div class="status" id="est"></div>
    <div class="eql"><div class="boardbox a-mine"><h3>내 추측 <small>컴퓨터 수식 맞히기</small></h3><div class="grid" id="gm"></div></div>
    <div class="a-pan"><div class="panel" id="ep"></div><div class="kbd" id="kb"></div></div>
    <div class="boardbox a-ai"><h3>컴퓨터 추측 <small>내 수식 공략 중</small></h3><div class="grid small" id="ga"></div></div></div>`;
  bindBar();
  const cellRow = (s, fb, cur) => `<div class="line">${Array.from({ length: 9 }, (_, i) => `<div class="cell ${fb ? 'c' + fb[i] : ''} ${cur && i === s.length ? 'cur' : ''}">${s[i] ? DISP(s[i]) : ''}</div>`).join('')}</div>`;
  function keyState() { const k = {}; for (const { g, fb } of st.myH) if (fb) for (let i = 0; i < 9; i++) { const c = g[i]; k[c] = Math.max(k[c] ?? -1, fb[i]); } return k; }
  function drawKbd() {
    const k = st.phase === 'guess' ? keyState() : {};
    const key = c => `<button class="key ${k[c] !== undefined ? 'c' + k[c] : ''}" data-k="${c}" aria-label="${DISP(c)}">${DISP(c)}</button>`;
    $('#kb').innerHTML = `<div>${[...'12345'].map(key).join('')}<button class="key" data-k="B" aria-label="지우기">⌫</button></div><div>${[...'67890'].map(key).join('')}<button class="key" data-k="C" aria-label="모두 지우기">↺</button></div><div>${[...'+-*/^='].map(key).join('')}</div>`;
    $('#kb').querySelectorAll('.key').forEach(b => b.onclick = () => press(b.dataset.k));
  }
  function press(k) {
    if (st.phase !== 'make' && st.phase !== 'guess') return;
    if (st.phase === 'guess' && st.waiting) return;
    if (k === 'B') st.input = st.input.slice(0, -1);
    else if (k === 'C') st.input = '';
    else if (st.input.length < 9) st.input += k;
    drawInput();
  }
  function drawStatus() {
    const sec = st.mine ? (st.hide ? '●●●●●●●●●' : disp(st.mine)) : '아직 없음';
    $('#est').innerHTML = `<span><b>${st.phase === 'make' ? '수식 만들기' : `턴 ${st.turn}`}</b>${st.round > 1 ? ` · 재대결 ${st.round - 1}` : ''}</span>
      <span class="row">내 수식 <b class="secret">${sec}</b>${st.mine ? `<button class="btn sm" id="hd">${st.hide ? '보이기' : '가리기'}</button>` : ''}</span>`;
    const hd = $('#hd'); if (hd) hd.onclick = () => { st.hide = !st.hide; drawStatus(); };
  }
  function drawBoards() {
    $('#gm').innerHTML = st.myH.map(h => h.g ? cellRow(h.g, h.fb) : '<div class="tmo">시간 초과 · 힌트 없음</div>').join('') || '<p class="msg">아직 추측이 없어요.</p>';
    $('#ga').innerHTML = st.aiH.map(h => cellRow(h.g, h.fb)).join('') || '<p class="msg">컴퓨터 추측이 여기에 쌓여요.</p>';
  }
  function drawInput() {
    const box = $('#inp'); if (!box) return;
    box.innerHTML = cellRow(st.input, null, true);
    if (st.phase === 'make') {
      const err = st.input.length ? EQ.validate(st.input) : null;
      $('#em').textContent = st.input.length < 9 ? `${st.input.length}/9칸` : err || '사용할 수 있는 수식이에요';
      $('#em').className = 'msg' + (st.input.length === 9 && err ? ' err' : '');
      $('#ok').disabled = st.input.length < 9 || !!err;
    } else {
      $('#em').textContent = st.waiting ? '' : st.input.length < 9 ? `${st.input.length}/9칸` : '제출할 수 있어요 (식이 안 맞아도 됨)';
      $('#ok').disabled = st.input.length < 9 || st.waiting;
    }
  }
  function drawPanel() {
    const ep = $('#ep');
    if (st.phase === 'make') {
      ep.innerHTML = `<div id="tm"></div><h3>${st.round > 1 ? '재대결: ' : ''}내 수식 만들기</h3><p>컴퓨터가 맞힐 9칸 수식이에요.</p><div id="inp"></div><p class="msg" id="em"></p>
        <div class="row"><button class="btn pri" id="ok">이 수식으로 확정</button><button class="btn" id="rnd">무작위 수식</button></div>`;
      $('#ok').onclick = () => { if (!EQ.validate(st.input)) { stopT(); startGuessing(st.input); } };
      $('#rnd').onclick = () => { st.input = EQ.randomEquation(1); drawInput(); };
      stopT = timer($('#tm'), 300, () => { const q = !EQ.validate(st.input) && st.input.length === 9 ? st.input : EQ.randomEquation(1); toast('시간 초과: ' + (q === st.input ? '입력한 수식으로 확정했어요' : '무작위 수식으로 정했어요')); startGuessing(q); });
    } else if (st.phase === 'guess') {
      ep.innerHTML = `<div id="tm"></div><h3>턴 ${st.turn}: 컴퓨터 수식 추측</h3><div id="inp"></div><p class="msg" id="em"></p>
        <div class="row"><button class="btn pri" id="ok">추측 제출</button><span class="msg" id="aiw">${st.aiGuess ? '컴퓨터는 이미 추측을 냈어요' : '<span class="think"></span> 컴퓨터 생각 중'}</span></div>`;
      $('#ok').onclick = () => submit(false);
      stopT = timer($('#tm'), 300, () => { toast('시간 초과: 이번 턴은 힌트가 없어요'); submit(true); });
    } else if (st.phase === 'over') {
      ep.innerHTML = `<h3>게임 종료</h3><p>${st.resText || ''}</p><div class="row"><button class="btn pri" id="again">다시 하기</button><button class="btn" id="home2">게임 선택</button></div>`;
      $('#again').onclick = startEQ; $('#home2').onclick = home; return;
    }
    drawInput();
  }
  function draw() { drawStatus(); drawPanel(); drawBoards(); drawKbd(); }
  function startGuessing(q) {
    st.mine = q; st.ai = EQ.randomEquation(lv); st.phase = 'guess'; st.input = ''; st.turn = 0; nextTurn();
  }
  function nextTurn() {
    st.turn++; st.aiGuess = null; st.waiting = false; st.input = '';
    cancelAI = EQ.aiGuessAsync(st.aiH, lv, g => { st.aiGuess = g; const w = $('#aiw'); if (w) w.textContent = '컴퓨터는 이미 추측을 냈어요'; if (st.waiting) finishTurn(st.pending); });
    draw();
  }
  function submit(timeout) {
    if (st.phase !== 'guess' || st.waiting) return;
    if (!timeout && st.input.length < 9) return;
    stopT();
    st.pending = timeout ? null : st.input; st.waiting = true;
    if (st.aiGuess) finishTurn(st.pending); else { $('#aiw').innerHTML = '<span class="think"></span> 컴퓨터 추측을 기다리는 중'; drawInput(); }
  }
  function finishTurn(g) {
    if (st.phase !== 'guess') return;
    const myFb = g ? EQ.feedback(g, st.ai) : null, aiFb = EQ.feedback(st.aiGuess, st.mine);
    st.myH.push({ g, fb: myFb }); st.aiH.push({ g: st.aiGuess, fb: aiFb });
    const hOk = g === st.ai, aOk = st.aiGuess === st.mine;
    if (hOk || aOk) {
      st.phase = 'over'; st.resText = hOk && aOk ? '동시에 맞혔어요' : hOk ? `${st.turn}턴 만에 컴퓨터 수식(${disp(st.ai)})을 맞혔어요.` : `컴퓨터가 ${st.turn}턴에 내 수식을 맞혔어요. 컴퓨터 수식은 ${disp(st.ai)}였어요.`; draw();
      const reveal = `<p>컴퓨터 수식: <b class="secret">${disp(st.ai)}</b><br>내 수식: <b class="secret">${disp(st.mine)}</b></p>`;
      if (hOk && aOk) modal('동시에 맞혔어요', reveal + '<p>같은 턴에 둘 다 맞혀 새 수식으로 재대결해요.</p>', [{ label: '재대결', pri: true, fn: () => { st.round++; st.phase = 'make'; st.input = ''; st.mine = ''; st.myH = []; st.aiH = []; draw(); } }]);
      else modal(hOk ? `${st.turn}턴 만에 승리` : '컴퓨터 승리', reveal + `<p class="msg">${hOk ? '컴퓨터보다 먼저 맞혔어요.' : `컴퓨터가 ${st.turn}턴에 내 수식을 맞혔어요.`}</p>`, [{ label: '다시 하기', pri: true, fn: startEQ }, { label: '기록 보기' }, { label: '게임 선택', fn: home }]);
      return;
    }
    nextTurn();
  }
  window.onkeydown = e => {
    if (!$('#kb') || document.querySelector('.ov')) return;
    const k = e.key;
    if ('0123456789+-*/^='.includes(k) && k.length === 1) { press(k); e.preventDefault(); }
    else if (k === 'x' || k === 'X') press('*');
    else if (k === 'Backspace') { press('B'); e.preventDefault(); }
    else if (k === 'Enter') { const ok = $('#ok'); if (ok && !ok.disabled) ok.click(); }
  };
  addDispose(() => { window.onkeydown = null; });
  draw();
}

const GAMES = { pg: startPG, gr: startGR, wg: startWG, eq: startEQ, sc: startSC, hw: startHW };
const ROUTES = { 'point-gomoku': startPG, 'gradation': startGR, 'wall-go-2': startWG, 'equation-light': startEQ, 'secret-code': startSC, 'hidden-word': startHW };
function start(data) {
  if (data && data.settings) Object.assign(settings, data.settings);
  window.claude?.hot?.snapshot?.(() => ({ settings }));
  const r = ROUTES[location.hash.slice(1)];
  r ? r() : home();
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
