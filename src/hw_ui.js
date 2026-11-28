/* ---------- 히든 워드 화면 ---------- */
const HW_ART = (() => {
  const rows = [['비옷', 96.1, '#ff6b57'], ['장마', 81.3, '#7fb1be'], ['모자', 62.0, '#7fb1be']];
  const r = rows.map(([w, p, c], i) => { const y = 34 + i * 30;
    return `<text x="108" y="${y}" font-size="12" font-weight="700" fill="#f3eee3">${w}</text><text x="186" y="${y}" font-size="11" text-anchor="end" fill="#b4c2b9">${p}%</text><rect x="108" y="${y + 6}" width="78" height="5" rx="2.5" fill="#0f2b23"/><rect x="108" y="${y + 6}" width="${78 * p / 100}" height="5" rx="2.5" fill="${c}"/>`; }).join('');
  return `<svg viewBox="0 0 200 150" aria-hidden="true"><g transform="translate(0,8)"><rect x="16" y="34" width="76" height="52" rx="6" fill="#d9a45a"/><path d="M16 37 l38 28 l38 -28" fill="none" stroke="#7a5328" stroke-width="2.5"/><rect x="38" y="16" width="34" height="22" rx="4" fill="#f3eee3"/><text x="55" y="31" font-size="12" font-weight="800" text-anchor="middle" fill="#13261f">?</text></g>${r}<text x="100" y="138" font-size="11" text-anchor="middle" fill="#b4c2b9">95% 이상이면 힌트 끝</text></svg>`;
})();
const HW_RULES = `<ul>
<li>시작할 때 각자 명사 5개가 든 봉투를 받아요. 1라운드에 그중 1개를 히든 워드로 정하고, 2라운드에는 남은 4개 중 1개를 골라요</li>
<li>2라운드 동안 라운드마다 나와 컴퓨터가 한 번씩 출제자가 돼요. 순서는 무작위예요</li>
<li>출제자는 히든 워드와 관련된 힌트 명사를 하나씩 내요. 힌트마다 히든 워드와의 유사도가 공개돼요</li>
<li>유사도 95% 이상인 힌트가 나오면 그 단계 힌트는 바로 끝나요. 한 단계에 힌트는 10개까지이고, 10개 안에 95%가 안 나오면 히든 워드와 가장 가까운 단어가 공개돼요</li>
<li>그다음 상대가 히든 워드를 맞혀요. 찬스(게임당 2개)를 쓰면 답을 하나 더 낼 수 있어요 (히든 워드당 1번)</li>
<li>맞히면 맞힌 쪽 +1점이고 그 출제자 차례는 끝나요. 못 맞히면 출제자가 단계 점수(1단계 +1, 2단계 +2, 3단계 +3)를 얻고 다음 단계로 가요. 3단계까지예요</li>
<li>2라운드는 모든 점수가 2배. 점수가 높은 쪽이 이기고, 같으면 무승부예요</li>
<li>제한시간: 힌트는 단계당 5분, 답은 2분</li></ul>
<p class="note">유사도: 방송은 AI 언어 모델로 계산했지만, 여기서는 미리 계산한 단어 벡터(명사 약 1.7만 개)로 ‘히든 워드와 가까운 순위’를 구해 %로 바꿔요. 150위 안이면 95% 이상, 1위는 99.99%예요. 방송 AI보다 단어 뜻을 잘못 잡는 경우가 있어요 (예: 수도–서울이 멀게 나옴)<br>
가정: 사전에 있는 명사만 힌트·답으로 쓸 수 있음 · 히든 워드와 글자가 겹치는 단어는 힌트 불가 · 단계 점수는 단계마다 더함 · 피스 대신 찬스 2개 · 1:1 2라운드 · 시간은 방송(15분·5분)보다 짧게 · 10개 안에 95%가 없을 때 공개되는 단어는 사전에서 히든 워드와 가장 가까운 단어로 해석</p>`;

function startHW() {
  clearView(); location.hash = 'hidden-word';
  app.innerHTML = gameBar('히든 워드', HW_RULES) + '<div class="panel"><p class="msg"><i class="think"></i> 단어 데이터를 준비하는 중…</p></div>';
  bindBar();
  later(() => { HW.init(); hwGame(); }, 40);
}

