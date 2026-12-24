// 화면 흐름(설정 / 손패 / 퀴즈 팝업 / 보상 / 종료). 규칙은 game.js, 그림은 render.js.
const $ = id => document.getElementById(id);
const LEVELS = { age6: '6살', age7: '7살', age8: '8살', age9: '9살', age10: '10살', age11: '11살', age12: '12살+', adult: '부모(주사위)' };
const ageLv = l => +l.slice(3) - 5;   // 6살→난이도1 … 12살→7
const S = { cfg: null, cards: null, theme: null, quiz: {},
  slots: [{ on: true, level: 'age6', job: 'warrior' }, { on: true, level: 'age10', job: 'archer' },
          { on: true, level: 'adult', job: 'mage' }, { on: false, level: 'age10', job: 'healer' }] };
const WHO = { enemy: '괴물', all: '모든 괴물', self: '나', ally: '친구', allies: '모두' };

function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('hidden', s.id !== id)); }
function icons() {
  const f = S.theme.fx; return Object.assign({ dmg: f.hit, shield: f.block, heal: f.heal, freeze: '❄️', burn: '🔥', taunt: '📢', draw: '🃏', energy: '⚡' }, S.theme.cardIcons || {});
}
function describe(c) {
  return c.fx.map(f => ({
    dmg: `피해 ${f.v}${f.to === 'all' ? '(전체)' : ''}`, shield: `방어막 ${f.v}${f.to === 'allies' ? '(모두)' : f.to === 'ally' ? '(친구)' : ''}`,
    heal: `회복 ${f.v}${f.to === 'allies' ? '(모두)' : f.to === 'self' ? '(나)' : ''}`, freeze: `${f.v}턴 얼림${f.to === 'all' ? '(전체)' : ''}`,
    burn: `화상 ${f.v}${f.to === 'all' ? '(전체)' : ''}`, taunt: '도발', draw: `카드 ${f.v}장`,
    energy: `포인트 +${f.v}${f.to === 'allies' ? '(모두)' : '(친구)'}`
  })[f.t]).join(' · ');
}
function cardHtml(c, extra) {
  const ic = icons();
  return `<div class="cost">${extra && extra.cost != null ? extra.cost : c.cost}</div><div class="cname">${c.name}</div>
    <div class="cart">${extra && extra.art || ic[c.fx[0].t]}</div><div class="cdesc">${describe(c)}</div>`;
}

async function boot() {
  S.cfg = await (await fetch('data/game.json')).json();
  S.cards = await (await fetch('data/cards.json')).json();
  const list = await Theme.init();
  $('theme-select').innerHTML = list.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
  let saved = null; try { saved = localStorage.getItem('theme'); } catch (e) {}
  $('theme-select').value = list.some(t => t.id === saved) ? saved : list[0].id;
  $('theme-select').onchange = async e => { readSlots(); try { localStorage.setItem('theme', e.target.value); } catch (err) {} S.theme = await Theme.load(e.target.value); buildSetup(); };
  S.theme = await Theme.load($('theme-select').value);
  buildSetup();
  $('start').onclick = start;
  $('again').onclick = () => show('setup');
  let menuArmed = 0;   // 페이지 안에서는 confirm 창을 못 쓰므로 두 번 눌러 확인
  $('btn-menu').onclick = () => {
    if (!menuArmed) { menuArmed = 1; $('btn-menu').textContent = '처음으로?'; setTimeout(() => { menuArmed = 0; $('btn-menu').textContent = '☰'; }, 2500); return; }
    menuArmed = 0; $('btn-menu').textContent = '☰'; Game.abort(); show('setup');   // 괴물 턴이 돌던 중이면 멈춘다
  };
  $('btn-swap').onclick = () => { if (Game.phase !== 'player') return; Game.swapMode = !Game.swapMode; SFX.play('tap'); Game.msg(Game.swapMode ? `🔄 바꿀 카드를 터치! (포인트 ${Game.cards.swapCost}, 새 카드는 랜덤)` : '교체 취소'); hud(); };
  $('btn-end').onclick = () => { SFX.play('tap'); Game.endTurn(); };
  $('btn-sound').onclick = () => { SFX.on = !SFX.on; $('btn-sound').textContent = SFX.on ? '🔊' : '🔇'; if (SFX.on) SFX.play('tap'); };
  document.addEventListener('pointerdown', () => SFX.init(), { once: false });
  $('board').addEventListener('pointerdown', e => { const [x, y] = R.pick(e.clientX, e.clientY); Game.tapAt(x, y); });
  $('up-next').onclick = () => { show('game'); R.resize(); Game.startStage(Game.stage + 1); };
}

