/* ---------- 비밀 코드 화면 ---------- */
const SC_COL = ['#f07467', '#74a7f2', '#63c98c', '#f2cd55'];
const SC_ART = (() => {
  const cs = [['A', 12, '♠', 0], ['O', 7, '♥', 1], ['Q', 19, '◆', 2], ['V', 17, '♣', 3]];
  const g = cs.map(([l, n, s, c], i) => { const x = 20 + i * 42;
    return `<g transform="rotate(${(i - 1.5) * 4} ${x + 17} 82)"><rect x="${x}" y="52" width="34" height="46" rx="5" fill="${SC_COL[c]}"/><text x="${x + 4}" y="63" font-size="9" font-weight="800" fill="#1a1410">${l}</text><text x="${x + 17}" y="83" font-size="17" text-anchor="middle" fill="#1a1410" font-family="Black Han Sans,sans-serif">${n}</text><text x="${x + 30}" y="95" font-size="9" text-anchor="end" fill="#1a1410">${s}</text></g>`; }).join('');
  const lines = [[120, 14], [96, 24], [136, 34]].map(([w, y]) => `<rect x="${100 - w / 2}" y="${y}" width="${w}" height="5" rx="2.5" fill="#b4c2b9" opacity=".45"/>`).join('');
  return `<svg viewBox="0 0 200 150" aria-hidden="true">${lines}${g}<circle cx="100" cy="124" r="15" fill="#7a2a22"/><circle cx="100" cy="121" r="15" fill="#ff6b57"/><text x="100" y="125" font-size="9" font-weight="800" text-anchor="middle" fill="#1b0f0c">버저</text></svg>`;
})();
const SC_RULES = `<ul>
<li>카드 26장(A~Z)에는 각각 숫자(1~20), 문양(♠♥◆♣), 색(빨강·파랑·초록·노랑)이 있어요. 숫자는 겹칠 수 있어요</li>
<li>라운드마다 조건 4~7개가 나와요. 모든 조건을 만족하는 카드 4장을 찾으면 돼요. 정답은 하나뿐이에요</li>
<li>‘첫 번째~네 번째 카드’는 고른 4장을 알파벳 순서로 놓았을 때의 순서예요</li>
<li>‘숫자가 가장 작은/두 번째로 작은 카드’는 숫자 순서예요. 숫자가 같으면 알파벳이 앞선 카드를 더 작은 것으로 봐요</li>
<li>‘전체 26장에서 가장 많은 색·문양’은 카드 26장 전체 기준이에요 (아래 전체 집계 참고)</li>
<li>대결: 버저를 먼저 누른 쪽이 10초 안에 4장을 제출해요. 맞히면 그 라운드 승리, 틀리면 그 라운드에서는 더 못 맞혀요. 둘 다 틀리면 무효</li>
<li>3라운드 중 2승이면 승리. 3라운드 뒤 동점이면 5라운드까지 연장하고, 그래도 같으면 무승부. 카드 구성은 한 경기 동안 그대로예요</li>
<li>혼자 연습: 시간 제한 없이 풀어요. ‘조건 확인’, ‘카드 한 장 공개’ 힌트를 쓰면 기록에 표시돼요</li></ul>
<p class="note">가정: 방송에서 확인되지 않은 숫자 범위(1~20)·문양 4종·색 4종을 정했고, 조건은 방송 문제를 본떠 무작위로 만들어요 · 방송은 여러 명이 동시에 겨뤄 한 번도 못 맞힌 사람이 탈락했지만, 여기서는 1:1 라운드 승수로 겨뤄요 · 컴퓨터는 정해진 시간 뒤 버저를 누르고, 단계가 낮을수록 늦고 자주 틀려요 · 제한시간을 끄면 버저 뒤 10초 제한이 없어요</p>`;
const scFmt = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function scBest() { try { return JSON.parse(localStorage.getItem('dp3-sc-best') || '{}') || {}; } catch (e) { return {}; } }
function scSaveBest(b) { try { localStorage.setItem('dp3-sc-best', JSON.stringify(b)); } catch (e) { } }

