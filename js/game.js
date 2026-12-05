// 게임 규칙. 그림은 모른다(R 에 애니메이션만 요청). 퀴즈/화면은 hooks 로 app.js 에 맡긴다.
const Game = {
  cfg: null, theme: null, hooks: null,
  heroes: [], monsters: [], traps: [], spawns: [],
  stage: 0, turn: 1, castle: 5, phase: 'idle', busy: false,
  selected: null, hl: { move: [], target: [], color: null }, kills: 0, _id: 1,

  dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); },
  isPath(x, y) { return R.pathIdx[x + ',' + y] != null; },
  heroAt(x, y) { return this.heroes.find(h => h.x === x && h.y === y); },
  monAt(x, y) { return this.monsters.find(m => m.x === x && m.y === y); },
  living() { return this.heroes.filter(h => h.hp > 0); },
  msg(t) { this.hooks.msg(t); },

  // ---------- 시작 ----------
  newGame(party) {
    this.heroes = party.map((p, i) => {
      const j = this.cfg.jobs[p.job], tj = this.theme.jobs[p.job];
      return { id: this._id++, team: 'h', job: p.job, level: p.level, name: p.name, sprite: tj.sprite, kind: j.kind,
        maxhp: j.hp, hp: j.hp, move: j.move, range: j.range, power: j.power, weaponLv: 0, armorLv: 0,
        x: 0, y: 0, vx: 0, vy: 0, ox: 0, oy: 0, done: false, moved: false, alpha: 1, scale: 1, flash: 0 };
    });
    this.castle = this.cfg.castleHp; this.kills = 0; this.stage = 0;
    this.startStage(0);
  },
  startStage(i) {
    this.stage = i; this.turn = 1; this.monsters = []; this.traps = []; this.selected = null; this.clearHl();
    this.spawns = this.cfg.stages[i].spawns.map(s => ({ ...s, done: false }));
    this.heroes.forEach((h, k) => {
      const [x, y] = this.cfg.heroStart[k]; h.x = h.vx = x; h.y = h.vy = y;
      h.hp = h.maxhp; h.done = h.moved = false; h.ox = h.oy = 0; h.alpha = 1;
    });
    this.castle = Math.min(this.cfg.castleHp, this.castle + (i ? 1 : 0));
    this.phase = 'player'; this.busy = false;
    this.spawnNow();
    this.hooks.hud(); this.msg(`스테이지 ${i + 1}: ${this.cfg.stages[i].name}`);
  },
  spawnNow() {
    const p0 = this.cfg.path[0];
    for (const s of this.spawns) {
      if (s.done || s.turn > this.turn) continue;
      if (this.monAt(p0[0], p0[1])) continue;
      s.done = true;
      const m = { id: this._id++, team: 'm', kind: s.kind, sprite: this.theme.monsters[s.kind].sprite, name: this.theme.monsters[s.kind].name,
        hp: s.hp, maxhp: s.hp, atk: s.atk, speed: s.speed, pi: 0, x: p0[0], y: p0[1], vx: p0[0], vy: p0[1], ox: 0, oy: 0,
        scale: s.scale || 1, alpha: 1, flash: 0, pop: 0 };
      this.monsters.push(m);
      R.tween(m, { pop: 1 }, 350, t => 1 - Math.pow(1 - t, 3) * Math.cos(t * 6));
    }
  },
  stageCleared() { return this.spawns.every(s => s.done) && this.monsters.length === 0; },

  // ---------- 선택 / 하이라이트 ----------
  clearHl() { this.hl = { move: [], target: [], color: null }; },
  // 용사는 길을 건너 다닐 수 있지만(괴물이 없는 칸), 멈추는 곳은 풀밭이어야 한다
  canWalk(x, y) {
    const P = this.cfg.path, c = P[P.length - 1];
    return x >= 0 && y >= 0 && x < this.cfg.cols && y < this.cfg.rows && !this.monAt(x, y) && !(x === c[0] && y === c[1]);
  },
  canStop(x, y, self) { const o = this.heroAt(x, y); return !this.isPath(x, y) && (!o || o === self); },
  moveCells(h) {
    const out = [], seen = new Set([h.x + ',' + h.y]); let fr = [[h.x, h.y, 0]];
    while (fr.length) {
      const [x, y, d] = fr.shift(); if (d >= h.move) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
        if (seen.has(k) || !this.canWalk(nx, ny)) continue;
        seen.add(k); fr.push([nx, ny, d + 1]);
        if (this.canStop(nx, ny, h)) out.push([nx, ny]);
      }
    }
    return out;
  },
  targetCells(h) {
    const out = [], P = this.cfg.path, castle = P[P.length - 1];
    if (h.kind === 'attack') this.monsters.forEach(m => { if (this.dist(h, m) <= h.range) out.push([m.x, m.y]); });
    else if (h.kind === 'heal') this.living().forEach(a => { if (a.hp < a.maxhp && this.dist(h, a) <= h.range) out.push([a.x, a.y]); });
    else for (const [x, y] of P) {
      if (x === castle[0] && y === castle[1]) continue;
      if (this.dist(h, { x, y }) > h.range) continue;
      if (h.kind === 'trap' && (this.traps.some(t => t.x === x && t.y === y) || this.traps.length >= this.cfg.maxTraps || this.monAt(x, y))) continue;
      out.push([x, y]);
    }
    return out;
  },
  refreshHl() {
    const h = this.selected; if (!h) return this.clearHl();
    this.hl.move = (h.moved || h.done) ? [] : this.moveCells(h);
    this.hl.target = h.done ? [] : this.targetCells(h);
    this.hl.color = h.kind === 'trap' ? 'rgba(255,190,40,' : h.kind === 'heal' ? 'rgba(60,220,110,' : 'rgba(255,70,70,';
  },
  select(h) { this.selected = h; this.refreshHl(); this.hooks.select(h); },
  deselect() { this.selected = null; this.clearHl(); this.hooks.select(null); },

  // ---------- 플레이어 입력 ----------
  async tap(x, y) {
    if (this.busy || this.phase !== 'player') return;
    const h = this.selected, has = (arr) => arr.some(c => c[0] === x && c[1] === y);
    if (h && has(this.hl.move)) return this.doMove(h, x, y);
    if (h && has(this.hl.target)) return this.doAct(h, x, y);
    const o = this.heroAt(x, y);
    if (o && o.hp > 0 && !o.done) this.select(o); else this.deselect();
  },
  async stepTo(e, x, y, ms) {
    e.moving = true; e.x = x; e.y = y;
    await R.tween(e, { vx: x, vy: y }, ms || 170, t => t);
    e.moving = false;
  },
  async doMove(h, x, y) {
    this.busy = true; this.clearHl();
    // 경로(BFS)를 따라 한 칸씩 걷는다
    const prev = {}, seen = new Set([h.x + ',' + h.y]); let fr = [[h.x, h.y]];
    while (fr.length && !seen.has(x + ',' + y)) {
      const nf = [];
      for (const [cx, cy] of fr) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy, k = nx + ',' + ny;
        if (seen.has(k) || !this.canWalk(nx, ny)) continue;
        seen.add(k); prev[k] = [cx, cy]; nf.push([nx, ny]);
      }
      fr = nf;
    }
    const route = []; let cur = [x, y];
    while (cur[0] !== h.x || cur[1] !== h.y) { route.unshift(cur); cur = prev[cur[0] + ',' + cur[1]]; }
    for (const [rx, ry] of route) await this.stepTo(h, rx, ry, 140);
    h.moved = true; this.busy = false; this.refreshHl(); this.hooks.select(h);
    if (!this.hl.target.length) this.msg('가까이에 목표가 없어요. 대기하거나 다른 용사를 골라요');
  },
  async lunge(e, tx, ty) {
    const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1;
    await R.tween(e, { ox: dx / d * .45, oy: dy / d * .45 }, 90);
    await R.tween(e, { ox: 0, oy: 0 }, 130);
  },
  async hurt(m, dmg) {
    m.hp -= dmg; R.float('-' + dmg, m.vx, m.vy, '#ffd54a'); R.shake(4, 120);
    m.flash = 1; R.tween(m, { flash: 0 }, 250);
    if (m.hp <= 0) await this.die(m);
  },
  async die(m) {
    this.monsters.splice(this.monsters.indexOf(m), 1); this.kills++;
    R.burst('⭐', m.vx, m.vy, 7);
    await R.tween(m, { alpha: 0, pop: 1.5 }, 320);
  },
  async doAct(h, x, y) {
    this.busy = true; this.clearHl();
    const J = this.theme.jobs[h.job], pw = h.power + h.weaponLv, fx = this.theme.fx;
    if (h.kind === 'attack') {
      const m = this.monAt(x, y);
      if (h.range > 1) { await this.lunge(h, x, y); await R.shoot(J.fx, [h.vx, h.vy], [m.vx, m.vy], 260); }
      else { await this.lunge(h, x, y); R.burst(J.fx, m.vx, m.vy, 5); }
      await this.hurt(m, pw);
    } else if (h.kind === 'aoe') {
      await R.shoot(J.fx, [h.vx, h.vy], [x, y], 330);
      R.burst(J.fx, x, y, 9); R.shake(7, 220);
      const hit = this.monsters.filter(m => Math.abs(m.x - x) + Math.abs(m.y - y) <= 1);
      await Promise.all(hit.map(m => this.hurt(m, pw)));
    } else if (h.kind === 'trap') {
      await R.shoot(J.fx, [h.vx, h.vy], [x, y], 220);
      this.traps.push({ x, y, power: pw }); R.float('함정!', x, y, '#ffbe28');
    } else if (h.kind === 'heal') {
      const a = this.heroAt(x, y); await R.shoot(J.fx, [h.vx, h.vy], [a.vx, a.vy], 240);
      a.hp = Math.min(a.maxhp, a.hp + pw); R.float('+' + pw, a.vx, a.vy, '#4cd964'); R.burst(fx.heal, a.vx, a.vy, 6);
    }
    h.done = true; this.deselect(); this.busy = false; this.hooks.hud();
    await this.afterAction();
  },
  async afterAction() {
    if (this.stageCleared()) return this.finishStage();
    if (this.living().every(h => h.done)) return this.endTurn();
  },
  wait() { if (this.selected && !this.busy) { this.selected.done = true; this.deselect(); this.afterAction(); } },

  // ---------- 괴물 턴 ----------
  async endTurn() {
    if (this.phase !== 'player' || this.busy) return;
    this.phase = 'monster'; this.busy = true; this.deselect(); this.hooks.hud();
    this.msg('괴물들이 다가와요!'); await R.wait(350);
    const order = [...this.monsters].sort((a, b) => b.pi - a.pi);
    for (const m of order) {
      if (!this.monsters.includes(m)) continue;
      if (await this.monsterAct(m)) return;     // 게임 종료
    }
    if (this.stageCleared()) { this.busy = false; return this.finishStage(); }
    this.turn++; this.spawnNow();
    this.heroes.forEach(h => { h.done = h.moved = false; });
    this.phase = 'player'; this.busy = false; this.hooks.hud(); this.msg('용사들의 차례! 용사를 터치하세요');
  },
  adjacentHero(m) { return this.living().find(h => this.dist(h, m) === 1); },
  async monsterAct(m) {
    let h = this.adjacentHero(m);
    if (!h) {
      const P = this.cfg.path;
      for (let s = 0; s < m.speed; s++) {
        const nx = P[m.pi + 1]; if (!nx || this.monAt(nx[0], nx[1])) break;
        m.pi++; await this.stepTo(m, nx[0], nx[1], 150);
        if (m.pi === P.length - 1) {                       // 성문 도착!
          this.castle--; R.shake(10, 350); R.float('💔', m.vx, m.vy, '#ff5a5f');
          this.monsters.splice(this.monsters.indexOf(m), 1); await R.tween(m, { alpha: 0 }, 250);
          this.hooks.hud();
          if (this.castle <= 0) { this.gameOver(false); return true; }
          return false;
        }
        const t = this.traps.find(t => t.x === m.x && t.y === m.y);
        if (t) {
          this.traps.splice(this.traps.indexOf(t), 1); R.burst(this.theme.fx.hit, m.vx, m.vy, 7);
          await this.hurt(m, t.power); if (!this.monsters.includes(m)) return false;
        }
        if (this.adjacentHero(m)) break;
      }
      h = this.adjacentHero(m);
    }
    if (h) return this.monsterAttack(m, h);
    return false;
  },
  async monsterAttack(m, h) {
    this.msg(`${m.name}이(가) ${h.name}을(를) 공격! 막아내자!`);
    await this.lunge(m, h.x, h.y);
    const ok = await this.hooks.quiz(h, m);
    if (ok) {
      R.float('방어!', h.vx, h.vy, '#7fd4ff'); R.burst(this.theme.fx.block, h.vx, h.vy, 6);
      await R.wait(200); await this.lunge(h, m.x, m.y); await this.hurt(m, 1);       // 반격
    } else {
      const dmg = Math.max(1, (h.level === 'kid6' ? 1 : m.atk) - h.armorLv);
      h.hp = Math.max(0, h.hp - dmg); R.float('-' + dmg, h.vx, h.vy, '#ff5a5f'); R.shake(9, 260);
      h.flash = 1; R.tween(h, { flash: 0 }, 300); R.burst(this.theme.fx.hit, h.vx, h.vy, 6);
      await R.wait(350); this.hooks.hud();
      if (!this.living().length) { this.gameOver(false); return true; }
    }
    return false;
  },

  // ---------- 스테이지 / 종료 ----------
  async finishStage() {
    this.phase = 'clear'; this.deselect();
    this.msg('🎉 스테이지 클리어!'); await R.wait(900);
    if (this.stage >= this.cfg.stages.length - 1) return this.gameOver(true);
    this.hooks.stageClear();
  },
  gameOver(win) { this.phase = 'over'; this.busy = false; this.hooks.over(win); },
  upgrade(h, type) {
    if (type === 'weapon') h.weaponLv++; else if (type === 'armor') h.armorLv++; else { h.maxhp += 2; h.hp = h.maxhp; }
  }
};
