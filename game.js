"use strict";
(() => {
  // src/audio.ts
  var Sfx = class {
    constructor() {
      this.ac = null;
      this.enabled = true;
    }
    /** Must be called from a click or key press: browsers block audio until then. */
    init() {
      try {
        if (!this.ac) {
          const Ctor = window.AudioContext || window.webkitAudioContext;
          this.ac = new Ctor();
        }
        void this.ac.resume();
      } catch {
        this.ac = null;
      }
    }
    tone(f, d = 0.12, type = "sine", v = 0.15, slide = 0, delay = 0) {
      if (!this.ac || !this.enabled) return;
      const t = this.ac.currentTime + delay;
      const o = this.ac.createOscillator();
      const g = this.ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + d);
      g.gain.setValueAtTime(v, t);
      g.gain.exponentialRampToValueAtTime(1e-3, t + d);
      o.connect(g).connect(this.ac.destination);
      o.start(t);
      o.stop(t + d);
    }
    launch(bouncy = false) {
      this.tone(bouncy ? 640 : 520, 0.12, "triangle", 0.12, 1.8);
    }
    land(combo) {
      this.tone(660 + combo * 90, 0.18, "triangle", 0.14, 1.3);
    }
    revisit() {
      this.tone(330, 0.12, "sine", 0.08);
    }
    dust() {
      this.tone(1200, 0.15, "sine", 0.1, 1.5);
    }
    power() {
      this.tone(880, 0.25, "triangle", 0.12, 1.5);
      this.tone(1320, 0.2, "sine", 0.08, 1.2, 0.08);
    }
    shield() {
      this.tone(300, 0.3, "square", 0.07, 2);
    }
    crack() {
      this.tone(140, 0.3, "sawtooth", 0.1, 0.5);
    }
    warp() {
      this.tone(200, 0.5, "sine", 0.15, 6);
    }
    zone() {
      [523, 659, 784].forEach((f, i) => this.tone(f, 0.3, "triangle", 0.1, 1, i * 0.1));
    }
    unlock() {
      [784, 988, 1175].forEach((f, i) => this.tone(f, 0.25, "sine", 0.1, 1, i * 0.09));
    }
    die() {
      this.tone(180, 0.5, "sawtooth", 0.12, 0.3);
    }
    click() {
      this.tone(600, 0.05, "square", 0.04);
    }
  };

  // src/config.ts
  var W = 400;
  var ZONE_LEN = 18;
  var ZONES = [
    {
      name: "Home Drift",
      bgTop: "#0d3440",
      bgBottom: "#04121a",
      glow: "#1d4b57",
      accent: "#ffd166",
      palettes: [["#ff8a5c", "#c4472a"], ["#7ee0c3", "#2f9c86"], ["#ffd166", "#d99a1e"], ["#8fb8ff", "#4a6fd1"], ["#ff9ec7", "#d1528c"]],
      kinds: { normal: 6, bouncy: 1, giant: 1 },
      moon: 0.18,
      hazards: { blackhole: 0, asteroid: 0, wormhole: 0.07 }
    },
    {
      name: "Ember Rift",
      bgTop: "#5a2216",
      bgBottom: "#120605",
      glow: "#7a2c18",
      accent: "#ff9a3c",
      palettes: [["#ffb35c", "#c4572a"], ["#ff7a59", "#a8321c"], ["#ffd166", "#c47a1e"], ["#f2a65a", "#9c4a1e"]],
      kinds: { normal: 4, fragile: 3, giant: 1, bouncy: 1 },
      moon: 0.28,
      hazards: { blackhole: 0, asteroid: 0.45, wormhole: 0.08 }
    },
    {
      name: "Frost Belt",
      bgTop: "#1d5272",
      bgBottom: "#040d16",
      glow: "#3d8fb8",
      accent: "#9ff0ff",
      palettes: [["#d8f6ff", "#7ab8d6"], ["#a9e4ff", "#4a8fc4"], ["#e6f0ff", "#8fa8d6"], ["#7ee0c3", "#2f8c86"]],
      kinds: { normal: 3, ice: 4, fragile: 1, giant: 1 },
      moon: 0.3,
      hazards: { blackhole: 0.12, asteroid: 0.2, wormhole: 0.18 }
    },
    {
      name: "The Deep",
      bgTop: "#123a30",
      bgBottom: "#010605",
      glow: "#2f9c86",
      accent: "#7ee0c3",
      palettes: [["#7ee0c3", "#1f6c5e"], ["#c7e86b", "#5e7e1a"], ["#8fb8ff", "#2f4fa1"], ["#ff9ec7", "#a1326c"]],
      kinds: { normal: 3, fragile: 2, ice: 2, giant: 2, bouncy: 1 },
      moon: 0.35,
      hazards: { blackhole: 0.32, asteroid: 0.25, wormhole: 0.14 }
    }
  ];
  var zoneIndex = (planetId) => Math.floor(planetId / ZONE_LEN);
  var zoneDef = (z) => ZONES[z % ZONES.length];
  var zoneTier = (z) => Math.floor(z / ZONES.length);
  var POWERS = {
    shield: { label: "Shield", color: "#7ee0c3", base: 0 },
    magnet: { label: "Magnet", color: "#ff9ec7", base: 8 },
    slow: { label: "Slow-mo", color: "#8fb8ff", base: 8 },
    double: { label: "Double points", color: "#ffd166", base: 10 }
  };
  var POWER_KINDS = Object.keys(POWERS);
  var UPGRADES = [
    { id: "duration", name: "Longer power-ups", desc: "Each level adds 2 seconds to magnet, slow-mo and double points.", costs: [60, 140, 260] },
    { id: "magnet", name: "Stronger magnet", desc: "Pulls stardust in from further away.", costs: [80, 180, 320] },
    { id: "luck", name: "Lucky stars", desc: "Power-ups show up more often.", costs: [100, 240] },
    { id: "shield", name: "Starting shield", desc: "Begin every classic run with a shield.", costs: [220] },
    { id: "revive", name: "Second chance", desc: "Come back once per run after a crash.", costs: [380] }
  ];
  var SKINS = [
    { id: "comet", name: "Comet", core: "#fff8e8", trail: ["#ff6b4a", "#ffd166"], cost: 0 },
    { id: "ember", name: "Ember", core: "#fff1d6", trail: ["#ff3b1f", "#ff9a3c"], cost: 120 },
    { id: "aurora", name: "Aurora", core: "#effff8", trail: ["#2fd6a3", "#9ff0ff"], cost: 220 },
    { id: "blossom", name: "Blossom", core: "#fff0f6", trail: ["#ff5fa2", "#ffc2dc"], cost: 220 },
    { id: "glacier", name: "Glacier", core: "#ffffff", trail: ["#4a8fc4", "#d8f6ff"], cost: 320 },
    { id: "sun", name: "Sunburst", core: "#ffffff", trail: ["#ffd166", "#fff3b0"], cost: 500 }
  ];
  var ACHIEVEMENTS = [
    { id: "hop10", name: "Island hopper", desc: "Land on 10 planets in one run.", reward: 20 },
    { id: "combo5", name: "Slingshot artist", desc: "Reach a x5 combo.", reward: 40 },
    { id: "score50", name: "Rising star", desc: "Score 50 in one run.", reward: 30 },
    { id: "score150", name: "Orbit legend", desc: "Score 150 in one run.", reward: 80 },
    { id: "warp", name: "Shortcut", desc: "Travel through a wormhole.", reward: 30 },
    { id: "collector", name: "Collector", desc: "Grab 3 power-ups in one run.", reward: 30 },
    { id: "survivor", name: "Close call", desc: "Get saved by a shield.", reward: 20 },
    { id: "ember", name: "Into the fire", desc: "Reach the Ember Rift.", reward: 20 },
    { id: "frost", name: "Cold feet", desc: "Reach the Frost Belt.", reward: 40 },
    { id: "deep", name: "Abyss walker", desc: "Reach The Deep.", reward: 60 },
    { id: "daily", name: "Daily flyer", desc: "Finish a daily challenge.", reward: 20 }
  ];

  // src/rng.ts
  function mulberry32(seed) {
    let a = seed | 0;
    return () => {
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function todayKey() {
    const d = /* @__PURE__ */ new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  var daySeed = () => Number(todayKey().replace(/-/g, ""));
  function pick(rnd, arr) {
    return arr[Math.floor(rnd() * arr.length)];
  }
  function weighted(rnd, w) {
    var _a;
    const keys = Object.keys(w);
    const total = keys.reduce((s, k) => {
      var _a2;
      return s + ((_a2 = w[k]) != null ? _a2 : 0);
    }, 0);
    let r = rnd() * total;
    for (const k of keys) {
      r -= (_a = w[k]) != null ? _a : 0;
      if (r <= 0) return k;
    }
    return keys[0];
  }
  var clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // src/world.ts
  var World = class {
    constructor(rnd, luck) {
      this.rnd = rnd;
      this.luck = luck;
      this.planets = [];
      this.dust = [];
      this.pows = [];
      this.hazards = [];
      this.nextId = 0;
      const p0 = this.makePlanet(W / 2, 0);
      p0.r = 34;
      p0.visited = true;
      this.planets.push(p0);
    }
    get last() {
      return this.planets[this.planets.length - 1];
    }
    byId(id) {
      while (this.last.id < id) this.spawnNext();
      return this.planets.find((p) => p.id === id);
    }
    /** Keep the level filled above the camera, and drop what has scrolled far below. */
    ensure(camY, H, keep) {
      while (this.planets.length < 8 || this.last.y > camY - 400) this.spawnNext();
      const floor = camY + H + 160;
      this.planets = this.planets.filter((p) => p.y < floor || keep.includes(p));
      this.dust = this.dust.filter((d) => !d.got && d.y < floor);
      this.pows = this.pows.filter((u) => !u.got && u.y < floor);
      this.hazards = this.hazards.filter((h) => h.y < floor);
    }
    makePlanet(x, y) {
      const r = this.rnd;
      const id = this.nextId++;
      const z = zoneIndex(id);
      const Z = zoneDef(z);
      const tier = zoneTier(z);
      const kind = id < 3 ? "normal" : weighted(r, Z.kinds);
      const rad = kind === "giant" ? 46 + r() * 10 : kind === "normal" ? 26 + r() * 14 : 28 + r() * 10;
      const p = {
        id,
        zone: z,
        kind,
        x,
        bx: x,
        y,
        r: rad,
        pal: kind === "ice" ? ["#e9fbff", "#7ab8d6"] : pick(r, Z.palettes),
        ring: kind === "giant" || r() < 0.25,
        craters: Array.from({ length: 3 }, () => ({ a: r() * 6.28, d: r() * 0.55, s: 0.12 + r() * 0.12 })),
        visited: false,
        blink: Math.random() * 4,
        moon: null,
        sway: 0,
        swayP: r() * 6.28,
        crumble: 0,
        broken: false
      };
      const moonRoll = r();
      const swayRoll = r();
      if (id > 4 && moonRoll < Z.moon + tier * 0.1) {
        p.moon = { a: r() * 6.28, R: rad + 52, w: (r() < 0.5 ? -1 : 1) * (1.2 + r() * 0.8 + tier * 0.2), r: 9 };
      }
      if (id > 10 && kind !== "giant" && swayRoll < 0.22 + tier * 0.1) p.sway = 30 + r() * 40;
      return p;
    }
    spawnNext() {
      const r = this.rnd;
      const last2 = this.last;
      const y = last2.y - (175 + r() * 70);
      let x = 0;
      do
        x = 60 + r() * (W - 120);
      while (Math.abs(x - last2.bx) < 70);
      const p = this.makePlanet(x, y);
      this.planets.push(p);
      this.fillGap(last2, p);
    }
    /** Put hazards and pick-ups in the space between two planets. */
    fillGap(a, b) {
      const r = this.rnd;
      const Z = zoneDef(b.zone);
      const boost = 1 + zoneTier(b.zone) * 0.3;
      const dx = b.bx - a.bx, dy = b.y - a.y, len = Math.hypot(dx, dy);
      const nx = -dy / len, ny = dx / len;
      const mx = (a.bx + b.bx) / 2, my = (a.y + b.y) / 2;
      const roll = r();
      const early = b.id < 4;
      const hz = Z.hazards;
      if (!early && roll < hz.blackhole * boost) {
        const side = r() < 0.5 ? -1 : 1, off = 80 + r() * 25;
        this.hazards.push({ kind: "blackhole", x: clamp(mx + nx * off * side, 24, W - 24), y: my + ny * off * side, r: 13, reach: 165, spin: r() * 6 });
      } else if (!early && roll < (hz.blackhole + hz.asteroid) * boost) {
        const n = r() < 0.35 + zoneTier(b.zone) * 0.2 ? 2 : 1;
        for (let k = 0; k < n; k++) {
          this.hazards.push({
            kind: "asteroid",
            x: r() * W,
            y: my + (k - (n - 1) / 2) * 38,
            r: 9 + r() * 7,
            vx: (r() < 0.5 ? -1 : 1) * (40 + r() * 50 + zoneTier(b.zone) * 15),
            rot: 0,
            vr: (r() - 0.5) * 3,
            shape: Array.from({ length: 9 }, () => 0.72 + r() * 0.36)
          });
        }
      } else if (!early && roll < (hz.blackhole + hz.asteroid + hz.wormhole) * boost) {
        const side = r() < 0.5 ? -1 : 1;
        this.hazards.push({ kind: "wormhole", x: clamp(mx + nx * 55 * side, 30, W - 30), y: my + ny * 55 * side, r: 15, target: b.id + 3, used: false, spin: 0 });
      }
      const t = 0.3 + r() * 0.4;
      const px = clamp(a.bx + dx * t + (r() - 0.5) * 60, 20, W - 20), py = a.y + dy * t;
      const item = r();
      if (b.id > 4 && item < 0.12 + this.luck * 0.05) this.pows.push({ x: px, y: py, kind: pick(r, POWER_KINDS), got: false });
      else if (item < 0.78) this.dust.push({ x: px, y: py, t: r() * 6, got: false });
    }
  };

  // src/game.ts
  var TAU = Math.PI * 2;
  var LAUNCH_SPEED = 430;
  var CRUMBLE_TIME = 2.4;
  var Game = class {
    constructor(save2, sfx2, hooks) {
      this.save = save2;
      this.sfx = sfx2;
      this.hooks = hooks;
      this.state = "menu";
      this.mode = "classic";
      this.H = 700;
      this.camY = 0;
      this.time = 0;
      this.shake = 0;
      this.score = 0;
      this.combo = 0;
      this.zone = 0;
      this.parts = [];
      this.popups = [];
      this.maxCombo = 0;
      this.hops = 0;
      this.coinsRun = 0;
      this.powsRun = 0;
      this.reviveUsed = false;
      this.up = {};
      this.setup(Math.random, {});
    }
    // ---------- run lifecycle ----------
    setup(rnd, up) {
      this.up = up;
      this.world = new World(rnd, up.luck || 0);
      const p0 = this.world.planets[0];
      this.pl = {
        mode: "orbit",
        planet: p0,
        from: p0,
        a: Math.PI / 2,
        dir: 1,
        R: p0.r + 24,
        x: p0.x,
        y: p0.y + p0.r + 24,
        vx: 0,
        vy: 0,
        lap: 0,
        fly: 0,
        quick: false,
        trail: [],
        shield: up.shield ? 1 : 0,
        magnet: 0,
        slow: 0,
        double: 0,
        safe: 0
      };
      this.score = this.combo = this.maxCombo = this.hops = this.coinsRun = this.powsRun = this.zone = 0;
      this.reviveUsed = false;
      this.parts = [];
      this.popups = [];
      this.camY = -this.H * 0.35;
      this.world.ensure(this.camY, this.H, [p0]);
    }
    /** Daily runs ignore shop upgrades, so every player gets the same fair level. */
    start(mode) {
      this.mode = mode;
      const daily = mode === "daily";
      this.setup(daily ? mulberry32(daySeed()) : Math.random, daily ? {} : { ...this.save.data.up });
      this.state = "play";
      this.save.data.runs++;
      this.hooks.score(0, false);
      this.hooks.combo(1);
      this.hooks.powers(this.pl);
      this.hooks.zone(0);
    }
    toMenu() {
      this.setup(Math.random, {});
      this.state = "menu";
    }
    pause(on) {
      if (on && this.state === "play") this.state = "paused";
      else if (!on && this.state === "paused") this.state = "play";
    }
    lvl(id) {
      return this.up[id] || 0;
    }
    duration(k) {
      return POWERS[k].base + this.lvl("duration") * 2;
    }
    // ---------- player actions ----------
    launch(forced = false) {
      const pl = this.pl;
      if (this.state !== "play" && !forced || pl.mode !== "orbit") return;
      const bouncy = pl.planet.kind === "bouncy";
      const v = LAUNCH_SPEED * (bouncy ? 1.2 : 1);
      pl.vx = -Math.sin(pl.a) * pl.dir * v;
      pl.vy = Math.cos(pl.a) * pl.dir * v;
      pl.from = pl.planet;
      pl.quick = !forced && pl.lap < TAU;
      pl.mode = "fly";
      pl.fly = 0;
      this.sfx.launch(bouncy);
      this.burst(pl.x, pl.y, "#ffe9c7", 8, 120);
    }
    orbitSpeed(p) {
      const base = Math.min(2.1 + p.id * 0.03, 3.9);
      const kind = p.kind === "giant" ? 0.75 : p.kind === "bouncy" ? 1.1 : p.kind === "ice" ? 1 + Math.min(this.pl.lap * 0.1, 1) : 1;
      return base * kind * (this.pl.slow > 0 ? 0.55 : 1);
    }
    // ---------- main update ----------
    update(dt) {
      if (this.state === "paused") return;
      this.time += dt;
      this.animateWorld(dt);
      const pl = this.pl;
      if (this.state === "play" || this.state === "menu") {
        if (pl.mode === "orbit") this.updateOrbit(dt);
        else this.updateFlight(dt);
      }
      if (this.state === "play") {
        this.updateTimers(dt);
        this.checkCollisions();
        this.collectPickups(dt);
      }
      if (this.state !== "dead") {
        pl.trail.push({ x: pl.x, y: pl.y });
        if (pl.trail.length > 24) pl.trail.shift();
        const target = (pl.mode === "orbit" ? pl.planet.y : pl.y) - this.H * 0.62;
        this.camY += (target - this.camY) * Math.min(1, dt * 3);
      } else if (pl.trail.length) pl.trail.shift();
      for (const q of this.parts) {
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.vx *= 0.96;
        q.vy *= 0.96;
        q.l -= dt;
      }
      this.parts = this.parts.filter((q) => q.l > 0);
      for (const q of this.popups) {
        q.y -= 40 * dt;
        q.l -= dt * 0.9;
      }
      this.popups = this.popups.filter((q) => q.l > 0);
      this.shake *= 0.88;
      this.world.ensure(this.camY, this.H, [pl.planet, pl.from]);
    }
    animateWorld(dt) {
      for (const p of this.world.planets) {
        p.blink -= dt;
        if (p.blink < -0.15) p.blink = 2 + Math.random() * 4;
        if (p.sway) p.x = p.bx + Math.sin(this.time * 1.3 + p.swayP) * p.sway;
        if (p.moon) p.moon.a += p.moon.w * dt;
      }
      for (const h of this.world.hazards) {
        if (h.kind === "asteroid") {
          h.x += h.vx * dt;
          h.rot += h.vr * dt;
          if (h.x < -30) h.x = W + 30;
          if (h.x > W + 30) h.x = -30;
        } else h.spin += dt * (h.kind === "blackhole" ? 2.2 : 3);
      }
    }
    updateOrbit(dt) {
      const pl = this.pl, p = pl.planet;
      const w = this.orbitSpeed(p);
      pl.a += w * pl.dir * dt;
      pl.lap += w * dt;
      pl.x = p.x + Math.cos(pl.a) * pl.R;
      pl.y = p.y + Math.sin(pl.a) * pl.R;
      if (this.state === "play" && p.kind === "fragile" && !p.broken) {
        p.crumble -= dt;
        if (p.crumble <= 0) {
          p.broken = true;
          this.burst(p.x, p.y, p.pal[0], 40, 260);
          this.burst(p.x, p.y, p.pal[1], 30, 200);
          this.shake = 8;
          this.sfx.crack();
          this.launch(true);
        }
      }
    }
    updateFlight(dt) {
      const pl = this.pl;
      pl.fly += dt;
      const grab = this.pl.magnet > 0 ? 14 : 0;
      for (const p of this.world.planets) {
        if (p === pl.from || p.broken) continue;
        const dx = p.x - pl.x, dy = p.y - pl.y, d2 = dx * dx + dy * dy, d = Math.sqrt(d2);
        if (d < 170) {
          const a = Math.min(24e4 / d2, 520);
          pl.vx += dx / d * a * dt;
          pl.vy += dy / d * a * dt;
        }
        if (d < p.r + 36 + grab) {
          this.capture(p, d);
          return;
        }
      }
      for (const h of this.world.hazards) {
        const dx = h.x - pl.x, dy = h.y - pl.y, d = Math.hypot(dx, dy);
        if (h.kind === "blackhole" && d < h.reach) {
          const a = Math.min(9e5 / (d * d), 1500);
          pl.vx += dx / d * a * dt;
          pl.vy += dy / d * a * dt;
          if (d < h.r + 4) {
            this.hurt("Swallowed by a black hole");
            return;
          }
        }
        if (h.kind === "wormhole" && !h.used && d < h.r + 6 && this.state === "play") {
          this.warp(h);
          return;
        }
      }
      pl.x += pl.vx * dt;
      pl.y += pl.vy * dt;
      if (this.state !== "play") {
        if (pl.fly > 2) this.toMenu();
        return;
      }
      if (pl.x < -20 || pl.x > W + 20) this.hurt("Drifted off");
      else if (pl.y > this.camY + this.H + 30) this.hurt("Fell behind");
      else if (pl.fly > 3.2) this.hurt("Lost in space");
    }
    updateTimers(dt) {
      const pl = this.pl;
      const before = [pl.magnet, pl.slow, pl.double].map(Math.ceil).join();
      pl.magnet = Math.max(0, pl.magnet - dt);
      pl.slow = Math.max(0, pl.slow - dt);
      pl.double = Math.max(0, pl.double - dt);
      pl.safe = Math.max(0, pl.safe - dt);
      if ([pl.magnet, pl.slow, pl.double].map(Math.ceil).join() !== before) this.hooks.powers(pl);
    }
    checkCollisions() {
      const pl = this.pl;
      for (const p of this.world.planets) {
        if (!p.moon || p.broken) continue;
        const mx = p.x + Math.cos(p.moon.a) * p.moon.R, my = p.y + Math.sin(p.moon.a) * p.moon.R;
        if (Math.hypot(mx - pl.x, my - pl.y) < p.moon.r + 6) return this.hurt("Hit a moon");
      }
      for (const h of this.world.hazards) {
        if (h.kind === "asteroid" && Math.hypot(h.x - pl.x, h.y - pl.y) < h.r + 5) return this.hurt("Hit an asteroid");
      }
    }
    collectPickups(dt) {
      const pl = this.pl;
      const mult = pl.double > 0 ? 2 : 1;
      const reach = 130 + this.lvl("magnet") * 45;
      for (const s of this.world.dust) {
        if (s.got) continue;
        if (pl.magnet > 0) {
          const dx = pl.x - s.x, dy = pl.y - s.y, d = Math.hypot(dx, dy);
          if (d < reach) {
            s.x += dx / d * 280 * dt;
            s.y += dy / d * 280 * dt;
          }
        }
        if (Math.hypot(s.x - pl.x, s.y - pl.y) < 20) {
          s.got = true;
          this.addScore(5 * mult);
          this.coinsRun++;
          this.pop(s.x, s.y, "+" + 5 * mult, "#ffd166");
          this.burst(s.x, s.y, "#ffd166", 14, 140);
          this.sfx.dust();
        }
      }
      for (const u of this.world.pows) {
        if (u.got || Math.hypot(u.x - pl.x, u.y - pl.y) > 22) continue;
        u.got = true;
        const P = POWERS[u.kind];
        if (u.kind === "shield") pl.shield = Math.min(pl.shield + 1, 2);
        else pl[u.kind] = this.duration(u.kind);
        this.powsRun++;
        this.coinsRun += 3;
        this.pop(u.x, u.y, P.label + "!", P.color);
        this.burst(u.x, u.y, P.color, 20, 180);
        this.sfx.power();
        this.hooks.powers(pl);
        if (this.powsRun >= 3) this.unlock("collector");
      }
    }
    // ---------- landing, warping, scoring ----------
    capture(p, d) {
      const pl = this.pl;
      const cross = (pl.x - p.x) * pl.vy - (pl.y - p.y) * pl.vx;
      pl.mode = "orbit";
      pl.planet = p;
      pl.dir = cross >= 0 ? 1 : -1;
      pl.a = Math.atan2(pl.y - p.y, pl.x - p.x);
      pl.R = Math.max(p.r + 18, Math.min(d, p.r + 30));
      pl.lap = 0;
      if (this.state !== "play") return;
      if (p.kind === "fragile" && !p.visited) p.crumble = CRUMBLE_TIME;
      if (p.kind === "fragile" && p.visited && !p.broken) p.crumble = Math.max(p.crumble, 0.8);
      this.burst(pl.x, pl.y, p.pal[0], 12, 120);
      if (p.visited) {
        this.combo = 0;
        this.hooks.combo(1);
        this.sfx.revisit();
        return;
      }
      p.visited = true;
      this.hops++;
      this.combo = pl.quick ? this.combo + 1 : 0;
      const mult = Math.min(1 + this.combo, 5);
      this.maxCombo = Math.max(this.maxCombo, mult);
      const gain = mult * (pl.double > 0 ? 2 : 1);
      this.addScore(gain);
      this.hooks.combo(mult);
      this.pop(p.x, p.y - p.r - 14, this.combo ? `+${gain} combo!` : `+${gain}`, this.combo ? "#ff6b4a" : "#fff3dd");
      this.sfx.land(this.combo);
      if (this.hops >= 10) this.unlock("hop10");
      if (mult >= 5) this.unlock("combo5");
      this.enterZone(zoneIndex(p.id));
    }
    warp(h) {
      const target = this.world.byId(h.target);
      if (!target) return;
      h.used = true;
      const pl = this.pl;
      this.burst(pl.x, pl.y, "#9ff0ff", 30, 220);
      for (const p of this.world.planets) if (p.id > pl.from.id && p.id < target.id) p.visited = true;
      const a = Math.random() * TAU;
      pl.x = target.x + Math.cos(a) * (target.r + 24);
      pl.y = target.y + Math.sin(a) * (target.r + 24);
      pl.vx = -Math.sin(a) * LAUNCH_SPEED;
      pl.vy = Math.cos(a) * LAUNCH_SPEED;
      pl.quick = true;
      pl.trail = [];
      const bonus = 3 * (pl.double > 0 ? 2 : 1);
      this.addScore(bonus);
      this.pop(pl.x, pl.y - 40, `Warp +${bonus}`, "#9ff0ff");
      this.burst(pl.x, pl.y, "#9ff0ff", 30, 220);
      this.sfx.warp();
      this.unlock("warp");
      this.capture(target, target.r + 24);
    }
    enterZone(z) {
      if (z <= this.zone) return;
      this.zone = z;
      this.hooks.zone(z);
      this.sfx.zone();
      const name = zoneDef(z).name;
      if (name === "Ember Rift") this.unlock("ember");
      if (name === "Frost Belt") this.unlock("frost");
      if (name === "The Deep") this.unlock("deep");
    }
    addScore(n) {
      this.score += n;
      this.hooks.score(this.score, true);
      if (this.score >= 50) this.unlock("score50");
      if (this.score >= 150) this.unlock("score150");
    }
    unlock(id) {
      const s = this.save.data;
      if (s.ach.includes(id)) return;
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      if (!a) return;
      s.ach.push(id);
      s.coins += a.reward;
      this.save.write();
      this.sfx.unlock();
      this.hooks.toast(a.name, `Achievement unlocked, +${a.reward} coins`, "#ffd166");
    }
    // ---------- damage ----------
    hurt(why) {
      const pl = this.pl;
      if (this.state !== "play" || pl.safe > 0) return;
      if (pl.shield > 0) {
        pl.shield--;
        this.recover(1.2);
        this.burst(pl.x, pl.y, "#7ee0c3", 26, 220);
        this.sfx.shield();
        this.pop(pl.x, pl.y - 24, "Shield saved you", "#7ee0c3");
        this.unlock("survivor");
        return;
      }
      if (this.lvl("revive") && !this.reviveUsed) {
        this.reviveUsed = true;
        this.recover(2);
        this.sfx.shield();
        this.hooks.toast("Second chance", "You get one revive per run", "#7ee0c3");
        return;
      }
      this.die(why);
    }
    /** Put the player safely back in orbit after a save. */
    recover(safeTime) {
      const pl = this.pl;
      pl.safe = safeTime;
      this.hooks.powers(pl);
      if (pl.mode !== "fly") return;
      let home = pl.from.broken ? void 0 : pl.from;
      if (!home) home = this.world.planets.filter((p) => p.visited && !p.broken).sort((a, b) => b.id - a.id)[0];
      if (!home) home = this.world.planets.find((p) => !p.broken);
      pl.mode = "orbit";
      pl.planet = home;
      pl.a = Math.atan2(pl.y - home.y, pl.x - home.x);
      pl.R = home.r + 24;
      pl.lap = 0;
      pl.trail = [];
      this.combo = 0;
      this.hooks.combo(1);
    }
    die(reason) {
      const pl = this.pl;
      this.state = "dead";
      this.shake = 14;
      this.burst(pl.x, pl.y, "#ff6b4a", 30, 260);
      this.burst(pl.x, pl.y, "#ffd166", 20, 180);
      this.sfx.die();
      const s = this.save.data;
      let best, newBest = false;
      if (this.mode === "daily") {
        const k = todayKey();
        newBest = this.score > (s.daily[k] || 0);
        if (newBest) s.daily[k] = this.score;
        best = s.daily[k] || 0;
        this.unlock("daily");
      } else {
        newBest = this.score > s.best;
        if (newBest) s.best = this.score;
        best = s.best;
      }
      const coins = this.coinsRun + Math.floor(this.score / 10);
      s.coins += coins;
      this.save.write();
      const result = { mode: this.mode, reason, score: this.score, best, newBest: newBest && this.score > 0, planets: this.hops, maxCombo: this.maxCombo || 1, coins, zone: this.zone };
      setTimeout(() => this.hooks.over(result), 750);
    }
    // ---------- effects ----------
    burst(x, y, c, n, sp) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, v = Math.random() * sp;
        this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.6 + Math.random() * 0.4, c, s: 2 + Math.random() * 3 });
      }
    }
    pop(x, y, txt, col) {
      this.popups.push({ x, y, txt, col, l: 1 });
    }
    /** Next planet the player has not landed on, used for the aiming guide. */
    nextTarget() {
      const pl = this.pl;
      return this.world.planets.find((p) => !p.visited && !p.broken && p.id > pl.planet.id);
    }
    hazardsNear() {
      return this.world.hazards;
    }
  };

  // src/render.ts
  var hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  var rgb = (c) => `rgb(${c.map(Math.round).join(",")})`;
  var TAU2 = Math.PI * 2;
  var Renderer = class {
    constructor(cv, game2) {
      this.cv = cv;
      this.game = game2;
      this.scale = 1;
      this.dpr = 1;
      this.bgTop = hex(zoneDef(0).bgTop);
      this.bgBot = hex(zoneDef(0).bgBottom);
      this.skin = SKINS[0];
      this.lowFx = matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.ctx = cv.getContext("2d");
      this.stars = Array.from({ length: 140 }, () => ({ x: Math.random() * W, y: Math.random() * 2e3, s: Math.random() * 1.6 + 0.3, p: Math.random() * 0.6 + 0.2, t: Math.random() * 6 }));
      const ro = new ResizeObserver(() => this.resize());
      ro.observe(cv.parentElement);
      this.resize();
    }
    resize() {
      const r = this.cv.parentElement.getBoundingClientRect();
      this.dpr = Math.min(devicePixelRatio || 1, 2);
      this.cv.width = Math.max(1, r.width * this.dpr);
      this.cv.height = Math.max(1, r.height * this.dpr);
      this.scale = r.width / W;
      this.game.H = r.height / this.scale;
    }
    draw(dt) {
      const { ctx, game: game2 } = this;
      const H = game2.H, s = this.scale * this.dpr, t = game2.time;
      const Z = zoneDef(game2.zone);
      const k = Math.min(1, dt * 1.5);
      const top = hex(Z.bgTop), bot = hex(Z.bgBottom);
      this.bgTop = this.bgTop.map((v, i) => v + (top[i] - v) * k);
      this.bgBot = this.bgBot.map((v, i) => v + (bot[i] - v) * k);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const shake = this.lowFx ? 0 : game2.shake;
      ctx.setTransform(s, 0, 0, s, (Math.random() - 0.5) * shake * s, (Math.random() - 0.5) * shake * s);
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, rgb(this.bgTop));
      g.addColorStop(1, rgb(this.bgBot));
      ctx.fillStyle = g;
      ctx.fillRect(-20, -20, W + 40, H + 40);
      for (const st of this.stars) {
        const y = ((st.y - game2.camY * st.p) % 2e3 + 2e3) % 2e3;
        if (y > H) continue;
        ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.5 + st.t));
        ctx.fillStyle = "#fff3dd";
        ctx.fillRect(st.x, y, st.s, st.s);
      }
      ctx.globalAlpha = 1;
      ctx.translate(0, -game2.camY);
      const pl = game2.pl;
      if (game2.state === "play" && pl.mode === "orbit") {
        const n = game2.nextTarget();
        if (n) {
          ctx.setLineDash([3, 9]);
          ctx.strokeStyle = "#ffffff26";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(pl.planet.x, pl.planet.y);
          ctx.lineTo(n.x, n.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      for (const h of game2.world.hazards) {
        if (h.kind === "blackhole") this.blackHole(h);
        else if (h.kind === "wormhole") this.wormhole(h);
      }
      for (const p of game2.world.planets) if (!p.broken) this.planet(p);
      for (const h of game2.world.hazards) if (h.kind === "asteroid") this.asteroid(h);
      for (const d of game2.world.dust) if (!d.got) this.star(d.x, d.y, 8 * (1 + Math.sin(t * 5 + d.t) * 0.2), "#ffd166");
      for (const u of game2.world.pows) if (!u.got) this.power(u);
      if (game2.state === "play" && pl.mode === "orbit") {
        ctx.strokeStyle = "#fff3dd22";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pl.planet.x, pl.planet.y, pl.R, 0, TAU2);
        ctx.stroke();
      }
      this.player();
      for (const q of game2.parts) {
        ctx.globalAlpha = Math.max(q.l, 0);
        ctx.fillStyle = q.c;
        ctx.fillRect(q.x - q.s / 2, q.y - q.s / 2, q.s, q.s);
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = "center";
      ctx.font = "700 18px Fredoka, sans-serif";
      for (const q of game2.popups) {
        ctx.globalAlpha = Math.min(1, q.l * 2);
        ctx.fillStyle = q.col;
        ctx.fillText(q.txt, q.x, q.y);
      }
      ctx.globalAlpha = 1;
    }
    // ---------- pieces ----------
    player() {
      const { ctx, game: game2, skin } = this;
      const pl = game2.pl, t = game2.time;
      const tr = pl.trail;
      for (let i = 0; i < tr.length; i++) {
        const k = i / tr.length;
        ctx.globalAlpha = k * 0.75;
        ctx.fillStyle = k > 0.6 ? skin.trail[1] : skin.trail[0];
        ctx.beginPath();
        ctx.arc(tr[i].x, tr[i].y, 1 + k * 5, 0, TAU2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (game2.state === "dead") return;
      const gl = ctx.createRadialGradient(pl.x, pl.y, 0, pl.x, pl.y, 18);
      gl.addColorStop(0, skin.core);
      gl.addColorStop(0.35, skin.trail[1] + "cc");
      gl.addColorStop(1, skin.trail[0] + "00");
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.arc(pl.x, pl.y, 18, 0, TAU2);
      ctx.fill();
      ctx.fillStyle = skin.core;
      ctx.beginPath();
      ctx.arc(pl.x, pl.y, 5, 0, TAU2);
      ctx.fill();
      if (pl.shield > 0 || pl.safe > 0) {
        ctx.strokeStyle = "#7ee0c3";
        ctx.globalAlpha = pl.safe > 0 ? 0.4 + 0.4 * Math.sin(t * 30) : 0.85;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pl.x, pl.y, 13 + Math.sin(t * 6), 0, TAU2);
        ctx.stroke();
        if (pl.shield > 1) {
          ctx.beginPath();
          ctx.arc(pl.x, pl.y, 17 + Math.sin(t * 6), 0, TAU2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      if (pl.magnet > 0) {
        ctx.strokeStyle = "#ff9ec755";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pl.x, pl.y, 20 + t * 60 % 30, 0, TAU2);
        ctx.stroke();
      }
      if (pl.double > 0) {
        ctx.fillStyle = "#ffd166";
        ctx.font = "700 11px Fredoka, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("x2", pl.x, pl.y - 16);
      }
    }
    star(x, y, r, c) {
      const { ctx } = this;
      ctx.fillStyle = c;
      ctx.shadowColor = c;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + this.game.time, rr = i % 2 ? r * 0.4 : r;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    power(u) {
      const { ctx } = this;
      const P = POWERS[u.kind], y = u.y + Math.sin(this.game.time * 3 + u.x) * 4;
      ctx.save();
      ctx.translate(u.x, y);
      ctx.shadowColor = P.color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = "#04121a";
      ctx.strokeStyle = P.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, TAU2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = P.color;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (u.kind === "shield") {
        ctx.moveTo(0, -7);
        ctx.lineTo(6, -4);
        ctx.lineTo(5, 3);
        ctx.lineTo(0, 7);
        ctx.lineTo(-5, 3);
        ctx.lineTo(-6, -4);
        ctx.closePath();
        ctx.fill();
      } else if (u.kind === "magnet") {
        ctx.arc(0, 0, 6, Math.PI, 0, true);
        ctx.moveTo(-6, 0);
        ctx.lineTo(-6, -6);
        ctx.moveTo(6, 0);
        ctx.lineTo(6, -6);
        ctx.stroke();
      } else if (u.kind === "slow") {
        ctx.arc(0, 0, 6.5, 0, TAU2);
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -4.5);
        ctx.moveTo(0, 0);
        ctx.lineTo(3.5, 1.5);
        ctx.stroke();
      } else {
        ctx.font = "700 11px Fredoka, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("x2", 0, 1);
        ctx.textBaseline = "alphabetic";
      }
      ctx.restore();
    }
    planet(p) {
      const { ctx, game: game2 } = this;
      const t = game2.time, pl = game2.pl;
      let { x, y } = p;
      const r = p.r;
      const crumbling = p.kind === "fragile" && p.crumble > 0 && pl.planet === p && game2.state === "play";
      if (crumbling && !this.lowFx) x += Math.sin(t * 60) * (1 - p.crumble / 2.4) * 3;
      if (p.moon) {
        ctx.strokeStyle = "#ff6b4a22";
        ctx.setLineDash([2, 6]);
        ctx.beginPath();
        ctx.arc(x, y, p.moon.R, 0, TAU2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const glow = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 1.8);
      glow.addColorStop(0, p.pal[0] + "44");
      glow.addColorStop(1, p.pal[0] + "00");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.8, 0, TAU2);
      ctx.fill();
      ctx.save();
      ctx.translate(x, y);
      if (p.kind === "bouncy") {
        const sq = Math.sin(t * 6 + p.id) * 0.06;
        ctx.scale(1 + sq, 1 - sq);
      }
      if (p.ring) {
        ctx.strokeStyle = p.pal[0] + "99";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.55, r * 0.42, -0.35, Math.PI, TAU2);
        ctx.stroke();
      }
      const b = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
      b.addColorStop(0, p.pal[0]);
      b.addColorStop(1, p.pal[1]);
      ctx.fillStyle = b;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU2);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU2);
      ctx.clip();
      if (p.kind === "giant") {
        ctx.fillStyle = p.pal[1] + "66";
        for (let i = -2; i <= 2; i++) ctx.fillRect(-r, i * r * 0.32 + r * 0.12, r * 2, r * 0.12);
      } else if (p.kind === "ice") {
        ctx.fillStyle = "#ffffffbb";
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.95, r * 0.9, r * 0.45, 0, 0, TAU2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.pal[1] + "aa";
        for (const c of p.craters) {
          ctx.beginPath();
          ctx.arc(Math.cos(c.a) * r * c.d, Math.sin(c.a) * r * c.d * 0.6 + r * 0.25, r * c.s, 0, TAU2);
          ctx.fill();
        }
      }
      if (p.kind === "fragile") {
        ctx.strokeStyle = crumbling && p.crumble < 1 ? "#ff3b1f" : "#2a0d05aa";
        ctx.lineWidth = 2;
        for (const c of p.craters) {
          ctx.beginPath();
          ctx.moveTo(0, r * 0.1);
          ctx.lineTo(Math.cos(c.a) * r * 0.5, Math.sin(c.a) * r * 0.5);
          ctx.lineTo(Math.cos(c.a + 0.3) * r, Math.sin(c.a + 0.3) * r);
          ctx.stroke();
        }
      }
      ctx.restore();
      if (p.ring) {
        ctx.strokeStyle = p.pal[0] + "cc";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.55, r * 0.42, -0.35, 0, Math.PI);
        ctx.stroke();
      }
      if (p.kind === "ice") {
        ctx.fillStyle = "#ffffff";
        for (let i = 0; i < 3; i++) {
          const a = t * 0.8 + i * 2.1, sx = Math.cos(a) * r * 0.6, sy = Math.sin(a * 1.3) * r * 0.4;
          ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4 + i);
          ctx.fillRect(sx - 1, sy - 3, 2, 6);
          ctx.fillRect(sx - 3, sy - 1, 6, 2);
        }
        ctx.globalAlpha = 1;
      }
      this.face(p, crumbling);
      ctx.restore();
      if (p.moon) {
        const mx = p.x + Math.cos(p.moon.a) * p.moon.R, my = p.y + Math.sin(p.moon.a) * p.moon.R;
        ctx.fillStyle = "#d9d4c7";
        ctx.beginPath();
        ctx.arc(mx, my, p.moon.r, 0, TAU2);
        ctx.fill();
        ctx.fillStyle = "#a8a296";
        ctx.beginPath();
        ctx.arc(mx - 3, my - 2, 2.5, 0, TAU2);
        ctx.arc(mx + 3, my + 3, 1.8, 0, TAU2);
        ctx.fill();
        ctx.strokeStyle = "#2a0d05";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(mx - 5, my - 4);
        ctx.lineTo(mx - 1, my - 2);
        ctx.moveTo(mx + 5, my - 4);
        ctx.lineTo(mx + 1, my - 2);
        ctx.stroke();
      }
    }
    /** Faces are drawn around (0,0): the planet's centre. */
    face(p, worried) {
      const { ctx, game: game2 } = this;
      const pl = game2.pl, r = p.r;
      const lx = Math.max(-1, Math.min(1, (pl.x - p.x) / 120)) * r * 0.08;
      const ly = Math.max(-1, Math.min(1, (pl.y - p.y) / 120)) * r * 0.08;
      const ex = r * 0.3, ey = -r * 0.12;
      ctx.fillStyle = "#2a0d05";
      ctx.strokeStyle = "#2a0d05";
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      if (p.visited && !worried) {
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(s * ex, ey + 2, r * 0.1, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        }
      } else if (p.blink < 0 && !worried) {
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * ex - 4, ey);
          ctx.lineTo(s * ex + 4, ey);
          ctx.stroke();
        }
      } else {
        for (const s of [-1, 1]) {
          ctx.fillStyle = "#fff";
          ctx.beginPath();
          ctx.arc(s * ex, ey, r * (worried ? 0.17 : 0.14), 0, TAU2);
          ctx.fill();
          ctx.fillStyle = "#2a0d05";
          ctx.beginPath();
          ctx.arc(s * ex + lx, ey + ly, r * 0.07, 0, TAU2);
          ctx.fill();
        }
      }
      ctx.beginPath();
      if (worried) ctx.arc(0, r * 0.32, r * 0.13, 1.15 * Math.PI, 1.85 * Math.PI);
      else ctx.arc(0, r * 0.12, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = "#ff6b4a55";
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s * r * 0.5, r * 0.1, r * 0.09, 0, TAU2);
        ctx.fill();
      }
    }
    blackHole(h) {
      const { ctx } = this;
      const { x, y, r } = h;
      ctx.strokeStyle = "#ff9a3c18";
      ctx.setLineDash([2, 8]);
      ctx.beginPath();
      ctx.arc(x, y, h.reach, 0, TAU2);
      ctx.stroke();
      ctx.setLineDash([]);
      const g = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 4);
      g.addColorStop(0, "#000000");
      g.addColorStop(0.3, "rgba(255,140,60,.28)");
      g.addColorStop(1, "rgba(255,140,60,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 4, 0, TAU2);
      ctx.fill();
      for (let k = 0; k < 4; k++) {
        const a = h.spin * (1 + k * 0.3);
        ctx.strokeStyle = k % 2 ? "#ffd166" : "#ff6b4a";
        ctx.lineWidth = 2.6 - k * 0.4;
        ctx.beginPath();
        ctx.ellipse(x, y, r * (1.6 + k * 0.45), r * (0.55 + k * 0.15), -0.4, a, a + Math.PI * 1.3);
        ctx.stroke();
      }
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU2);
      ctx.fill();
      ctx.strokeStyle = "#ffe9c799";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    wormhole(h) {
      const { ctx } = this;
      if (h.used) ctx.globalAlpha = 0.25;
      for (let k = 4; k >= 0; k--) {
        ctx.strokeStyle = k % 2 ? "#7ee0c3" : "#9ff0ff";
        ctx.lineWidth = 2;
        ctx.globalAlpha = (h.used ? 0.25 : 1) * (1 - k * 0.15);
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, h.r * (0.4 + k * 0.25), h.r * (0.4 + k * 0.25) * 0.8, h.spin * (k % 2 ? 1 : -1), 0, Math.PI * 1.6);
        ctx.stroke();
      }
      ctx.globalAlpha = h.used ? 0.25 : 1;
      const g = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.r);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(1, "#9ff0ff00");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r, 0, TAU2);
      ctx.fill();
      if (!h.used) {
        ctx.fillStyle = "#9ff0ff";
        ctx.font = "700 12px Fredoka, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("+3", h.x, h.y - h.r - 8);
      }
      ctx.globalAlpha = 1;
    }
    asteroid(h) {
      const { ctx } = this;
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(h.rot);
      ctx.fillStyle = "#8a7b6c";
      ctx.strokeStyle = "#4a3f35";
      ctx.lineWidth = 2;
      ctx.beginPath();
      h.shape.forEach((m, i) => {
        const a = i / h.shape.length * TAU2;
        ctx.lineTo(Math.cos(a) * h.r * m, Math.sin(a) * h.r * m);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#5e5247";
      ctx.beginPath();
      ctx.arc(-h.r * 0.25, -h.r * 0.2, h.r * 0.22, 0, TAU2);
      ctx.arc(h.r * 0.3, h.r * 0.25, h.r * 0.15, 0, TAU2);
      ctx.fill();
      ctx.restore();
    }
  };

  // src/save.ts
  var KEY = "orbitHop.v2";
  var fresh = () => ({ best: 0, daily: {}, coins: 0, up: {}, skin: "comet", skins: ["comet"], ach: [], sound: true, runs: 0 });
  var Save = class {
    constructor() {
      this.data = this.load();
    }
    load() {
      const d = fresh();
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) Object.assign(d, JSON.parse(raw));
        const oldBest = Number(localStorage.getItem("orbitHopBest")) || 0;
        d.best = Math.max(d.best, oldBest);
        const t = todayKey();
        const oldDaily = Number(localStorage.getItem("orbitHopDaily" + t)) || 0;
        if (oldDaily) d.daily[t] = Math.max(d.daily[t] || 0, oldDaily);
      } catch {
      }
      return d;
    }
    write() {
      try {
        localStorage.setItem(KEY, JSON.stringify(this.data));
      } catch {
      }
    }
    level(id) {
      return this.data.up[id] || 0;
    }
    dailyBest() {
      return this.data.daily[todayKey()] || 0;
    }
  };

  // src/ui.ts
  var $ = (id) => {
    const el = document.getElementById(id);
    if (!el) throw new Error("Missing #" + id);
    return el;
  };
  var UI = class {
    constructor(save2, sfx2) {
      this.save = save2;
      this.sfx = sfx2;
      this.tab = "upgrades";
      this.last = null;
      this.screen = "menu";
      this.hooks = {
        score: (n, bump) => {
          const el = $("score");
          el.textContent = String(n);
          if (bump) this.restart(el, "bump");
        },
        combo: (mult) => {
          const el = $("combo");
          el.textContent = mult > 1 ? `Combo x${mult}` : "";
          if (mult > 1) this.restart(el, "bump");
        },
        powers: (p) => this.renderPowers(p),
        zone: (z) => {
          const Z = zoneDef(z);
          const stage2 = $("stage");
          stage2.style.setProperty("--glow", Z.glow);
          stage2.style.setProperty("--accent", Z.accent);
          $("zoneNum").textContent = `Sector ${z + 1}`;
          $("zoneName").textContent = Z.name;
          this.restart($("zoneBanner"), "show");
        },
        toast: (title, sub, color) => this.toast(title, sub, color),
        over: (r) => this.showOver(r)
      };
    }
    attach(game2, renderer2) {
      this.game = game2;
      this.renderer = renderer2;
      this.sfx.enabled = this.save.data.sound;
      this.applySkin();
      this.bind();
      this.refreshMenu();
      this.show("menu");
    }
    // ---------- screens ----------
    show(s) {
      this.screen = s;
      document.querySelectorAll(".screen").forEach((el) => {
        const open = el.dataset.screen === s;
        el.classList.toggle("open", open);
        el.setAttribute("aria-hidden", String(!open));
        el.inert = !open;
      });
      $("hud").classList.toggle("hidden", s === "menu" || s === "hangar" || s === "ach");
      if (s) {
        const first = document.querySelector(`.screen[data-screen="${s}"] [data-autofocus]`);
        setTimeout(() => first == null ? void 0 : first.focus({ preventScroll: true }), 60);
      }
    }
    start(mode) {
      var _a;
      this.sfx.init();
      this.game.start(mode);
      this.show(null);
      (_a = document.activeElement) == null ? void 0 : _a.blur();
      const best = mode === "daily" ? this.save.dailyBest() : this.save.data.best;
      $("best").textContent = `${mode === "daily" ? "Daily best" : "Best"} ${best}`;
    }
    togglePause() {
      if (this.game.state === "play") {
        this.game.pause(true);
        this.show("pause");
      } else if (this.game.state === "paused") this.resume();
    }
    resume() {
      var _a;
      this.game.pause(false);
      this.show(null);
      (_a = document.activeElement) == null ? void 0 : _a.blur();
    }
    toMenu() {
      this.game.toMenu();
      this.hooks.zone(0);
      this.refreshMenu();
      this.show("menu");
    }
    get canLaunch() {
      return this.screen === null && this.game.state === "play";
    }
    bind() {
      const click = (id, fn) => {
        $(id).addEventListener("click", () => {
          this.sfx.init();
          this.sfx.click();
          fn();
        });
      };
      click("btnPlay", () => this.start("classic"));
      click("btnDaily", () => this.start("daily"));
      click("btnHangar", () => {
        this.renderHangar();
        this.show("hangar");
      });
      click("btnAch", () => {
        this.renderAch();
        this.show("ach");
      });
      click("btnSound", () => {
        this.save.data.sound = !this.save.data.sound;
        this.sfx.enabled = this.save.data.sound;
        this.save.write();
        this.refreshMenu();
      });
      click("btnPause", () => this.togglePause());
      click("btnResume", () => this.resume());
      click("btnRestart", () => this.start(this.game.mode));
      click("btnQuit", () => this.toMenu());
      click("btnAgain", () => this.start(this.game.mode));
      click("btnOverMenu", () => this.toMenu());
      click("btnOverHangar", () => {
        this.renderHangar();
        this.show("hangar");
      });
      click("btnCopy", () => void this.copyScore());
      document.querySelectorAll("[data-back]").forEach((b) => b.addEventListener("click", () => {
        this.sfx.click();
        this.refreshMenu();
        this.show(this.last && this.game.state === "dead" ? "over" : "menu");
      }));
      document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => {
        this.tab = b.dataset.tab;
        this.sfx.click();
        this.renderHangar();
      }));
      $("hList").addEventListener("click", (e) => this.onShopClick(e));
    }
    refreshMenu() {
      const d = this.save.data;
      $("menuCoins").textContent = String(d.coins);
      $("menuBest").textContent = String(d.best);
      const db = this.save.dailyBest();
      $("dailyInfo").textContent = db ? `Your best today: ${db}` : "Same planets for everyone today";
      $("btnSound").textContent = d.sound ? "Sound on" : "Sound off";
      $("btnSound").setAttribute("aria-pressed", String(d.sound));
      $("achCount").textContent = `${d.ach.length}/${ACHIEVEMENTS.length}`;
    }
    // ---------- HUD ----------
    renderPowers(p) {
      const chips = [];
      if (p.shield > 0) chips.push(this.chip("shield", p.shield > 1 ? "Shield x2" : "Shield"));
      for (const k of ["magnet", "slow", "double"]) {
        if (p[k] > 0) chips.push(this.chip(k, `${POWERS[k].label} ${Math.ceil(p[k])}`));
      }
      $("powers").innerHTML = chips.join("");
    }
    chip(k, text) {
      return `<span class="chip" style="--c:${POWERS[k].color}">${text}</span>`;
    }
    toast(title, sub = "", color = "#ffd166") {
      const el = document.createElement("div");
      el.className = "toast";
      el.style.setProperty("--c", color);
      const b = document.createElement("b");
      b.textContent = title;
      const s = document.createElement("span");
      s.textContent = sub;
      el.append(b, s);
      $("toasts").append(el);
      setTimeout(() => el.classList.add("out"), 2600);
      setTimeout(() => el.remove(), 3100);
    }
    /** Re-trigger a CSS animation class. */
    restart(el, cls) {
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
    }
    // ---------- game over ----------
    showOver(r) {
      this.last = r;
      $("oReason").textContent = r.reason;
      $("oScore").textContent = String(r.score);
      $("oBadge").hidden = !r.newBest;
      $("oBest").textContent = `${r.mode === "daily" ? "Daily best" : "Best"} ${r.best}`;
      $("best").textContent = `${r.mode === "daily" ? "Daily best" : "Best"} ${r.best}`;
      $("oPlanets").textContent = String(r.planets);
      $("oCombo").textContent = "x" + r.maxCombo;
      $("oCoins").textContent = "+" + r.coins;
      $("oZone").textContent = zoneDef(r.zone).name;
      $("copyMsg").textContent = "";
      this.refreshMenu();
      this.show("over");
    }
    async copyScore() {
      const r = this.last;
      if (!r) return;
      const where = zoneDef(r.zone).name;
      const txt = r.mode === "daily" ? `I scored ${r.score} in the Orbit Hop daily challenge (${todayKey()}) and reached ${where}. Can you beat it?` : `I scored ${r.score} in Orbit Hop and reached ${where}. Can you beat it?`;
      try {
        await navigator.clipboard.writeText(txt);
        $("copyMsg").textContent = "Copied. Paste it anywhere to challenge a friend.";
      } catch {
        $("copyMsg").textContent = txt;
      }
    }
    // ---------- hangar (shop) ----------
    renderHangar() {
      const d = this.save.data;
      $("hCoins").textContent = String(d.coins);
      document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === this.tab)));
      const list = $("hList");
      list.className = this.tab === "skins" ? "skins" : "ups";
      if (this.tab === "upgrades") {
        list.innerHTML = UPGRADES.map((u) => {
          const l = this.save.level(u.id), max = l >= u.costs.length, cost = u.costs[l];
          const pips = u.costs.map((_, i) => `<i class="${i < l ? "on" : ""}"></i>`).join("");
          return `<div class="item"><div><b>${u.name}</b><p>${u.desc}</p><div class="pips">${pips}</div></div>
          <button class="buy" data-up="${u.id}" ${max || d.coins < cost ? "disabled" : ""}>${max ? "Maxed" : `<span class="coin"></span>${cost}`}</button></div>`;
        }).join("");
      } else {
        list.innerHTML = SKINS.map((s) => {
          const owned = d.skins.includes(s.id), on = d.skin === s.id;
          const label = on ? "Equipped" : owned ? "Equip" : `<span class="coin"></span>${s.cost}`;
          return `<button class="skin${on ? " on" : ""}" data-skin="${s.id}" ${!owned && d.coins < s.cost ? "disabled" : ""}
          style="--core:${s.core};--t1:${s.trail[0]};--t2:${s.trail[1]}"><span class="swatch"></span><b>${s.name}</b><small>${label}</small></button>`;
        }).join("");
      }
    }
    onShopClick(e) {
      const btn = e.target.closest("button");
      if (!btn || btn.disabled) return;
      const d = this.save.data;
      if (btn.dataset.up) {
        const u = UPGRADES.find((x) => x.id === btn.dataset.up);
        const l = this.save.level(u.id), cost = u.costs[l];
        if (cost === void 0 || d.coins < cost) return;
        d.coins -= cost;
        d.up[u.id] = l + 1;
        this.sfx.power();
        this.toast(u.name, `Level ${l + 1} bought`, "#7ee0c3");
      } else if (btn.dataset.skin) {
        const s = SKINS.find((x) => x.id === btn.dataset.skin);
        if (!d.skins.includes(s.id)) {
          if (d.coins < s.cost) return;
          d.coins -= s.cost;
          d.skins.push(s.id);
          this.sfx.power();
        }
        d.skin = s.id;
        this.applySkin();
      }
      this.save.write();
      this.renderHangar();
      this.refreshMenu();
    }
    applySkin() {
      this.renderer.skin = SKINS.find((s) => s.id === this.save.data.skin) || SKINS[0];
    }
    // ---------- achievements ----------
    renderAch() {
      const got = this.save.data.ach;
      $("achTotal").textContent = `${got.length} of ${ACHIEVEMENTS.length} unlocked`;
      $("achList").innerHTML = ACHIEVEMENTS.map((a) => `<li class="${got.includes(a.id) ? "done" : ""}">
      <span class="medal"></span><div><b>${a.name}</b><p>${a.desc}</p></div><small><span class="coin"></span>${a.reward}</small></li>`).join("");
    }
  };

  // src/main.ts
  var save = new Save();
  var sfx = new Sfx();
  var ui = new UI(save, sfx);
  var game = new Game(save, sfx, ui.hooks);
  var stage = document.getElementById("stage");
  var renderer = new Renderer(document.getElementById("c"), game);
  ui.attach(game, renderer);
  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, .screen.open")) return;
    if (ui.canLaunch) {
      e.preventDefault();
      sfx.init();
      game.launch();
    }
  });
  addEventListener("keydown", (e) => {
    if ((e.code === "Space" || e.code === "ArrowUp") && ui.canLaunch) {
      e.preventDefault();
      game.launch();
    } else if (e.code === "KeyP" || e.code === "Escape") {
      ui.togglePause();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && game.state === "play") ui.togglePause();
  });
  if (location.search.includes("debug")) window.orbitHop = game;
  var last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1e3, 0.033);
    last = now;
    game.update(dt);
    renderer.draw(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
