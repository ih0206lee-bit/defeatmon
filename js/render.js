// 렌더러: 캔버스에 맵/캐릭터/이펙트를 그린다. 게임 규칙은 모른다. 그림은 theme 에서만 가져온다.
const R = {
  cv: null, ctx: null, cell: 40, cols: 7, rows: 9, theme: null, cfg: null, game: null,
  tweens: [], floats: [], objs: [], imgs: {}, shakeAmp: 0, shakeUntil: 0, t: 0,

  init(canvas, theme, cfg, game) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.theme = theme; this.cfg = cfg; this.game = game;
    this.cols = cfg.cols; this.rows = cfg.rows;
    this.pathIdx = {}; cfg.path.forEach(([x, y], i) => this.pathIdx[x + ',' + y] = i);
    this.resize();
    if (!this.running) { this.running = true; window.addEventListener('resize', () => this.resize()); requestAnimationFrame(t => this.loop(t)); }
  },
  resize() {
    const wrap = this.cv.parentElement, w = wrap.clientWidth, h = wrap.clientHeight;
    if (!w || !h) return;
    this.cell = Math.max(24, Math.floor(Math.min(w / this.cols, h / this.rows)));
    const dpr = window.devicePixelRatio || 1, W = this.cols * this.cell, H = this.rows * this.cell;
    this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px';
    this.cv.width = W * dpr; this.cv.height = H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  },
  pick(clientX, clientY) {
    const r = this.cv.getBoundingClientRect();
    const x = Math.floor((clientX - r.left) / this.cell), y = Math.floor((clientY - r.top) / this.cell);
    return (x >= 0 && y >= 0 && x < this.cols && y < this.rows) ? [x, y] : null;
  },

  // ---------- 애니메이션 도구 ----------
  tween(obj, to, ms, ease) {
    return new Promise(res => {
      const from = {}; for (const k in to) from[k] = obj[k] || 0;
      this.tweens.push({ obj, from, to, t0: performance.now(), ms: Math.max(1, ms), ease: ease || (t => t), res });
    });
  },
  wait(ms) { return new Promise(r => setTimeout(r, ms)); },
  float(text, gx, gy, color) { this.floats.push({ text, gx, gy, color: color || '#fff', t0: performance.now(), ms: 900 }); },
  burst(sprite, gx, gy, n) {   // 이모지 파편이 사방으로 튄다
    for (let i = 0; i < (n || 6); i++) {
      const a = Math.PI * 2 * i / (n || 6) + Math.random(), o = { sprite, gx, gy, ox: 0, oy: 0, alpha: 1, scale: .45 };
      this.objs.push(o);
      this.tween(o, { ox: Math.cos(a) * .9, oy: Math.sin(a) * .9, alpha: 0 }, 600).then(() => this.objs.splice(this.objs.indexOf(o), 1));
    }
  },
  shoot(sprite, from, to, ms) {  // 투사체 (화살, 마법구)
    const o = { sprite, gx: from[0], gy: from[1], ox: 0, oy: 0, alpha: 1, scale: .6 };
    this.objs.push(o);
    return this.tween(o, { gx: to[0], gy: to[1] }, ms || 280).then(() => this.objs.splice(this.objs.indexOf(o), 1));
  },
  shake(amp, ms) { this.shakeAmp = amp; this.shakeUntil = performance.now() + ms; },

  // ---------- 그리기 ----------
  img(src) {
    if (!this.imgs[src]) { const i = new Image(); i.src = this.theme.base + src; this.imgs[src] = i; }
    return this.imgs[src];
  },
  sprite(value, px, py, size, alpha, flip) {
    const c = this.ctx; c.save(); c.globalAlpha = alpha == null ? 1 : alpha;
    if (flip) { c.translate(px, 0); c.scale(-1, 1); c.translate(-px, 0); }
    if (value && value.startsWith('img:')) {
      const i = this.img(value.slice(4)); if (i.complete && i.naturalWidth) c.drawImage(i, px - size / 2, py - size / 2, size, size);
    } else {
      c.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      c.fillStyle = '#000'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(value, px, py + size * .06);
    }
    c.restore();
  },
  loop(t) {
    this.t = t; const now = performance.now();
    this.tweens = this.tweens.filter(tw => {
      const p = Math.min(1, (now - tw.t0) / tw.ms), e = tw.ease(p);
      for (const k in tw.to) tw.obj[k] = tw.from[k] + (tw.to[k] - tw.from[k]) * e;
      if (p >= 1) { tw.res(); return false; } return true;
    });
    this.draw(now);
    requestAnimationFrame(t => this.loop(t));
  },
  draw(now) {
    const c = this.ctx, s = this.cell, g = this.game, m = this.theme.map;
    c.clearRect(0, 0, this.cols * s, this.rows * s);
    c.save();
    if (now < this.shakeUntil) c.translate((Math.random() - .5) * this.shakeAmp, (Math.random() - .5) * this.shakeAmp);
    // 타일
    for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) {
      const pi = this.pathIdx[x + ',' + y];
      c.fillStyle = pi != null ? m.path : ((x + y) % 2 ? m.grass : m.grass2);
      c.fillRect(x * s, y * s, s + .5, s + .5);
      if (pi != null) { c.strokeStyle = m.pathEdge; c.lineWidth = 2; c.strokeRect(x * s + 1, y * s + 1, s - 2, s - 2); }
      else if (m.deco && m.deco.length && (x * 7 + y * 13) % 3 === 0) {
        this.sprite(m.deco[(x * 5 + y * 3) % m.deco.length], x * s + s * .78, y * s + s * .8, s * .36, .75);
      }
    }
    const path = this.cfg.path, sp = path[0], ca = path[path.length - 1];
    this.sprite(m.spawn, (sp[0] + .5) * s, (sp[1] + .5) * s, s * .8, .9);
    this.sprite(m.castle, (ca[0] + .5) * s, (ca[1] + .5) * s, s * 1.05);
    // 하이라이트
    if (g && g.hl) {
      const pulse = .35 + .15 * Math.sin(now / 160);
      for (const [x, y] of g.hl.move) { c.fillStyle = `rgba(80,160,255,${pulse + .1})`; c.fillRect(x * s + 2, y * s + 2, s - 4, s - 4); }
      for (const [x, y] of g.hl.target) { c.fillStyle = (g.hl.color || 'rgba(255,70,70,') + (pulse + .15) + ')'; c.fillRect(x * s + 2, y * s + 2, s - 4, s - 4); }
    }
    if (g) {
      for (const tr of g.traps) this.sprite(this.theme.fx.trap, (tr.x + .5) * s, (tr.y + .5) * s, s * .6);
      // 선택 링
      if (g.selected) {
        const h = g.selected; c.strokeStyle = '#ffe14d'; c.lineWidth = 3;
        c.beginPath(); c.ellipse((h.vx + .5) * s, (h.vy + .85) * s, s * .42, s * .16 + Math.sin(now / 150) * 2, 0, 0, 7); c.stroke();
      }
      // 캐릭터 (아래쪽부터 그려 겹침 자연스럽게)
      const ents = [...g.heroes, ...g.monsters].sort((a, b) => a.vy - b.vy);
      for (const e of ents) this.drawEnt(e, now);
    }
    for (const o of this.objs) this.sprite(o.sprite, (o.gx + .5 + o.ox) * s, (o.gy + .5 + o.oy) * s, s * o.scale, o.alpha);
    this.floats = this.floats.filter(f => {
      const p = (now - f.t0) / f.ms; if (p >= 1) return false;
      c.save(); c.globalAlpha = 1 - p * p; c.font = `bold ${s * .5}px sans-serif`; c.textAlign = 'center';
      c.lineWidth = 4; c.strokeStyle = '#000a'; const px = (f.gx + .5) * s, py = (f.gy + .1 - p * .9) * s;
      c.strokeText(f.text, px, py); c.fillStyle = f.color; c.fillText(f.text, px, py); c.restore(); return true;
    });
    c.restore();
  },
  drawEnt(e, now) {
    const c = this.ctx, s = this.cell, sc = (e.scale || 1) * (e.pop == null ? 1 : e.pop);
    const bob = e.moving ? Math.abs(Math.sin(now / 55)) * s * .12 : Math.sin(now / 400 + e.id) * s * .02;
    const px = (e.vx + .5 + (e.ox || 0)) * s, py = (e.vy + .5 + (e.oy || 0)) * s - bob;
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(px, (e.vy + .5 + (e.oy || 0)) * s + s * .3, s * .3 * sc, s * .09 * sc, 0, 0, 7); c.fill();
    const down = e.team === 'h' && e.hp <= 0;
    let a = e.alpha == null ? 1 : e.alpha; if (down) a = .45;
    if (e.team === 'h' && e.done && !down) a = .65;
    this.sprite(down ? '💤' : e.sprite, px, py, s * .78 * sc, a, e.team === 'm');
    if (e.flash > 0) { c.save(); c.globalAlpha = e.flash * .7; c.fillStyle = '#fff'; c.beginPath(); c.arc(px, py, s * .38 * sc, 0, 7); c.fill(); c.restore(); }
    if (!down) {   // 체력 바
      const w = s * .62 * Math.max(sc, 1), x = px - w / 2, y = py - s * .5 * sc - 2;
      c.fillStyle = '#0009'; c.fillRect(x - 1, y - 1, w + 2, 6);
      c.fillStyle = e.team === 'h' ? '#4cd964' : '#ff5a5f'; c.fillRect(x, y, w * Math.max(0, e.hp) / e.maxhp, 4);
    }
  }
};