// ---------- 설정 ----------
function readSlots() {
  document.querySelectorAll('.slot').forEach((el, i) => {
    S.slots[i] = { on: el.querySelector('.on').checked, level: el.querySelector('.lv').value, job: el.querySelector('.job').value };
  });
}
function buildSetup() {
  const jobs = Object.keys(S.cards.jobs);
  $('party').innerHTML = S.slots.map((s, i) => `
    <div class="slot">
      <label class="chk"><input type="checkbox" class="on" ${s.on ? 'checked' : ''}> 영웅 ${i + 1}</label>
      <select class="lv">${Object.entries(LEVELS).map(([k, v]) => `<option value="${k}" ${k === s.level ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <select class="job">${jobs.map(k => { const j = S.theme.jobs[k]; return `<option value="${k}" ${k === s.job ? 'selected' : ''}>${j.sprite.startsWith('img:') ? '' : j.sprite} ${j.name}</option>`; }).join('')}</select>
    </div>`).join('');
}
function warn(t) { const n = document.querySelector('.note'); n.textContent = '⚠️ ' + t; n.style.color = '#ff9f9f'; }
async function start() {
  readSlots();
  const on = S.slots.filter(s => s.on);
  if (on.length < 1) return warn('용사를 한 명 이상 골라 주세요');
  if (new Set(on.map(s => s.job)).size < on.length) return warn('서로 다른 직업을 골라 주세요');
  const party = on.map(s => ({ job: s.job, level: s.level, name: `${LEVELS[s.level]} ${S.theme.jobs[s.job].name}` }));
  S.quiz = { cards: [], used: new Set() };
  for (const l of ['kid6', 'kid10']) { const deck = await Quiz.load(l); S.quiz.cards.push(...deck.cards); }
  try { S.quiz.cards.push(...Quiz.expandWords(await (await fetch('data/words_e.json')).json())); } catch (e) { console.warn('단어장을 못 읽었어요', e); }
  show('game');
  Game.cfg = S.cfg; Game.cards = S.cards; Game.theme = S.theme;
  Game.hooks = { msg: t => $('msg').textContent = t, hud, quiz: askQuiz, stageClear, over };
  R.init($('board'), S.theme, Game); R.resize();
  Game.newGame(party);
}

// ---------- HUD / 손패 ----------
function hud() {
  const g = Game;
  $('hud-stage').textContent = `🚩 ${g.stage + 1}/${g.cfg.stages.length} ${S.theme.stages[g.stage] || ''}`;
  $('hud-turn').textContent = `⏱️ ${g.turn}턴 · 포인트 +${g.income()}`;
  $('btn-end').disabled = g.phase !== 'player';
  if (g.phase !== 'player') g.swapMode = false;
  const sb = $('btn-swap'); sb.textContent = g.swapMode ? '🔄 교체 중… (다시 누르면 취소)' : `🔄 카드 바꾸기 (⚡${g.cards.swapCost})`; sb.classList.toggle('on', !!g.swapMode);
  sb.disabled = g.phase !== 'player' || !g.selected || g.selected.energy < g.cards.swapCost || !g.selected.hand.length;
  $('tabs').innerHTML = g.heroes.map(h => `<button class="tab ${h === g.selected ? 'on' : ''} ${h.hp <= 0 ? 'down' : ''}" data-id="${h.id}">
    <span class="sp">${Theme.html(h.hp > 0 ? h.sprite : '💤')}</span>❤️${h.hp} ⚡${h.energy}/${S.cards.energyBank} 🂠${h.draw.length + h.hand.length}${h.shield ? ' 🛡️' + h.shield : ''}</button>`).join('');
  $('tabs').onclick = e => { const b = e.target.closest('.tab'); if (b) SFX.play('tap'); if (b) g.select(g.heroes.find(h => h.id == b.dataset.id)); };
  renderHand();
}
function renderHand() {
  const g = Game, h = g.selected, el = $('hand');
  if (!h || (g.phase !== 'player' && g.phase !== 'target')) { el.innerHTML = g.phase === 'enemy' ? '<div class="msg">…</div>' : ''; return; }
  const combos = g.availableCombos(h);
  el.classList.toggle('swapping', !!g.swapMode);
  el.innerHTML = combos.map(({ combo, partner }, k) => `<button class="hcard combo" data-k="${k}">${cardHtml(combo, { cost: g.cards.comboCost + '+' + g.cards.comboCost, art: '🔗' + Theme.html(partner.sprite) })}</button>`).join('')
    + h.hand.map((id, i) => { const c = g.card(id);
      return `<button class="hcard ${h.energy < c.cost ? 'dis' : ''} ${g.pending && g.pending.i === i ? 'sel' : ''}" data-i="${i}">${cardHtml(c)}</button>`; }).join('');
  if (!el.innerHTML) el.innerHTML = '<div class="msg">이번 턴 카드가 없어요. 턴 끝을 눌러요</div>';
  el.onclick = e => { const b = e.target.closest('.hcard'); if (!b) return;
    if (g.swapMode) { if (b.dataset.i != null) { g.swapMode = false; g.swapCard(+b.dataset.i); hud(); } return; }
    if (b.dataset.k != null) g.clickCombo(+b.dataset.k); else g.clickCard(+b.dataset.i); };
}

// ---------- 퀴즈 팝업 ----------
function askQuiz(ctx) {
  const { kind, hero, card, enemy, partner } = ctx, modal = $('modal'), box = $('modal-card');
  const sp = v => Theme.html(v);
  const head = kind === 'defend'
    ? `<div class="who">${sp(hero.sprite)} <b>${hero.name}</b> 방어! ← ${sp(enemy.sprite)} ${enemy.name}의 공격 ${ctx.dmg}<small>맞히면 크게 막고, 틀리면 조금만 막아요</small></div>`
    : kind === 'combo'
      ? `<div class="who">🔗 <b>${card.name}</b> · ${sp(hero.sprite)} ${hero.name} + ${sp(partner.sprite)} ${partner.name}<small>둘 다 맞히면 효과 2배!</small></div>`
      : `<div class="who">${sp(hero.sprite)} <b>${hero.name}</b> · ${card.name}<small>맞히면 효과 100%, 틀리면 반감</small></div>`;
  return new Promise(resolve => {
    box.className = 'card' + ((hero.level === 'adult' ? 9 : ageLv(hero.level)) <= 2 ? ' k6' : '');
    modal.classList.remove('hidden');
    const done = (ok, label) => { SFX.play(ok ? 'good' : 'bad'); const r = box.querySelector('.res'); if (r) r.textContent = label; setTimeout(() => { modal.classList.add('hidden'); resolve(ok); }, 1100); };
    const good = kind === 'defend' ? '👍 방어 성공!' : '👍 효과 100%!', bad = kind === 'defend' ? '😅 조금만 막았어요' : '😅 효과 반감';
    if (hero.level === 'adult') {
      box.innerHTML = `${head}<div class="q">주사위 4 이상이면 성공!</div><div class="art" id="die">🎲</div><button id="roll" class="big">🎲 굴리기</button><div class="res"></div>`;
      $('roll').onclick = () => {
        $('roll').disabled = true; let n = 0;
        const iv = setInterval(() => { $('die').textContent = '🎲 ' + (1 + Math.floor(Math.random() * 6)); if (++n > 9) { clearInterval(iv);
          const v = 1 + Math.floor(Math.random() * 6); $('die').textContent = '🎲 ' + v; done(v >= 4, v >= 4 ? good : bad); } }, 70);
      };
      return;
    }
    const round = Quiz.pick(S.quiz, Math.min(7, ageLv(hero.level) + Math.floor(Game.stage / 3))), c = round.card;
    box.innerHTML = `${head}<div class="art">${c.say ? '🎧' : (c.art || '')}</div><div class="q">${c.q}</div>
      ${c.say ? '<div class="tools"><button id="say" class="small say">🔊 다시 듣기</button> <button id="sayslow" class="small say">🐢 천천히</button></div><div id="saytxt" class="saytxt"></div>' : ''}
      <div class="choices">${round.choices.map(ch => `<button class="choice" data-v="${ch.replace(/"/g, '&quot;')}">${ch}</button>`).join('')}</div>
      ${ageLv(hero.level) <= 2 ? '<div class="tools"><button id="hint" class="small">💡 힌트</button></div>' : ''}<div class="res"></div>`;
    if (c.say) {
      const talk = r => { if (!SFX.say(c.say, r)) { const t = $('saytxt'); if (t) t.textContent = '소리가 안 나요 → ' + c.say; } };
      $('say').onclick = () => talk(.85); $('sayslow').onclick = () => talk(.55); setTimeout(() => talk(.85), 350);
    }
    let locked = false; const hint = $('hint');
    if (hint) hint.onclick = () => { const w = Quiz.hint(round); if (w == null) return;
      [...box.querySelectorAll('.choice')].find(b => b.dataset.v === w).classList.add('gone'); hint.disabled = true; };
    box.querySelector('.choices').onclick = e => {
      const b = e.target.closest('.choice'); if (!b || locked) return; locked = true;
      const ok = Quiz.check(round, b.dataset.v); b.classList.add(ok ? 'right' : 'wrong');
      if (c.say) { const t = $('saytxt'); if (t) t.textContent = '🗣️ ' + c.say; }
      if (!ok) [...box.querySelectorAll('.choice')].find(x => x.dataset.v === c.a).classList.add('right');
      done(ok, ok ? good : bad);
    };
  });
}

// ---------- 보상 / 종료 ----------
function stageClear() {
  show('upgrade');
  $('up-title').textContent = `🏆 스테이지 ${Game.stage + 1} 클리어! 새 카드를 한 장씩 골라요`;
  let left = Game.heroes.length; $('up-next').disabled = true; $('up-list').innerHTML = '';
  Game.heroes.forEach(h => {
    const div = document.createElement('div'); div.className = 'up';
    div.innerHTML = `<div class="up-h">${Theme.html(h.sprite)} <b>${h.name}</b> <small>남은 카드 ${h.draw.length}장</small></div><div class="up-b"></div>`;
    const row = div.querySelector('.up-b');
    const choices = Game.rewardChoices(h);
    if (!choices.length) { row.textContent = '더 받을 새 카드가 없어요'; left--; }   // 고를 카드가 없으면 기다리지 않는다
    choices.forEach(id => {
      const b = document.createElement('button'); b.className = 'hcard wide'; b.innerHTML = cardHtml(Game.card(id));
      b.onclick = () => { if (div.dataset.done) return; div.dataset.done = 1; h.deck.push(id); h.draw.push(id); b.classList.add('picked');
        row.querySelectorAll('button').forEach(x => x.disabled = true); b.disabled = true; if (--left === 0) $('up-next').disabled = false; };
      row.appendChild(b);
    });
    $('up-list').appendChild(div);
  });
  if (left === 0) $('up-next').disabled = false;
}
function over(win, why) {
  show('end');
  $('end-title').textContent = win ? S.theme.messages.win : S.theme.messages.lose;
  $('end-text').textContent = `${why ? why + ' · ' : ''}물리친 괴물: ${Game.kills}마리`;
}
boot();
