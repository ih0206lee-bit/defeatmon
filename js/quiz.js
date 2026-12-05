// 퀴즈 엔진: 테마와 완전히 분리. data/quiz/*.json 만 읽는다.
const Quiz = {
  decks: {},
  async load(level){
    if (!this.decks[level]) this.decks[level] = await (await fetch(`data/quiz/${level}.json`)).json();
    return this.decks[level];
  },
  shuffle(a){ a = a.slice(); for (let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; },
  // 카테고리 필터 후 섞은 뽑기 더미를 만든다 (다 쓰면 다시 섞음)
  makePile(deck, cats){ return this.shuffle(deck.cards.filter(c => cats.includes(c.cat))); },
  next(state){
    if (!state.pile.length) state.pile = this.makePile(state.deck, state.cats);
    const c = state.pile.pop();
    return { card: c, choices: this.shuffle([c.a, ...c.wrong]), hinted: false };
  },
  // 영어 단어장(data/words_e.json)에서 문제 4종을 만들어 낸다: 뜻 고르기 / 영어 고르기 / 단어 듣기 / 빈칸 채우기
  expandWords(words) {
    words = words.filter(w => w.w.length >= 3 && /명사|동사|형용사|부사/.test(w.p) && !/전치사|접속사|대명사|관사|조동사|수사|감탄/.test(w.p) && w.k.length <= 14);   // 관사·전치사 같은 기능어는 제외
    const byPos = {}; words.forEach(w => (byPos[w.p] = byPos[w.p] || []).push(w));
    const lvOf = w => { const n = w.w.length; return (w.m && n <= 5) ? 3 : n <= 4 ? 3 : n <= 6 ? 4 : 5; };
    const others = (w, key, n) => { const pool = (byPos[w.p].length > 12 ? byPos[w.p] : words).filter(x => x !== w && x[key] !== w[key]);
      const out = [], seen = new Set([w[key]]);
      for (const x of this.shuffle(pool)) { if (!seen.has(x[key]) && !(key === 'k' && x.k.split(/[,，]\s*/).some(t => w.k.includes(t.trim()) && t.trim().length > 1))) { seen.add(x[key]); out.push(x[key]); if (out.length === n) break; } }
      return out; };
    const cards = [];
    for (const w of words) {
      const lv = lvOf(w), base = { lv, art: w.m || '' };
      const kw = others(w, 'k', 3), ew = others(w, 'w', 3);
      if (kw.length === 3) cards.push({ ...base, id: `w${w.i}a`, cat: 'vocab', q: `"${w.w}"의 뜻은?`, a: w.k, wrong: kw });
      if (ew.length === 3) cards.push({ ...base, id: `w${w.i}b`, cat: 'vocab', q: `"${w.k}"은(는) 영어로?`, a: w.w, wrong: ew });
      if (kw.length === 3) cards.push({ ...base, id: `w${w.i}c`, cat: 'listening', art: '', q: '🎧 잘 듣고 알맞은 뜻을 골라요', say: w.w, a: w.k, wrong: kw });
      const blank = w.e.replace(new RegExp('\\b' + w.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i'), '___');
      if (blank !== w.e && ew.length === 3) cards.push({ ...base, lv: Math.min(7, lv + 1), id: `w${w.i}d`, cat: 'grammar', art: '', q: `빈칸에 알맞은 단어는?  ${blank}  (${w.t})`, a: w.w, wrong: ew });
    }
    return cards;
  },
  // 나이(난이도 lv)에 맞는 문제를 고른다: 70% 같은 난이도, 나머지는 한 단계 아래/위. 이미 낸 문제는 피한다.
  pick(st, lv) {
    const r = Math.random(), want = r < .7 ? 0 : r < .85 ? -1 : 1, t = Math.min(7, Math.max(1, lv + want));
    let pool = st.cards.filter(c => c.lv === t && !st.used.has(c.id));
    for (let d = 1; !pool.length && d < 7; d++) pool = st.cards.filter(c => Math.abs(c.lv - lv) <= d && !st.used.has(c.id));
    if (!pool.length) { st.used.clear(); pool = st.cards.filter(c => c.lv === lv); }
    // 과목을 먼저 고른 뒤 그 안에서 뽑아서, 문제 수가 많은 과목(영어 단어)이 판을 독차지하지 않게 한다
    const cats = [...new Set(pool.map(c => c.cat))], cat = cats[Math.floor(Math.random() * cats.length)];
    pool = pool.filter(c => c.cat === cat);
    const c = pool[Math.floor(Math.random() * pool.length)]; st.used.add(c.id);
    return { card: c, choices: this.shuffle([c.a, ...c.wrong]), hinted: false };
  },
  check(round, choice){ return choice === round.card.a; },
  // 힌트: 오답 하나를 지운다 (6살은 보기 3→2개). 이미 썼으면 null
  hint(round){
    if (round.hinted) return null;
    const left = round.choices.filter(c => c !== round.card.a);
    round.hinted = true;
    return left[Math.floor(Math.random()*left.length)];
  }
};