function hwGame() {
  clearView(); location.hash = 'hidden-word';
  const lv = settings.level, W = HW.W, nm = w => W[w];
  const [e1, e2] = HW.envelopes();
  const st = { env: { me: e1, ai: e2 }, used: { me: [], ai: [] }, shown: [], order: Math.random() < .5 ? ['me', 'ai'] : ['ai', 'me'], round: 1, ti: 0,
    sc: { me: 0, ai: 0 }, ch: { me: 2, ai: 2 }, setter: null, h: null, F: null, clues: [], stage: 1, sClues: 0, wrong: [], chUsed: false, chOn: false,
    phase: '', log: [], near: false, endText: '' };
  if (/[?&]debug/.test(location.search)) window.__hw = { st, HW };
  let stopT = () => { };
  app.innerHTML = gameBar('히든 워드', HW_RULES) + `<div class="status" id="hwst"></div>
  <div class="hwl"><div class="a-hctrl panel" id="hwp"></div>
  <div class="a-board"><div class="boardbox"><h3>힌트 <small id="hwcnt"></small></h3><ol class="clues" id="hwc"></ol></div></div>
  <div class="a-side"><div class="panel" id="hwe"></div><div class="log" id="hwlog"></div></div></div>`;
  bindBar();

  const subj = s => s === 'me' ? '내가' : '컴퓨터가';
  const who = s => s === 'me' ? '나' : '컴퓨터';
  const rankTxt = r => r <= 1000 ? `${r}위` : '1000위 밖';
  const used = () => st.clues.map(c => c.w);
  function msg(t, err) { const m = $('#hwm'); if (m) { m.textContent = t; m.classList.toggle('err', !!err); } }

  function drawStatus() {
    const ph = st.setter && st.phase !== 'over' ? `${st.round}라운드 · ${st.setter === 'me' ? '내가 출제' : '컴퓨터 출제'} · ${st.stage}단계` : '히든 워드';
    $('#hwst').innerHTML = `<span class="row"><span class="pill"><b>${ph}</b></span></span>
      <span class="row"><span class="pill">나 <b>${st.sc.me}점</b></span><span class="pill">컴퓨터 <b>${st.sc.ai}점</b></span><span class="pill" style="color:#b4c2b9">찬스 나 ${st.ch.me} · 컴 ${st.ch.ai}</span></span>`;
  }
  function drawClues() {
    const L = st.clues;
    $('#hwcnt').textContent = L.length ? `${L.length}개 · 최신이 위` : '';
    $('#hwc').innerHTML = L.length ? L.map((c, i) => [c, i]).reverse().map(([c, i]) => `<li class="${c.r <= HW.PASS ? 'pass' : ''}${c.rev ? ' rev' : ''}">
      <span class="st">${i + 1} · ${c.stage}단계${c.rev ? ' · 공개' : ''}</span><b class="wd">${nm(c.w)}</b><span class="sc"><b>${HW.pct(c.r)}%</b> <small>${rankTxt(c.r)}</small></span>
      <span class="bar"><i style="width:${HW.score(c.r).toFixed(1)}%"></i></span></li>`).join('') : '<li class="empty">아직 힌트가 없어요</li>';
  }
  function drawEnv() {
    $('#hwe').innerHTML = `<h3>내 봉투</h3><div class="envs">${st.env.me.map(w => `<span class="env${st.used.me.includes(w) ? ' used' : ''}${w === st.h && st.setter === 'me' ? ' cur' : ''}">${nm(w)}</span>`).join('')}</div>
      <p class="msg" style="margin-top:8px">컴퓨터 봉투: 단어 5개 (비공개)${st.shown.length ? ` · 공개된 컴퓨터 히든 워드: ${st.shown.map(nm).join(', ')}` : ''}</p>`;
  }
  function drawLog() { $('#hwlog').innerHTML = st.log.length ? `<ol reversed>${st.log.slice(0, 8).map(t => `<li>${t}</li>`).join('')}</ol>` : ''; }
  function nearHtml() { return HW.topValid(st.F, HW.PASS, used()).filter(w => st.F.rank[w] <= HW.PASS).map(w => `<button type="button" data-w="${nm(w)}">${nm(w)} <small>${st.F.rank[w]}</small></button>`).join(''); }
  function drawPanel() {
    const p = $('#hwp'), pts = st.stage * st.round;
    if (st.phase === 'pick') {
      const rest = st.env.me.filter(w => !st.used.me.includes(w));
      p.innerHTML = `<h3>${st.round}라운드 히든 워드 고르기</h3><p>봉투에서 숨길 단어를 고르세요. 이번에는 내가 출제자예요.</p>
        <div class="envs pick">${rest.map(w => `<button class="btn" data-pick="${w}">${nm(w)}</button>`).join('')}</div>`;
    } else if (st.phase === 'clue') {
      p.innerHTML = `<div id="hwtm"></div><h3>${st.stage}단계 힌트 내기 <small class="msg" id="hwn">${st.sClues}/10</small></h3>
        <p>내 히든 워드: <b class="hwsec">${nm(st.h)}</b></p>
        <p class="msg">95% 이상(150위 안) 힌트가 나오면 이 단계 힌트가 끝나고 컴퓨터가 답해요. 못 맞히면 내가 +${pts}점</p>
        <form id="hwf" class="hwin" autocomplete="off"><input id="hwi" type="text" placeholder="힌트 명사" enterkeyhint="send" autocapitalize="off" spellcheck="false" aria-label="힌트 단어"><button class="btn pri">내기</button></form>
        <p class="msg" id="hwm"></p>
        <button class="btn sm" id="nearT" type="button" aria-expanded="${st.near}">${st.near ? '통과 단어 닫기' : '통과 단어 보기 (150위 안)'}</button>
        <div class="near" id="near" ${st.near ? '' : 'hidden'}>${st.near ? nearHtml() : ''}</div>`;
      $('#hwf').onsubmit = e => { e.preventDefault(); addClue($('#hwi').value); };
    } else if (st.phase === 'aiclue') {
      p.innerHTML = `<h3>${st.stage}단계 · 컴퓨터가 힌트를 내는 중</h3><p class="msg"><i class="think"></i> 95% 이상 힌트가 나오면 내 차례예요.</p>`;
    } else if (st.phase === 'aiguess') {
      p.innerHTML = `<h3>${st.stage}단계 · 컴퓨터가 답을 고르는 중</h3><p class="msg"><i class="think"></i> 맞히면 컴퓨터 +${st.round}점, 틀리면 내가 +${pts}점</p>`;
    } else if (st.phase === 'guess') {
      p.innerHTML = `<div id="hwtm"></div><h3>${st.stage}단계 · 답 맞히기</h3>
        <p class="msg">힌트를 보고 컴퓨터의 히든 워드를 맞혀요. 맞히면 +${st.round}점, 틀리면 컴퓨터 +${pts}점</p>
        <form id="hwg" class="hwin" autocomplete="off"><input id="g1" type="text" placeholder="답 (명사)" enterkeyhint="send" autocapitalize="off" spellcheck="false" aria-label="답"><button class="btn pri">답 공개</button></form>
        ${st.ch.me && !st.chUsed ? `<label class="tg"><input type="checkbox" id="chk" ${st.chOn ? 'checked' : ''}> 찬스 쓰기 (답 하나 더 · 남은 찬스 ${st.ch.me})</label>
        <div class="hwin" id="g2w" ${st.chOn ? '' : 'hidden'}><input id="g2" type="text" placeholder="추가 답" autocapitalize="off" spellcheck="false" aria-label="추가 답"></div>` : ''}
        ${st.wrong.length ? `<p class="msg">이미 틀린 답: ${st.wrong.map(nm).join(', ')}</p>` : ''}<p class="msg" id="hwm"></p>`;
      $('#hwg').onsubmit = e => { e.preventDefault(); submitGuess(false); };
      const ck = $('#chk'); if (ck) ck.onchange = () => { st.chOn = ck.checked; $('#g2w').hidden = !st.chOn; if (st.chOn) $('#g2').focus(); };
    } else if (st.phase === 'turnEnd' || st.phase === 'over') {
      const last = st.round === 2 && st.ti === 1;
      p.innerHTML = `<h3>${st.setter === 'me' ? '내' : '컴퓨터의'} 히든 워드: <span class="hwsec">${nm(st.h)}</span></h3><p>${st.endText}</p>
        <p class="msg">가장 가까운 단어: ${HW.topValid(st.F, 8).map(nm).join(', ')}</p>
        ${st.phase === 'over' ? '' : `<button class="btn pri" id="nx">${last ? '최종 결과' : '다음 차례'}</button>`}`;
    }
  }
  function draw() { drawStatus(); drawPanel(); drawClues(); drawEnv(); drawLog(); }

  function startTurn() {
    st.setter = st.order[st.ti]; st.clues = []; st.stage = 1; st.sClues = 0; st.wrong = []; st.chUsed = false; st.chOn = false; st.h = null; st.F = null; st.near = false;
    if (st.setter === 'me') { st.phase = 'pick'; draw(); return; }
    const rest = st.env.ai.filter(w => !st.used.ai.includes(w));
    st.h = HW.aiHidden(rest, lv); st.used.ai.push(st.h); st.F = HW.field(st.h);
    st.log.unshift(`${st.round}라운드 컴퓨터 출제 시작`); aiClueStage();
  }
  function pick(w) { st.h = w; st.used.me.push(w); st.F = HW.field(w); st.log.unshift(`${st.round}라운드 내 히든 워드: ${nm(w)}`); clueStage(); }
  function clueStage() {
    st.phase = 'clue'; st.sClues = 0; draw();
    stopT(); stopT = timer($('#hwtm'), 300, clueTimeout);
    const i = $('#hwi'); if (i && matchMedia('(pointer:fine)').matches) i.focus();
  }
  function addClue(text) {
    if (st.phase !== 'clue') return;
    const r = HW.clueCheck(st.h, text, used());
    if (r.w === undefined) { msg(r.why, true); return; }
    const c = { w: r.w, r: st.F.rank[r.w], stage: st.stage }; st.clues.push(c); st.sClues++;
    $('#hwi').value = ''; drawClues();
    if (c.r <= HW.PASS) { toast(`‘${nm(c.w)}’ ${HW.pct(c.r)}%! 이번 단계 힌트 끝`); st.log.unshift(`내 힌트 ${nm(c.w)} ${HW.pct(c.r)}% → 통과`); aiGuessPhase(); return; }
    if (st.sClues >= 10) { revealTop(); aiGuessPhase(); return; }
    $('#hwn').textContent = `${st.sClues}/10`;
    msg(`‘${nm(c.w)}’ ${HW.pct(c.r)}% · ${rankTxt(c.r)} — 95%가 안 돼서 힌트를 더 낼 수 있어요`);
    if (st.near) $('#near').innerHTML = nearHtml();
  }
  function revealTop() {
    const w = HW.topValid(st.F, 1, used())[0];
    st.clues.push({ w, r: st.F.rank[w], stage: st.stage, rev: true });
    toast(`95% 힌트가 없어서 가장 가까운 단어 ‘${nm(w)}’가 공개돼요`); st.log.unshift(`가장 가까운 단어 공개: ${nm(w)}`);
  }
  function clueTimeout() {
    if (st.phase !== 'clue') return;
    if (!st.clues.some(c => c.stage === st.stage && c.r <= HW.PASS)) revealTop();
    aiGuessPhase();
  }
  function aiGuessPhase() {
    stopT(); stopT = () => { }; st.phase = 'aiguess'; draw();
    later(() => {
      const use = !st.chUsed && HW.aiUseChance(lv, st.ch.ai, st.stage, st.round);
      const gs = HW.aiGuess(st.clues.map(c => ({ w: c.w, r: c.r })), lv, new Set(st.wrong), use ? 2 : 1);
      if (use && gs.length === 2) { st.ch.ai--; st.chUsed = true; }
      resolve('ai', gs);
    }, 1500);
  }
  function aiClueStage() {
    st.phase = 'aiclue'; draw();
    const ws = HW.aiClues(st.F, lv, st.stage, used()), stg = st.stage;
    ws.forEach((w, i) => later(() => { st.clues.push({ w, r: st.F.rank[w], stage: stg }); drawClues(); }, 1000 * (i + 1)));
    later(guessPhase, 1000 * ws.length + 600);
  }
  function guessPhase() {
    st.phase = 'guess'; st.chOn = false; draw();
    stopT(); stopT = timer($('#hwtm'), 120, () => submitGuess(true));
    const i = $('#g1'); if (i && matchMedia('(pointer:fine)').matches) i.focus();
  }
  function submitGuess(timeout) {
    if (st.phase !== 'guess') return;
    const v1 = $('#g1').value.trim(), v2 = st.chOn && $('#g2') ? $('#g2').value.trim() : '';
    let w1 = HW.word(v1), w2 = st.chOn ? HW.word(v2) : undefined;
    if (!timeout) {
      if (!v1) return msg('답을 입력하세요', true);
      if (w1 === undefined) return msg(`‘${v1}’는 사전에 없어요. 띄어쓰기 없는 명사로 써 주세요`, true);
      if (st.wrong.includes(w1)) return msg('이미 틀린 답이에요', true);
      if (st.chOn) {
        if (!v2) return msg('추가 답을 입력하거나 찬스 쓰기를 끄세요', true);
        if (w2 === undefined) return msg(`‘${v2}’는 사전에 없어요`, true);
        if (w2 === w1 || st.wrong.includes(w2)) return msg('추가 답은 다른 새 단어로 써 주세요', true);
      }
    }
    stopT(); stopT = () => { };
    const gs = [w1, w2].filter((x, i, a) => x !== undefined && a.indexOf(x) === i && !st.wrong.includes(x));
    if (st.chOn && gs.length === 2) { st.ch.me--; st.chUsed = true; }
    if (timeout && !gs.length) st.log.unshift('나: 시간 초과');
    resolve('me', gs);
  }
  function resolve(g, gs) {
    const ok = gs.includes(st.h);
    for (const x of gs) if (x !== st.h && !st.wrong.includes(x)) st.wrong.push(x);
    if (gs.length) st.log.unshift(`${who(g)} 답: ${gs.map(nm).join(', ')}${gs.length === 2 ? ' (찬스)' : ''} → ${ok ? '정답' : '오답'}`);
    if (ok) { st.sc[g] += st.round; return endTurn(`${subj(g)} ${st.stage}단계에서 맞혔어요. ${who(g)} +${st.round}점`); }
    const pts = st.stage * st.round; st.sc[st.setter] += pts;
    if (st.stage >= 3) return endTurn(`3단계까지 못 맞혔어요. 출제자인 ${who(st.setter)} +${pts}점 (이번 차례 합계 +${6 * st.round}점)`);
    toast(`${gs.length ? `${who(g)} 답 ‘${gs.map(nm).join(', ')}’ 오답!` : '시간 초과!'} ${who(st.setter)} +${pts}점 → ${st.stage + 1}단계`);
    st.stage++;
    if (st.setter === 'me') clueStage(); else aiClueStage();
  }
  function endTurn(text) {
    stopT(); stopT = () => { }; st.endText = text; st.phase = 'turnEnd';
    if (st.setter === 'ai') st.shown.push(st.h);
    st.log.unshift(text); draw();
  }
  function next() {
    st.ti++; if (st.ti > 1) { st.ti = 0; st.round++; }
    if (st.round > 2) { st.round = 2; st.ti = 1; return over(); }
    startTurn();
  }
  function over() {
    st.phase = 'over'; draw();
    const r = st.sc.me > st.sc.ai ? '승리' : st.sc.me < st.sc.ai ? '패배' : '무승부';
    modal(r, `<p>나 ${st.sc.me}점 : ${st.sc.ai}점 컴퓨터 · 난이도 ${LVN[lv]}</p><p class="msg">컴퓨터 봉투: ${st.env.ai.map(nm).join(', ')}</p>`,
      [{ label: '다시 하기', pri: true, fn: hwGame }, { label: '게임 선택', fn: home }]);
  }

  $('#hwp').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pick !== undefined && st.phase === 'pick') pick(+b.dataset.pick);
    else if (b.id === 'nearT') { st.near = !st.near; b.setAttribute('aria-expanded', String(st.near)); b.textContent = st.near ? '통과 단어 닫기' : '통과 단어 보기 (150위 안)'; const n = $('#near'); n.hidden = !st.near; n.innerHTML = st.near ? nearHtml() : ''; }
    else if (b.dataset.w !== undefined) { const i = $('#hwi'); i.value = b.dataset.w; i.focus(); }
    else if (b.id === 'nx') next();
  });
  addDispose(() => stopT());
  st.log.unshift(`순서: ${st.order.map(who).join(' → ')} (매 라운드 같은 순서)`);
  startTurn();
}
