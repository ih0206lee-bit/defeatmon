// 화면 흐름(설정 / 게임 HUD / 퀴즈 팝업 / 업그레이드 / 종료). 규칙은 game.js, 그림은 render.js.
const $ = id => document.getElementById(id);
const LEVELS = { kid6: '6살', kid10: '10살', adult: '부모' };
const S = { cfg: null, theme: null,
  slots: [{ on: true, level: 'kid6', job: 'warrior' }, { on: true, level: 'kid10', job: 'archer' },
          { on: true, level: 'adult', job: 'mage' }, { on: false, level: 'kid10', job: 'trapper' }],
  quiz: {} };
const HELP = { attack: '파란 칸으로 이동 → 빨간 칸의 괴물을 터치해 공격!', aoe: '빨간 칸(길)을 터치하면 주문이 터져요!',
               trap: '노란 길 칸을 터치해 함정을 설치!', heal: '초록 칸의 친구를 터치해 치료!' };

function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('hidden', s.id !== id)); }

async function boot() {
  S.cfg = await (await fetch('data/game.json')).json();
  const list = await Theme.init();
  $('theme-select').innerHTML = list.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
  const saved = localStorage.getItem('theme');
  $('theme-select').value = list.some(t => t.id === saved) ? saved : list[0].id;
  $('theme-select').onchange = async e => { readSlots(); localStorage.setItem('theme', e.target.value); S.theme = await Theme.load(e.target.value); buildSetup(); };
  S.theme = await Theme.load($('theme-select').value);
  buildSetup();
  $('start').onclick = start;
  $('again').onclick = () => show('setup');
  $('btn-menu').onclick = () => { if (confirm('처음 화면으로 돌아갈까요?')) { Game.phase = 'over'; show('setup'); } };
  $('btn-wait').onclick = () => Game.wait();
  $('btn-end').onclick = () => Game.endTurn();
  $('board').addEventListener('pointerdown', e => { const c = R.pick(e.clientX, e.clientY); if (c) Game.tap(c[0], c[1]); });
  $('up-next').onclick = () => { show('game'); R.resize(); Game.startStage(Game.stage + 1); };
}