function startSC() {
  clearView(); location.hash = 'secret-code';
  const best = scBest();
  app.innerHTML = gameBar('비밀 코드', SC_RULES) + `<div class="panel scpick">
    <h3>어떻게 할까요?</h3><p>카드 26장 중에서 조건을 모두 만족하는 4장을 찾아요. 정답은 하나예요.</p>
    <div class="scmodes"><button class="btn pri" id="m-b"><b>컴퓨터와 대결</b><small>버저를 먼저 눌러 맞히기 · 3라운드 2승</small></button>
    <button class="btn" id="m-s"><b>혼자 연습</b><small>시간 제한 없음 · 기록 남기기</small></button></div>
    <p class="msg">혼자 연습 최고 기록 (힌트 없이) · ${LVN.map((n, i) => `${n} ${best[i] ? scFmt(best[i]) : '—'}`).join(' · ')}</p></div>`;
  bindBar();
  $('#m-b').onclick = () => scGame('battle');
  $('#m-s').onclick = () => scGame('solo');
}

function scGame(mode) {
  clearView(); location.hash = 'secret-code';
  const lv = settings.level, battle = mode === 'battle', L = SC.L;
  let D = SC.newDeck(), ST = SC.stats(D);
  const st = { round: 0, sc: { me: 0, ai: 0 }, P: null, sel: [], x: new Set(), filt: null, tool: 'sel', phase: 'think', t0: Date.now(), ai: null, aiLeft: 0,
    meLock: false, aiLock: false, log: [], hints: 0, wrong: 0, rev: new Set(), chk: null, done: false, el: 0 };
  if (/[?&]debug/.test(location.search)) window.__sc = { st, get D() { return D; } };
  let stopT = () => { };
  app.innerHTML = gameBar('비밀 코드', SC_RULES) + `<div class="status" id="scst"></div>
  <div class="scl">
    <div class="a-cond panel" id="scc"></div>
    <div class="a-cards"><div class="sctools" id="sct"></div><div class="scg" id="scg" role="group" aria-label="카드 26장"></div><div class="scf" id="scf"></div></div>
    <div class="a-ctrl"><div class="panel scbar"><div id="sctm"></div><div id="scb"></div></div></div>
    <div class="a-log log" id="sclog"></div>
  </div>`;
  bindBar();

  const mini = cs => `<div class="scmini">${cs.map(c => `<span class="scd" style="--cc:${SC_COL[c.c]}"><b class="l">${L(c.i)}</b><span class="n">${c.n}</span><span class="s">${SC.SUITS[c.s]}</span><span class="k">${SC.COLN[c.c][0]}</span></span>`).join('')}</div>`;
  const match = (c, f) => f[0] === 'c' ? c.c === +f[1] : f[0] === 's' ? c.s === +f[1] : f === 'ev' ? c.n % 2 === 0 : SC.VOW.has(c.i);
  const matchDone = () => st.sc.me >= 2 || st.sc.ai >= 2 || (st.round >= 3 && st.sc.me !== st.sc.ai) || st.round >= 5;
  const nextLabel = () => battle ? (matchDone() ? '최종 결과' : `${st.round + 1}라운드 시작`) : '다음 문제';
  function say(t, err) { const m = $('#scmsg'); if (m) { m.textContent = t; m.classList.toggle('err', !!err); } }

  function drawStatus() {
    const clk = `<span class="pill" id="scclk">⏱ ${scFmt(st.phase === 'end' ? st.el : Date.now() - st.t0)}</span>`;
    if (battle) {
      const ai = st.phase === 'end' ? '' : st.aiLock ? '컴퓨터 오답 · 잠김' : st.phase === 'ai' ? '<i class="think"></i> 컴퓨터 버저!' : '<i class="think"></i> 컴퓨터 푸는 중';
      $('#scst').innerHTML = `<span class="row"><span class="pill"><b>${st.round}라운드</b></span><span class="pill">나 <b>${st.sc.me}승</b></span><span class="pill">컴퓨터 <b>${st.sc.ai}승</b></span></span>
        <span class="row">${clk}${ai ? `<span class="pill" style="color:#b4c2b9">${ai}</span>` : ''}${st.meLock && st.phase !== 'end' ? '<span class="pill" style="color:#ff8c7c">나 잠김</span>' : ''}</span>`;
    } else {
      $('#scst').innerHTML = `<span class="row"><span class="pill"><b>혼자 연습</b> · ${st.round}번째 문제</span><span class="pill">오답 <b>${st.wrong}</b></span><span class="pill">힌트 <b>${st.hints}</b></span></span><span class="row">${clk}</span>`;
    }
  }
  function drawCond() {
    const chk = st.chk;
    $('#scc').innerHTML = `<h3>조건</h3><ol class="sccond">${st.P.conds.map((c, i) => `<li>${c.t}${chk ? (chk[i] ? ' <b class="mk ok">✓</b>' : ' <b class="mk no">✗</b>') : ''}</li>`).join('')}</ol>
      <p class="msg">‘첫 번째~네 번째 카드’ = 고른 4장을 알파벳 순서로 놓았을 때</p>
      ${!battle && st.phase !== 'end' ? `<div class="row" style="margin-top:8px"><button class="btn sm" id="h-chk">조건 확인 (힌트)</button><button class="btn sm" id="h-rev">카드 한 장 공개 (힌트)</button><button class="btn sm" id="h-gu">포기하고 정답 보기</button></div>` : ''}`;
  }
  function drawTools() {
    $('#sct').innerHTML = `<div class="seg sm" role="radiogroup" aria-label="카드를 누르면">
      <button role="radio" data-t="sel" aria-checked="${st.tool === 'sel'}"><b>고르기</b></button>
      <button role="radio" data-t="x" aria-checked="${st.tool === 'x'}"><b>지우기 표시</b></button></div>
      ${st.x.size ? '<button class="btn sm" id="xclr">지운 표시 모두 풀기</button>' : ''}`;
  }
  function drawCards() {
    const end = st.phase === 'end', T = st.P.T;
    $('#scg').innerHTML = D.map(c => {
      const i = c.i, sel = st.sel.includes(i), x = st.x.has(i);
      const cls = ['scd', sel && 'sel', x && 'x', st.filt && !match(c, st.filt) && 'dim', st.rev.has(i) && 'rev', end && T.includes(i) && 'ans'].filter(Boolean).join(' ');
      return `<button class="${cls}" data-i="${i}" style="--cc:${SC_COL[c.c]}" aria-pressed="${sel}" aria-label="${L(i)} 카드, 숫자 ${c.n}, ${SC.SUITN[c.s]}, ${SC.COLN[c.c]}${x ? ', 지움' : ''}${st.rev.has(i) ? ', 공개된 정답 카드' : ''}"><b class="l">${L(i)}</b><span class="n">${c.n}</span><span class="s">${SC.SUITS[c.s]}</span><span class="k">${SC.COLN[c.c][0]}</span></button>`;
    }).join('');
  }
  function drawFilt() {
    const ord = k => [0, 1, 2, 3].sort((a, b) => k[b] - k[a]);
    const chip = (f, label) => `<button class="scchip" data-f="${f}" aria-pressed="${st.filt === f}">${label}</button>`;
    const ev = D.filter(c => c.n % 2 === 0).length;
    $('#scf').innerHTML = `<p class="msg">전체 집계 · 많은 순 (누르면 해당 카드만 강조)</p>
      <div class="row">${ord(ST.cc).map(c => chip('c' + c, `<i style="background:${SC_COL[c]}"></i>${SC.COLN[c]} ${ST.cc[c]}`)).join('')}</div>
      <div class="row" style="margin-top:6px">${ord(ST.sc).map(s => chip('s' + s, `${SC.SUITS[s]} ${ST.sc[s]}`)).join('')}${chip('ev', `짝수 ${ev}`)}${chip('vw', '모음 5')}</div>`;
  }
  function drawBar() {
    const A = st.sel.slice().sort((a, b) => a - b), cs = A.map(i => D[i]);
    const slots = [0, 1, 2, 3].map(k => A[k] !== undefined ? `<span class="s4 f" style="--cc:${SC_COL[D[A[k]].c]}">${L(A[k])}<small>${D[A[k]].n}</small></span>` : '<span class="s4"></span>').join('');
    const info = cs.length ? `합 <b>${SC.sum(cs)}</b> · 색 <b>${SC.kinds(cs, 'c')}</b>종 · 문양 <b>${SC.kinds(cs, 's')}</b>종` : '카드를 눌러 4장을 고르세요';
    let acts = '', msg = '';
    if (st.phase === 'end') acts = `<button class="btn pri" id="nxt">${nextLabel()}</button>`;
    else if (battle) {
      if (st.phase === 'think' && !st.meLock) acts = '<button class="btn pri" id="buzz">버저 누르기</button>';
      else if (st.phase === 'think') { msg = '이번 라운드는 잠겼어요. 컴퓨터 결과를 기다려요.'; acts = '<button class="btn" id="skip">컴퓨터 결과 바로 보기</button>'; }
      else if (st.phase === 'buzz') { msg = settings.timer ? '10초 안에 4장을 고르고 제출하세요' : '4장을 고르고 제출하세요'; acts = `<button class="btn pri" id="sub" ${A.length === 4 ? '' : 'disabled'}>제출</button>`; }
      else msg = '컴퓨터가 버저를 눌렀어요…';
    } else acts = `<button class="btn pri" id="sub" ${A.length === 4 ? '' : 'disabled'}>제출</button>`;
    if (st.sel.length && st.phase !== 'end' && st.phase !== 'ai') acts += '<button class="btn" id="clr">비우기</button>';
    $('#scb').innerHTML = `<div class="scsel"><div class="slots" aria-label="고른 카드">${slots}</div><div class="row">${acts}</div></div>
      <div class="msg">${info}</div><p class="msg" id="scmsg">${msg}</p>`;
  }
  function drawLog() { $('#sclog').innerHTML = st.log.length ? `<ol reversed>${st.log.slice(0, 8).map(t => `<li>${t}</li>`).join('')}</ol>` : ''; }
  function draw() { drawStatus(); drawCond(); drawTools(); drawCards(); drawFilt(); drawBar(); drawLog(); }

  function newRound() {
    if (!battle && st.round > 0) { D = SC.newDeck(); ST = SC.stats(D); }
    st.round++; st.P = SC.makePuzzle(D, lv); st.sel = []; st.x.clear(); st.rev.clear(); st.chk = null; st.filt = null;
    st.meLock = st.aiLock = false; st.phase = 'think'; st.t0 = Date.now(); st.hints = 0; st.wrong = 0;
    if (battle) { st.ai = SC.aiPlan(lv); st.aiLeft = st.ai.ms; st.log.unshift(`${st.round}라운드 시작`); }
    draw();
  }
  function tap(i) {
    if (st.phase === 'end' || st.done || i < 0 || i > 25) return;
    if (st.tool === 'x' && st.phase !== 'buzz') {
      if (st.x.has(i)) st.x.delete(i); else { st.x.add(i); st.sel = st.sel.filter(v => v !== i); }
    } else {
      const k = st.sel.indexOf(i);
      if (k >= 0) st.sel.splice(k, 1);
      else if (st.sel.length >= 4) { say('4장까지만 고를 수 있어요. 먼저 하나를 빼세요', true); return; }
      else { st.sel.push(i); st.x.delete(i); }
    }
    st.chk = null; draw();
  }
  function buzz() {
    if (!battle || st.phase !== 'think' || st.meLock) return;
    st.phase = 'buzz'; st.tool = 'sel'; draw();
    stopT = timer($('#sctm'), 10, () => submit(true));
  }
  function submit(timeout) {
    if (st.phase === 'end' || st.phase === 'ai' || st.done) return;
    if (battle && st.phase !== 'buzz') return;
    const A = st.sel.slice().sort((a, b) => a - b);
    if (!timeout && A.length !== 4) return;
    stopT(); stopT = () => { }; $('#sctm').innerHTML = '';
    const ok = A.length === 4 && A.join() === st.P.T.join(), name = A.length === 4 ? A.map(L).join('') : '시간 초과';
    if (battle) {
      st.log.unshift(`나: ${name} ${ok ? '정답' : '오답'}`);
      if (ok) return endRound('me');
      st.meLock = true; st.phase = 'think';
      if (st.aiLock) return endRound(null);
      toast(A.length === 4 ? '오답! 이번 라운드는 더 못 맞혀요' : '시간 초과! 이번 라운드는 더 못 맞혀요'); draw();
    } else {
      if (ok) return endRound('me');
      st.wrong++; st.log.unshift(`${name} 오답`); draw(); say('틀렸어요. 다시 찾아보세요', true);
    }
  }
  function aiBuzz() {
    st.phase = 'ai'; draw();
    later(() => {
      if (st.phase !== 'ai') return;
      const ok = st.ai.ok, A = ok ? st.P.T : SC.wrongAnswer(D, st.P);
      st.log.unshift(`컴퓨터: ${A.map(L).join('')} ${ok ? '정답' : '오답'}`);
      if (ok) return endRound('ai');
      st.aiLock = true;
      if (st.meLock) return endRound(null);
      st.phase = 'think'; draw(); toast(`컴퓨터 오답 (${A.map(L).join('')})! 이번 라운드는 나만 맞힐 수 있어요`);
    }, 1600);
  }
  function endRound(w) {
    stopT(); stopT = () => { }; $('#sctm').innerHTML = '';
    st.el = Date.now() - st.t0; st.phase = 'end'; st.chk = null; st.filt = null;
    if (battle) { if (w === 'me') st.sc.me++; else if (w === 'ai') st.sc.ai++; }
    draw();
    const cs = st.P.T.map(i => D[i]);
    const body = `${mini(cs)}<ol class="sccond ex">${st.P.conds.map(c => `<li>${c.t}<br><small>✓ ${c.ex(cs)}</small></li>`).join('')}</ol>`;
    if (battle) {
      const title = w === 'me' ? `${st.round}라운드 승리` : w === 'ai' ? `${st.round}라운드 패배` : `${st.round}라운드 무효`;
      const sub = `<p>${w === 'me' ? '먼저 맞혔어요!' : w === 'ai' ? '컴퓨터가 먼저 맞혔어요.' : '둘 다 틀려서 아무도 점수를 못 얻었어요.'} 나 ${st.sc.me} : ${st.sc.ai} 컴퓨터 · ${scFmt(st.el)}</p>`;
      modal(title, sub + body, [{ label: nextLabel(), pri: true, fn: next }, { label: '판 보기' }]);
    } else {
      let rec = '';
      if (w === 'me') {
        const best = scBest();
        if (st.hints === 0 && (!best[lv] || st.el < best[lv])) { best[lv] = st.el; scSaveBest(best); rec = `<p><b>난이도 ${LVN[lv]} 최고 기록 (힌트 없이)!</b></p>`; }
        else if (best[lv]) rec = `<p class="msg">난이도 ${LVN[lv]} 최고 기록 (힌트 없이): ${scFmt(best[lv])}</p>`;
        st.log.unshift(`${st.round}번째 문제: ${scFmt(st.el)} · 오답 ${st.wrong} · 힌트 ${st.hints}`);
      } else st.log.unshift(`${st.round}번째 문제: 포기`);
      drawLog();
      const sub = w === 'me' ? `<p>걸린 시간 <b>${scFmt(st.el)}</b> · 오답 ${st.wrong}번 · 힌트 ${st.hints}번</p>${rec}` : '<p>정답과 조건별 풀이예요.</p>';
      modal(w === 'me' ? '정답!' : '정답 공개', sub + body, [{ label: '다음 문제', pri: true, fn: next }, { label: '판 보기' }, { label: '게임 선택', fn: home }]);
    }
  }
  function next() {
    if (battle && matchDone()) return final();
    newRound();
  }
  function final() {
    st.done = true;
    const r = st.sc.me > st.sc.ai ? '승리' : st.sc.me < st.sc.ai ? '패배' : '무승부';
    modal(r, `<p>나 ${st.sc.me} : ${st.sc.ai} 컴퓨터 · ${st.round}라운드 · 난이도 ${LVN[lv]}</p>`,
      [{ label: '다시 하기', pri: true, fn: () => scGame('battle') }, { label: '혼자 연습', fn: () => scGame('solo') }, { label: '게임 선택', fn: home }]);
  }

  $('#scg').onclick = e => { const b = e.target.closest('.scd'); if (b) tap(+b.dataset.i); };
  $('#sct').onclick = e => {
    const t = e.target.closest('[data-t]'); if (t) { st.tool = t.dataset.t; draw(); return; }
    if (e.target.closest('#xclr')) { st.x.clear(); draw(); }
  };
  $('#scf').onclick = e => { const f = e.target.closest('[data-f]'); if (f) { st.filt = st.filt === f.dataset.f ? null : f.dataset.f; draw(); } };
  $('#scb').onclick = e => {
    const id = e.target.closest('button')?.id;
    if (id === 'buzz') buzz(); else if (id === 'sub') submit(false); else if (id === 'nxt') next();
    else if (id === 'clr') { st.sel = []; st.chk = null; draw(); }
    else if (id === 'skip') st.aiLeft = 0;
  };
  $('#scc').onclick = e => {
    const id = e.target.closest('button')?.id; if (!id || battle || st.phase === 'end') return;
    if (id === 'h-chk') {
      if (st.sel.length !== 4) { toast('4장을 고른 뒤 눌러요'); return; }
      st.hints++; st.chk = SC.check(D, st.P, st.sel); draw();
    } else if (id === 'h-rev') {
      const left = st.P.T.filter(i => !st.rev.has(i));
      if (st.rev.size >= 3) { toast('더는 공개할 수 없어요'); return; }
      st.hints++; st.rev.add(left[Math.floor(Math.random() * left.length)]); draw();
    } else if (id === 'h-gu') endRound(null);
  };
  window.onkeydown = e => {
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('.ov')) return;
    if (e.key === 'Enter') {
      if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
      if (battle && st.phase === 'think') buzz(); else submit(false);
      return;
    }
    if (/^[a-zA-Z]$/.test(e.key)) tap(e.key.toUpperCase().charCodeAt(0) - 65);
  };
  let last = Date.now();
  const iv = setInterval(() => {
    const now = Date.now(), dt = now - last; last = now;
    if (st.phase === 'end' || st.done) return;
    const clk = $('#scclk'); if (clk) clk.textContent = '⏱ ' + scFmt(now - st.t0);
    if (battle && st.phase === 'think' && !st.aiLock) { st.aiLeft -= dt; if (st.aiLeft <= 0) aiBuzz(); }
  }, 250);
  addDispose(() => { clearInterval(iv); window.onkeydown = null; });
  newRound();
}
