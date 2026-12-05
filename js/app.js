const $ = id => document.getElementById(id);
const S = { level:'kid6', cats:[], deck:null, pile:[], round:null, stage:0, hero:3, mon:3, killed:0, theme:null, locked:false };
const STAGE_HITS = 3;   // 괴물 한 마리당 필요한 정답 수 (데모용)
const TOTAL_STAGES = 5;

async function boot(){
  const list = await Theme.init();
  $('theme-select').innerHTML = list.map(t=>`<option value="${t.id}">${t.name}</option>`).join('');
  const saved = localStorage.getItem('theme') || list[0].id;
  $('theme-select').value = list.some(t=>t.id===saved) ? saved : list[0].id;
  $('theme-select').onchange = async e => { localStorage.setItem('theme', e.target.value); S.theme = await Theme.load(e.target.value); refreshSprites(); };
  S.theme = await Theme.load($('theme-select').value);
  await buildSetup();
  $('start').onclick = start; $('again').onclick = () => show('setup'); $('quit').onclick = () => show('setup');
  $('skip').onclick = () => { if(!S.locked) nextRound(); };
  $('hint').onclick = useHint;
}

function show(id){ ['setup','play','end'].forEach(s => $(s).classList.toggle('hidden', s!==id)); }

async function buildSetup(){
  const levels = [['kid6','🌱 6살'],['kid10','🔥 10살']];
  $('level-row').innerHTML = levels.map(([id,l])=>`<button class="chip ${id===S.level?'on':''}" data-l="${id}">${l}</button>`).join('');
  $('level-row').onclick = async e => { const b=e.target.closest('[data-l]'); if(!b) return; S.level=b.dataset.l; await buildSetup(); };
  S.deck = await Quiz.load(S.level);
  const cats = Object.entries(S.deck.categories);
  S.cats = S.cats.filter(c => S.deck.categories[c]);
  if (!S.cats.length) S.cats = cats.map(([k])=>k);
  $('cat-row').innerHTML = cats.map(([k,l])=>`<button class="chip ${S.cats.includes(k)?'on':''}" data-c="${k}">${l}</button>`).join('');
  $('cat-row').onclick = e => { const b=e.target.closest('[data-c]'); if(!b) return;
    const k=b.dataset.c; S.cats = S.cats.includes(k) ? S.cats.filter(x=>x!==k) : [...S.cats,k];
    if(!S.cats.length) S.cats=[k]; b.classList.toggle('on', S.cats.includes(k)); [...$('cat-row').children].forEach(x=>x.classList.toggle('on',S.cats.includes(x.dataset.c))); };
}

function start(){
  Object.assign(S, { pile: Quiz.makePile(S.deck, S.cats), stage:0, hero:3, mon:STAGE_HITS, killed:0, locked:false });
  document.body.classList.toggle('k6', S.level==='kid6');
  $('fx').classList.remove('show'); $('fx').textContent='';
  show('play'); refreshSprites(); nextRound();
}

function refreshSprites(){
  const t = S.theme;
  Theme.paint($('hero'), Theme.pick(t.heroes, 0));
  Theme.paint($('monster'), Theme.pick(t.monsters, S.stage));
  $('hero-hp').textContent = (t.icons.heart).repeat(Math.max(S.hero,0));
  $('mon-hp').textContent = (t.icons.mon_hp).repeat(Math.max(S.mon,0));
}

function nextRound(){
  S.round = Quiz.next(S); S.locked = false;
  $('msg').textContent = ''; $('hint').disabled = false;
  const c = S.round.card;
  $('art').textContent = c.art || ''; $('q').textContent = c.q;
  $('choices').innerHTML = S.round.choices.map(ch=>`<button class="choice" data-v="${ch.replace(/"/g,'&quot;')}">${ch}</button>`).join('');
  $('choices').onclick = e => { const b=e.target.closest('.choice'); if(b && !S.locked) answer(b); };
}

function useHint(){
  if (S.locked) return;
  const w = Quiz.hint(S.round); if (w===null) return;
  [...$('choices').children].find(b=>b.dataset.v===w).classList.add('gone');
  $('hint').disabled = true;
}

function flash(sym, shakeEl){
  const fx=$('fx'); fx.textContent=sym; fx.classList.remove('show'); void fx.offsetWidth; fx.classList.add('show');
  if (shakeEl){ shakeEl.classList.remove('shake'); void shakeEl.offsetWidth; shakeEl.classList.add('shake'); }
}

function answer(btn){
  S.locked = true;
  const ok = Quiz.check(S.round, btn.dataset.v);
  btn.classList.add(ok?'right':'wrong');
  if (!ok) [...$('choices').children].find(b=>b.dataset.v===S.round.card.a).classList.add('right');
  const t = S.theme;
  if (ok){ S.mon--; $('msg').textContent = Theme.pick(t.messages.right, S.mon); flash(t.effects.block, $('monster')); }
  else   { S.hero--; $('msg').textContent = Theme.pick(t.messages.wrong, S.hero); flash(t.effects.hit, $('hero')); }
  refreshSprites();
  setTimeout(afterAnswer, 1300);
}

function afterAnswer(){
  if (S.hero <= 0) return finish(false);
  if (S.mon <= 0){
    S.killed++; S.stage++;
    if (S.stage >= TOTAL_STAGES) return finish(true);
    S.mon = STAGE_HITS; S.hero = Math.min(S.hero+1, 3);
    $('msg').textContent = `${S.theme.icons.stage_clear} 스테이지 ${S.stage} 클리어!`;
    refreshSprites(); return setTimeout(nextRound, 900);
  }
  nextRound();
}

function finish(win){
  const t = S.theme;
  $('end-title').textContent = win ? t.messages.win : t.messages.lose;
  $('end-text').textContent = `물리친 괴물: ${S.killed}마리`;
  show('end');
}
boot();