// ---------- 설정 ----------
function readSlots() {
  document.querySelectorAll('.slot').forEach((el, i) => {
    S.slots[i] = { on: el.querySelector('.on').checked, level: el.querySelector('.lv').value, job: el.querySelector('.job').value };
  });
}
function buildSetup() {
  const jobs = Object.entries(S.theme.jobs);
  $('party').innerHTML = S.slots.map((s, i) => `
    <div class="slot">
      <label class="chk"><input type="checkbox" class="on" ${s.on ? 'checked' : ''}> 영웅 ${i + 1}</label>
      <select class="lv">${Object.entries(LEVELS).map(([k, v]) => `<option value="${k}" ${k === s.level ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <select class="job">${jobs.map(([k, j]) => `<option value="${k}" ${k === s.job ? 'selected' : ''}>${j.sprite.startsWith('img:') ? '' : j.sprite} ${j.name}</option>`).join('')}</select>
    </div>`).join('');
}

async function start() {
  readSlots();
  const party = S.slots.filter(s => s.on).map(s => ({ job: s.job, level: s.level, name: `${LEVELS[s.level]} ${S.theme.jobs[s.job].name}` }));
  if (!party.length) return alert('용사를 한 명 이상 골라 주세요');
  for (const l of ['kid6', 'kid10']) {                    // 퀴즈 더미 준비
    const deck = await Quiz.load(l);
    S.quiz[l] = { deck, cats: Object.keys(deck.categories), pile: [] };
  }
  show('game');
  Game.cfg = S.cfg; Game.theme = S.theme; Game.hooks = { msg: t => $('msg').textContent = t, hud, select: showSel, quiz: askQuiz, stageClear, over };
  R.init($('board'), S.theme, S.cfg, Game); R.resize();
  Game.newGame(party);
}

// ---------- HUD ----------
function hud() {
  const g = Game;
  $('hud-stage').textContent = `🚩 ${g.stage + 1}/${g.cfg.stages.length}`;
  $('hud-castle').textContent = '🏰 ' + '❤️'.repeat(Math.max(0, g.castle)) + '🖤'.repeat(Math.max(0, g.cfg.castleHp - g.castle));
  $('hud-turn').textContent = `⏱️ ${g.turn}턴`;
  $('btn-end').disabled = g.phase !== 'player';
  showSel(g.selected);
}
function showSel(h) {
  const el = $('sel-info');
  if (!h) { el.innerHTML = Game.phase === 'player' ? '용사를 터치하세요 👆' : '…'; return; }
  const j = S.theme.jobs[h.job];
  el.innerHTML = `<b>${Theme.html(j.sprite)} ${h.name}</b> ❤️${h.hp}/${h.maxhp} · ${j.weapon}${h.weaponLv ? '+' + h.weaponLv : ''} 공격 ${h.power + h.weaponLv} · ${j.armor}${h.armorLv ? '+' + h.armorLv : ''}<br><small>${HELP[h.kind]}</small>`;
}

// ---------- 방어 퀴즈 ----------
function askQuiz(hero, mon) {
  const modal = $('modal'), card = $('modal-card');
  const head = `<div class="who">${Theme.html(hero.sprite)} <b>${hero.name}</b> 방어!  ⚔️ ${Theme.html(mon.sprite)} ${mon.name}</div>`;
  return new Promise(resolve => {
    card.className = 'card' + (hero.level === 'kid6' ? ' k6' : '');
    modal.classList.remove('hidden');
    const done = ok => setTimeout(() => { modal.classList.add('hidden'); resolve(ok); }, 1100);
    if (hero.level === 'adult') {                              // 부모: 주사위
      card.innerHTML = `${head}<div class="q">주사위 4 이상이면 방어 성공!</div><div class="art" id="die">🎲</div><button id="roll" class="big">🎲 굴리기</button>`;
      $('roll').onclick = () => {
        $('roll').disabled = true; let n = 0;
        const iv = setInterval(() => { $('die').textContent = '🎲 ' + (1 + Math.floor(Math.random() * 6)); if (++n > 9) { clearInterval(iv);
          const v = 1 + Math.floor(Math.random() * 6); $('die').textContent = '🎲 ' + v; $('roll').textContent = v >= 4 ? '성공!' : '아쉬워요'; done(v >= 4); } }, 70);
      };
      return;
    }
    const round = Quiz.next(S.quiz[hero.level]);
    const c = round.card;
    card.innerHTML = `${head}<div class="art">${c.art || ''}</div><div class="q">${c.q}</div>
      <div class="choices">${round.choices.map(ch => `<button class="choice" data-v="${ch.replace(/"/g, '&quot;')}">${ch}</button>`).join('')}</div>
      ${hero.level === 'kid6' ? '<div class="tools"><button id="hint" class="small">💡 힌트</button></div>' : ''}`;
    let locked = false;
    const hint = $('hint');
    if (hint) hint.onclick = () => { const w = Quiz.hint(round); if (w == null) return;
      [...card.querySelectorAll('.choice')].find(b => b.dataset.v === w).classList.add('gone'); hint.disabled = true; };
    card.querySelector('.choices').onclick = e => {
      const b = e.target.closest('.choice'); if (!b || locked) return; locked = true;
      const ok = Quiz.check(round, b.dataset.v); b.classList.add(ok ? 'right' : 'wrong');
      if (!ok) [...card.querySelectorAll('.choice')].find(x => x.dataset.v === c.a).classList.add('right');
      done(ok);
    };
  });
}

// ---------- 업그레이드 / 종료 ----------
function stageClear() {
  show('upgrade');
  $('up-title').textContent = `🏆 스테이지 ${Game.stage + 1} 클리어! 장비를 강화해요`;
  let left = Game.heroes.length; $('up-next').disabled = true;
  $('up-list').innerHTML = '';
  Game.heroes.forEach(h => {
    const j = S.theme.jobs[h.job], div = document.createElement('div'); div.className = 'up';
    div.innerHTML = `<div class="up-h">${Theme.html(j.sprite)} <b>${h.name}</b> <small>${j.weapon}+${h.weaponLv} · ${j.armor}+${h.armorLv} · ❤️${h.maxhp}</small></div>
      <div class="up-b"><button data-t="weapon">${j.weapon} 강화<br><small>공격 +1</small></button>
      <button data-t="armor">${j.armor} 강화<br><small>피해 -1</small></button>
      <button data-t="hp">체력 업<br><small>❤️ +2</small></button></div>`;
    div.querySelector('.up-b').onclick = e => {
      const b = e.target.closest('button'); if (!b || div.dataset.done) return;
      div.dataset.done = 1; Game.upgrade(h, b.dataset.t); b.classList.add('on');
      div.querySelectorAll('button').forEach(x => x.disabled = true);
      if (--left === 0) $('up-next').disabled = false;
    };
    $('up-list').appendChild(div);
  });
}
function over(win) {
  show('end');
  $('end-title').textContent = win ? S.theme.messages.win : S.theme.messages.lose;
  $('end-text').textContent = `물리친 괴물: ${Game.kills}마리`;
}
boot();
