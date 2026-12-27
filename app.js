(() => {
  const el = id => document.getElementById(id);
  const STORAGE_KEY = 'math-engineering-progress-v1';

  const defaultState = {
    theme: 'light',
    sound: true,
    bestScore: 0,
    answers: {},
    mistakes: [],
    checks: {}
  };

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultState };
      return { ...defaultState, ...JSON.parse(raw) };
    } catch {
      return { ...defaultState };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore quota errors */
    }
  }

  /* ---------- Audio Player (Real Neural MP3) ---------- */
  let audioCtx = null;
  let currentAudio = null;
  let currentAudioBtn = null;

  function playTone(freq = 520, duration = 0.08, type = 'sine') {
    if (!state.sound) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      /* ignore audio block */
    }
  }

  function stopVoice() {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      currentAudio = null;
    }
    if (currentAudioBtn) {
      currentAudioBtn.classList.remove('is-playing');
      currentAudioBtn = null;
    }
  }

  function playVoice(src, btn) {
    if (!state.sound || !src) return;
    const sameBtn = currentAudioBtn === btn && currentAudio && !currentAudio.paused;
    stopVoice();
    if (sameBtn) return;
    const audio = new Audio(src);
    currentAudio = audio;
    currentAudioBtn = btn || null;
    if (btn) btn.classList.add('is-playing');
    audio.addEventListener('ended', stopVoice);
    audio.addEventListener('error', stopVoice);
    audio.play().catch(() => stopVoice());
  }

  /* ---------- Theme & Sound Toggles ---------- */
  const themeBtn = document.getElementById('themeToggle');
  const soundBtn = document.getElementById('soundToggle');

  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    themeBtn.textContent = t === 'dark' ? '☀️' : '🌙';
  }

  function applySoundUI() {
    soundBtn.textContent = state.sound ? '🔊' : '🔇';
  }

  applyTheme(state.theme);
  applySoundUI();

  themeBtn.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme(state.theme);
    saveState();
    playTone(620, 0.06);
    renderWorkSandbox();
    renderPoolSandbox();
  });

  soundBtn.addEventListener('click', () => {
    state.sound = !state.sound;
    if (!state.sound) stopVoice();
    applySoundUI();
    saveState();
    if (state.sound) playTone(560, 0.07);
  });

  document.querySelectorAll('.speak-btn').forEach(btn => {
    btn.addEventListener('click', () => playVoice(btn.dataset.audio || '', btn));
  });

  /* ---------- Scroll Progress & Nav ---------- */
  const progressFill = document.getElementById('scrollProgress');
  const navLinks = Array.from(document.querySelectorAll('.step-nav a'));
  const sections = navLinks.map(a => document.querySelector(a.getAttribute('href')));

  function onScroll() {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    const pct = h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0;
    progressFill.style.width = `${pct}%`;

    let current = 'intro';
    for (const sec of sections) {
      if (sec && window.scrollY >= sec.offsetTop - 160) current = sec.id;
    }
    navLinks.forEach(a => a.classList.toggle('active', a.dataset.section === current));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Intro Unit Demo ---------- */
  const unitBoard = document.getElementById('unitDemoBoard');
  const unitButtons = document.querySelectorAll('.unit-switcher .pill');

  function fmt(n) {
    return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.00$/, '');
  }

  function renderUnitDemo(total) {
    const ea = total / 6;
    const eb = total / 3;
    const sum = ea + eb;
    const days = total / sum;
    const u = total === 1 ? '' : ' km';
    unitBoard.innerHTML = `
      <div class="unit-stat"><small>甲效率 (${total}÷6)</small><strong>${total === 1 ? '1/6' : fmt(ea) + u + '/天'}</strong></div>
      <div class="unit-stat"><small>乙效率 (${total}÷3)</small><strong>${total === 1 ? '1/3' : fmt(eb) + u + '/天'}</strong></div>
      <div class="unit-stat result"><small>合作天数</small><strong>${fmt(days)} 天</strong></div>
    `;
  }

  unitButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      unitButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderUnitDemo(Number(btn.dataset.total));
      playTone(540, 0.06);
    });
  });
  renderUnitDemo(1);

  /* ---------- Math Helpers ---------- */
  function gcd(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b) { [a, b] = [b, a % b]; }
    return a || 1;
  }

  function lcm(a, b) {
    return Math.abs(Math.round(a * b)) / gcd(a, b);
  }

  function fracStr(num, den) {
    const g = gcd(num, den);
    return `${num / g}/${den / g}`;
  }

  /* ---------- Lesson 1: Formula Triangle ---------- */
  const triMap = {
    W: '盖住 W → <strong>W = E × T</strong>（工作总量 = 工作效率 × 时间）',
    E: '盖住 E → <strong>E = W ÷ T</strong>（工作效率 = 总量 ÷ 时间；总量=1 时即 1/T）',
    T: '盖住 T → <strong>T = W ÷ E</strong>（工作时间 = 总量 ÷ 效率）'
  };
  document.querySelectorAll('#formulaTri .tri-hit').forEach(g => {
    g.addEventListener('click', () => {
      el('triFormulaOut').innerHTML = triMap[g.dataset.tri];
      playTone(620, 0.05);
    });
  });

  /* ---------- Lesson 2: Warmup Drills ---------- */
  const warmups = [
    { q: '1. 甲单独修完一条路需要 8 天，他每天修这条路的几分之几？', a: '答案：<strong>1/8</strong>。把整条路看成单位“1”，每天完成 1 ÷ 8 = 1/8。' },
    { q: '2. 乙每小时能打完一份稿件的 1/5，单独打完这份稿件要几小时？', a: '答案：<strong>5 小时</strong>。时间 = 总量 ÷ 效率 = 1 ÷ (1/5) = 5 小时。' },
    { q: '3. 甲 6 天完工、乙 3 天完工，两人合作 1 天能完成总量的几分之几？', a: '答案：<strong>1/2</strong>。效率和 = 1/6 + 1/3 = 1/6 + 2/6 = 3/6 = 1/2。' }
  ];
  el('warmupGrid').innerHTML = warmups.map((w, i) => `
    <div class="warmup-item">
      <p>${w.q}</p>
      <button type="button" class="btn btn-ghost btn-sm" data-wi="${i}">看答案与解析</button>
      <div class="warmup-ans" id="wa-${i}" hidden>${w.a}</div>
    </div>
  `).join('');
  el('warmupGrid').querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      const box = el(`wa-${btn.dataset.wi}`);
      box.hidden = !box.hidden;
      btn.textContent = box.hidden ? '看答案与解析' : '收起答案';
      playTone(540, 0.05);
    });
  });

  /* ---------- Lesson 3: 6 Classic Worked Examples ---------- */
  const workedExamples = [
    {
      tab: '例1 基础合作',
      title: '例题 1（基础合作型）',
      problem: '修一条公路，甲队单独修需要 6 天完成，乙队单独修需要 12 天完成。两队合作，几天可以修完？',
      steps: [
        '<strong>审题设总量：</strong>题目没给公路有多长，统一把整条路设为单位 <code>1</code>。',
        '<strong>分别写效率：</strong>甲每天修 <code>1/6</code>，乙每天修 <code>1/12</code>。',
        '<strong>算合作效率：</strong>两队一起干，每天完成 <code>1/6 + 1/12 = 2/12 + 1/12 = 3/12 = 1/4</code>。',
        '<strong>求总时间：</strong><code>T = W ÷ E = 1 ÷ (1/4) = 4</code>（天）。答：两队合作 <strong>4 天</strong>修完。'
      ],
      trap: '易错提醒：绝对不能把天数相加（6 + 12 = 18），人越多应该越快，相加的是<strong>效率</strong>！',
      pq: '举一反三：甲独做 4 天完成，乙独做 12 天完成，合作几天完成？',
      popts: ['3 天', '4 天', '8 天', '16 天'],
      pans: 0,
      pexp: '效率和 = 1/4 + 1/12 = 4/12 = 1/3，合作需要 1 ÷ (1/3) = 3 天。'
    },
    {
      tab: '例2 先做后合',
      title: '例题 2（先做后合型）',
      problem: '一项工程，甲独做 12 天完成，乙独做 18 天完成。甲先做 2 天，然后甲乙合作，还要几天完成？',
      steps: [
        '<strong>设总量并算效率：</strong>设总量为单位 <code>1</code>，甲效率 <code>1/12</code>，乙效率 <code>1/18</code>。',
        '<strong>先扣掉甲已完成的部分：</strong>甲 2 天完成 <code>2 × 1/12 = 1/6</code>，剩余工作量 = <code>1 − 1/6 = 5/6</code>。',
        '<strong>再算合作效率：</strong><code>1/12 + 1/18 = 3/36 + 2/36 = 5/36</code>。',
        '<strong>剩余 ÷ 合作效率：</strong><code>(5/6) ÷ (5/36) = (5/6) × (36/5) = 6</code>（天）。答：还要 <strong>6 天</strong>完成。'
      ],
      trap: '易错提醒：看清题目问的是“<strong>还要</strong>几天”（6 天）还是“<strong>一共</strong>用了几天”（2 + 6 = 8 天）！',
      pq: '举一反三：甲 10 天、乙 15 天，甲先做 4 天后甲乙合作，还要几天？',
      popts: ['3 天', '3.6 天', '4 天', '6 天'],
      pans: 1,
      pexp: '剩 1 − 4/10 = 3/5；合作效率 1/10 + 1/15 = 1/6；还要 (3/5) ÷ (1/6) = 18/5 = 3.6 天。'
    },
    {
      tab: '例3 中途请假',
      title: '例题 3（中途请假 / 退出型）',
      problem: '甲独做 10 天完成，乙独做 15 天完成。两人合作期间，甲请假 2 天（乙一直没歇），完成任务一共用了几天？',
      steps: [
        '<strong>画时间线找各自干了几天：</strong>设一共用了 <code>x</code> 天，那么乙干满 <code>x</code> 天，甲只干了 <code>(x − 2)</code> 天。',
        '<strong>按“甲工作量 + 乙工作量 = 1”列方程：</strong><code>(x − 2)/10 + x/15 = 1</code>。',
        '<strong>去分母（两边同乘 LCM=30）：</strong><code>3(x − 2) + 2x = 30</code> → <code>5x − 6 = 30</code> → <code>5x = 36</code>。',
        '<strong>求解并检验：</strong><code>x = 7.2</code>（天）。检验：甲干 5.2 天做 0.52，乙干 7.2 天做 0.48，合计刚好 = 1！'
      ],
      trap: '巧解思路（补缺法）：甲请假 2 天相当于少干了 <code>2/10</code>，把它补回到总量变成 <code>1 + 2/10 = 1.2</code>，再除以合作效率 <code>1/6</code>，直接得 <code>7.2</code> 天！',
      pq: '举一反三：甲 6 天、乙 12 天，合作中乙请假 3 天，一共用了几天？',
      popts: ['4 天', '4.5 天', '5 天', '6 天'],
      pans: 2,
      pexp: '补缺法：(1 + 3/12) ÷ (1/6 + 1/12) = (5/4) ÷ (1/4) = 5 天。'
    },
    {
      tab: '例4 交替轮流',
      title: '例题 4（按周期交替施工型）',
      problem: '一项工作，甲独做 8 小时完成，乙独做 12 小时完成。如果按“甲做 1 小时、乙做 1 小时”的顺序轮流做，一共要几小时？',
      steps: [
        '<strong>最小公倍数设整数总量（防通分出错）：</strong>取 8 和 12 的 LCM = <code>24</code> 份。则甲每小时 <code>3</code> 份，乙每小时 <code>2</code> 份。',
        '<strong>算 1 个周期的工作量：</strong>每 2 小时（甲 1h + 乙 1h）完成 <code>3 + 2 = 5</code> 份。',
        '<strong>走完整数个周期：</strong><code>24 ÷ 5 = 4</code> 个周期……余 <code>4</code> 份。4 个周期 = <code>4 × 2 = 8</code> 小时，还剩 <code>4</code> 份。',
        '<strong>按顺序收尾：</strong>第 9 小时轮到甲，甲 1 小时做 <code>3</code> 份，还剩 <code>1</code> 份；接下来乙只需 <code>1 ÷ 2 = 0.5</code> 小时。合计 <code>8 + 1 + 0.5 = 9.5</code> 小时！'
      ],
      trap: '易错提醒：绝对不能直接 <code>24 ÷ 5 × 2 = 9.6</code> 小时！因为最后剩的活按先后顺序收尾，不是两人平均干的！',
      pq: '举一反三：甲 6h、乙 12h 轮流各做 1h，一共需要几小时？',
      popts: ['7.5 小时', '8 小时', '8.5 小时', '9 小时'],
      pans: 1,
      pexp: 'LCM=12：甲 2 份/h，乙 1 份/h，每 2h 做 3 份。12 ÷ 3 = 4 个完整周期，刚好 4 × 2 = 8 小时完工！'
    },
    {
      tab: '例5 进排水',
      title: '例题 5（进排水反向抵消型）',
      problem: '一个水池，单开进水管 4 小时注满，单开出水管 6 小时放空。如果同时打开进水管和出水管，空池几小时能注满？',
      steps: [
        '<strong>区分正负效率：</strong>把满池水量设为 <code>1</code>，进水效率为 <code>+1/4</code>，排水效率为 <code>−1/6</code>。',
        '<strong>检查净效率是否为正：</strong><code>1/4 − 1/6 = 3/12 − 2/12 = 1/12 &gt; 0</code>（可以注满！）。',
        '<strong>求注满时间：</strong><code>T = 1 ÷ (1/12) = 12</code>（小时）。答：同时开 <strong>12 小时</strong>注满。'
      ],
      trap: '易错提醒：如果题目把数字反过来（进水 6h、排水 4h），净效率为负，答案是“<strong>永远注不满</strong>”！',
      pq: '举一反三：进水管 3 小时注满，出水管 6 小时放空，同时打开空池几小时注满？',
      popts: ['2 小时', '4.5 小时', '6 小时', '9 小时'],
      pans: 2,
      pexp: '净效率 = 1/3 − 1/6 = 1/6，故需要 6 小时。'
    },
    {
      tab: '例6 两两合作',
      title: '例题 6（两两合作 · 压轴母题）',
      problem: '甲乙合作 6 天完成，乙丙合作 10 天完成，甲丙合作 15 天完成。现在甲、乙、丙三人同时合作，需要几天完成？',
      steps: [
        '<strong>写出三组两两效率和：</strong>甲+乙 = <code>1/6</code>，乙+丙 = <code>1/10</code>，甲+丙 = <code>1/15</code>。',
        '<strong>整体打包相加：</strong><code>(甲+乙) + (乙+丙) + (甲+丙) = 2(甲+乙+丙)</code>，右边 = <code>1/6 + 1/10 + 1/15 = (5+3+2)/30 = 10/30 = 1/3</code>。',
        '<strong>除以 2 得三人效率和：</strong><code>甲+乙+丙 = (1/3) ÷ 2 = 1/6</code>。',
        '<strong>求三人合作时间：</strong><code>1 ÷ (1/6) = 6</code>（天）。答：三人合作 <strong>6 天</strong>完成！'
      ],
      trap: '技巧点拨：根本不用单独把甲、乙、丙各自效率求出来，<strong>整体打包除以 2</strong> 是初中压轴题最经典的高手思维！',
      pq: '举一反三：甲乙 4 天、乙丙 6 天、甲丙 12 天，三人合作几天完成？',
      popts: ['2 天', '3 天', '4 天', '6 天'],
      pans: 2,
      pexp: '2(甲+乙+丙) = 1/4 + 1/6 + 1/12 = (3+2+1)/12 = 1/2 → 三人效率和 = 1/4 → 需 4 天。'
    }
  ];

  let exIdx = 0;
  function renderExamples() {
    el('exampleTabs').innerHTML = workedExamples.map((e, i) => `
      <button type="button" class="pill ${i === exIdx ? 'active' : ''}" data-ei="${i}">${e.tab}</button>
    `).join('');
    el('exampleTabs').querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => {
        exIdx = Number(b.dataset.ei);
        playTone(580, 0.05);
        renderExamples();
      });
    });

    const ex = workedExamples[exIdx];
    el('exampleBody').innerHTML = `
      <div class="ex-problem"><strong>${ex.title}</strong>${ex.problem}</div>
      <div class="ex-board">
        <h4>老师黑板分步板书</h4>
        <ol class="ex-steps">${ex.steps.map(s => `<li>${s}</li>`).join('')}</ol>
      </div>
      <div class="ex-trap">${ex.trap}</div>
      <div class="ex-practice">
        <h4>动手检验 · 举一反三</h4>
        <div>${ex.pq}</div>
        <div class="ex-opts">${ex.popts.map((o, idx) => `<button type="button" class="ex-opt-btn" data-pi="${idx}">${String.fromCharCode(65 + idx)}. ${o}</button>`).join('')}</div>
        <div class="ex-pf" id="exPf"></div>
      </div>
    `;

    el('exampleBody').querySelectorAll('.ex-opt-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const pi = Number(btn.dataset.pi);
        el('exampleBody').querySelectorAll('.ex-opt-btn').forEach((x, idx) => {
          x.classList.remove('correct', 'wrong');
          if (idx === ex.pans) x.classList.add('correct');
          else if (idx === pi) x.classList.add('wrong');
        });
        const pf = el('exPf');
        pf.style.color = pi === ex.pans ? 'var(--success)' : 'var(--danger)';
        pf.textContent = `${pi === ex.pans ? '太棒了，完全掌握！' : '差一点，看解析：'}${ex.pexp}`;
        playTone(pi === ex.pans ? 720 : 280, 0.09);
      });
    });
  }
  renderExamples();

  /* ---------- Sandbox A: Construction Simulator ---------- */
  const daysAEl = el('daysA');
  const daysBEl = el('daysB');
  const daysCEl = el('daysC');
  const enableCEl = el('enableC');
  const workModeEl = el('workMode');
  const leadDaysEl = el('leadDays');
  const leadDaysWrap = el('leadDaysWrap');
  const simSpeedEl = el('simSpeed');
  const simScrubEl = el('simScrub');
  const pauseAtTurnEl = el('pauseAtTurn');

  let simTime = 0;
  let simRaf = null;
  let lastTs = null;
  let turnPaused = false;

  function stopSim() {
    if (simRaf !== null) {
      cancelAnimationFrame(simRaf);
      simRaf = null;
    }
    lastTs = null;
  }

  function getSimParams() {
    const a = Number(daysAEl.value);
    const b = Number(daysBEl.value);
    const useC = enableCEl.checked;
    const c = Number(daysCEl.value);
    const mode = workModeEl.value;
    const maxLead = Math.max(0, a - 1);
    leadDaysEl.max = String(maxLead);
    if (Number(leadDaysEl.value) > maxLead) leadDaysEl.value = String(maxLead);
    const lead = Number(leadDaysEl.value);
    const ea = 1 / a;
    const eb = 1 / b;
    const ec = useC ? 1 / c : 0;
    const eSum = ea + eb + ec;

    let totalDays = 1 / eSum;
    if (mode === 'leadThenTogether') {
      const doneLead = lead * ea;
      const rem = Math.max(0, 1 - doneLead);
      totalDays = lead + rem / eSum;
    } else if (mode === 'alternate') {
      // Simulate day-by-day exact completion
      let t = 0;
      let w = 0;
      const order = useC ? [ea, eb, ec] : [ea, eb];
      let idx = 0;
      while (w < 1 - 1e-9 && t < 200) {
        const rate = order[idx % order.length];
        if (w + rate >= 1 - 1e-9) {
          t += (1 - w) / rate;
          w = 1;
        } else {
          t += 1;
          w += rate;
        }
        idx++;
      }
      totalDays = t;
    }

    return { a, b, c, useC, mode, lead, ea, eb, ec, eSum, totalDays };
  }

  function evalProgressAt(t, p) {
    let wa = 0, wb = 0, wc = 0;
    if (p.mode === 'together') {
      const tt = Math.min(t, p.totalDays);
      wa = tt * p.ea;
      wb = tt * p.eb;
      wc = tt * p.ec;
    } else if (p.mode === 'leadThenTogether') {
      const tt = Math.min(t, p.totalDays);
      if (tt <= p.lead) {
        wa = tt * p.ea;
      } else {
        const rest = tt - p.lead;
        wa = p.lead * p.ea + rest * p.ea;
        wb = rest * p.eb;
        wc = rest * p.ec;
      }
    } else {
      const rates = p.useC ? [p.ea, p.eb, p.ec] : [p.ea, p.eb];
      let remT = Math.min(t, p.totalDays);
      let idx = 0;
      let totalW = 0;
      while (remT > 1e-9 && totalW < 1 - 1e-9) {
        const dt = Math.min(1, remT);
        const r = rates[idx % rates.length];
        const add = Math.min(r * dt, 1 - totalW);
        if (idx % rates.length === 0) wa += add;
        else if (idx % rates.length === 1) wb += add;
        else wc += add;
        totalW += add;
        remT -= dt;
        idx++;
      }
    }
    return { wa, wb, wc, total: Math.min(1, wa + wb + wc) };
  }

  function getColors() {
    const cs = getComputedStyle(document.documentElement);
    return {
      text: cs.getPropertyValue('--text').trim(),
      muted: cs.getPropertyValue('--muted').trim(),
      border: cs.getPropertyValue('--border').trim(),
      surface: cs.getPropertyValue('--surface').trim(),
      a: cs.getPropertyValue('--team-a').trim(),
      b: cs.getPropertyValue('--team-b').trim(),
      c: cs.getPropertyValue('--team-c').trim(),
      primary: cs.getPropertyValue('--primary').trim(),
      success: cs.getPropertyValue('--success').trim(),
      danger: cs.getPropertyValue('--danger').trim()
    };
  }

  function renderWorkSandbox() {
    const p = getSimParams();
    daysCEl.disabled = !p.useC;
    leadDaysWrap.hidden = p.mode !== 'leadThenTogether';

    el('daysAVal').textContent = p.a;
    el('daysBVal').textContent = p.b;
    el('daysCVal').textContent = p.c;
    el('leadDaysVal').textContent = p.lead;
    el('effAVal').textContent = `(1/${p.a} 天⁻¹)`;
    el('effBVal').textContent = `(1/${p.b} 天⁻¹)`;

    const L = p.useC ? lcm(lcm(p.a, p.b), p.c) : lcm(p.a, p.b);
    const numSum = L / p.a + L / p.b + (p.useC ? L / p.c : 0);

    simTime = Math.min(simTime, p.totalDays);
    const cur = evalProgressAt(simTime, p);

    el('kpiTime').textContent = `${simTime.toFixed(2)} 天`;
    el('kpiWork').textContent = `${(cur.total * 100).toFixed(1)}%`;
    el('kpiTotalDays').textContent = `${p.totalDays.toFixed(2)} 天`;
    el('kpiEff').textContent = p.mode === 'alternate'
      ? `轮流平均 ${(1 / p.totalDays).toFixed(2)}/天`
      : `${fracStr(numSum, L)} 天⁻¹`;

    const col = getColors();
    simScrubEl.max = p.totalDays.toFixed(2);
    simScrubEl.value = simTime.toFixed(2);
    el('simScrubLabel').textContent = `${simTime.toFixed(2)} / ${p.totalDays.toFixed(2)} 天`;

    renderGantt(p, col);
    renderWorkCurve(p, col);
    renderAreaGrid(p, L, col);
    renderSegmentBar(p, cur, col);
    renderEquation(p, L, numSum);
    renderSimCaption(p, cur, L, numSum);
  }

  function renderSimCaption(p, cur, L, numSum) {
    const cap = el('simCaption');
    const dayNow = Math.floor(simTime + 1e-6);
    if (simTime < 0.02) {
      cap.textContent = '准备开工！点击“播放”慢速观看（约 3 秒 = 1 工程天），或点“+1天”逐天拆解。';
      return;
    }
    if (cur.total >= 0.999) {
      cap.textContent = `全部完工！共耗时 ${p.totalDays.toFixed(2)} 天。对照下方方程：各队完成的份额加起来刚好 = 单位 1！`;
      return;
    }
    if (p.mode === 'leadThenTogether') {
      if (simTime < p.lead - 0.02) {
        cap.textContent = `阶段 1（甲先干）：第 ${simTime.toFixed(1)} 天，只有甲在施工，已完成 ${(cur.wa * 100).toFixed(1)}%，还剩 ${((1 - cur.total) * 100).toFixed(1)}%。`;
      } else if (Math.abs(simTime - p.lead) < 0.06) {
        cap.textContent = `关键转折！甲先干完 ${(p.lead / p.a * 100).toFixed(1)}%，乙队正式进场，综合效率跃升到 ${fracStr(numSum, L)} / 天！`;
      } else {
        cap.textContent = `阶段 2（合作追赶）：甲完成 ${(cur.wa * 100).toFixed(1)}%，乙完成 ${(cur.wb * 100).toFixed(1)}%，累计 ${(cur.total * 100).toFixed(1)}%。`;
      }
      return;
    }
    if (p.mode === 'alternate') {
      const rates = p.useC ? ['甲队', '乙队', '丙队'] : ['甲队', '乙队'];
      const who = rates[dayNow % rates.length];
      cap.textContent = `交替施工第 ${dayNow + 1} 天：今天由【${who}】独自施工！当前累计完成 ${(cur.total * 100).toFixed(1)}%。`;
      return;
    }
    cap.textContent = `合作第 ${simTime.toFixed(1)} 天：甲完成 ${(cur.wa * 100).toFixed(1)}%、乙完成 ${(cur.wb * 100).toFixed(1)}%${p.useC ? `、丙完成 ${(cur.wc * 100).toFixed(1)}%` : ''}，合计 ${(cur.total * 100).toFixed(1)}%。`;
  }

  function renderGantt(p, col) {
    const svg = el('ganttSvg');
    const W = 560;
    const left = 58;
    const right = 24;
    const barW = W - left - right;
    const maxT = Math.max(p.totalDays, 1);

    const rows = [
      { label: '甲队', color: col.a, y: 26 },
      { label: '乙队', color: col.b, y: 68 }
    ];
    if (p.useC) rows.push({ label: '丙队', color: col.c, y: 110 });

    let parts = [];
    // grid ticks
    const step = maxT <= 6 ? 1 : Math.ceil(maxT / 6);
    for (let t = 0; t <= Math.ceil(maxT); t += step) {
      const x = left + (Math.min(t, maxT) / maxT) * barW;
      parts.push(`<line x1="${x}" y1="16" x2="${x}" y2="146" stroke="${col.border}" stroke-dasharray="3,3"/>`);
      parts.push(`<text x="${x}" y="164" fill="${col.muted}" font-size="11" text-anchor="middle">${t}天</text>`);
    }

    rows.forEach(r => {
      parts.push(`<text x="12" y="${r.y + 18}" fill="${col.text}" font-size="13" font-weight="700">${r.label}</text>`);
      parts.push(`<rect x="${left}" y="${r.y}" width="${barW}" height="26" rx="7" fill="${col.border}" opacity="0.35"/>`);
    });

    // active segments up to simTime
    if (p.mode === 'together') {
      const xEnd = left + (Math.min(simTime, p.totalDays) / maxT) * barW;
      rows.forEach(r => {
        parts.push(`<rect x="${left}" y="${r.y}" width="${Math.max(0, xEnd - left)}" height="26" rx="7" fill="${r.color}" opacity="0.9"/>`);
      });
    } else if (p.mode === 'leadThenTogether') {
      const curT = Math.min(simTime, p.totalDays);
      const leadX = left + (Math.min(curT, p.lead) / maxT) * barW;
      parts.push(`<rect x="${left}" y="${rows[0].y}" width="${Math.max(0, leadX - left)}" height="26" rx="7" fill="${col.a}"/>`);
      if (curT > p.lead) {
        const sX = left + (p.lead / maxT) * barW;
        const eX = left + (curT / maxT) * barW;
        rows.forEach(r => {
          parts.push(`<rect x="${sX}" y="${r.y}" width="${Math.max(0, eX - sX)}" height="26" rx="4" fill="${r.color}" opacity="0.9"/>`);
        });
      }
    } else {
      const n = p.useC ? 3 : 2;
      let t = 0, idx = 0;
      while (t < simTime - 1e-6 && t < p.totalDays) {
        const dt = Math.min(1, simTime - t, p.totalDays - t);
        const r = rows[idx % n];
        const sx = left + (t / maxT) * barW;
        const sw = Math.max(0, (dt / maxT) * barW);
        parts.push(`<rect x="${sx}" y="${r.y}" width="${sw}" height="26" rx="4" fill="${r.color}" opacity="0.92"/>`);
        t += dt;
        idx++;
      }
    }

    // Playhead
    const px = left + (simTime / maxT) * barW;
    parts.push(`<line x1="${px}" y1="14" x2="${px}" y2="148" stroke="${col.danger}" stroke-width="2"/>`);
    parts.push(`<circle cx="${px}" cy="14" r="4" fill="${col.danger}"/>`);

    svg.innerHTML = parts.join('');
  }

  function renderWorkCurve(p, col) {
    const canvas = el('workCanvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const pad = { l: 46, r: 22, t: 18, b: 32 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;

    // Grid
    ctx.strokeStyle = col.border;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    [0.25, 0.5, 0.75, 1].forEach(v => {
      const y = pad.t + ph * (1 - v);
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(W - pad.r, y);
      ctx.stroke();
      ctx.fillStyle = col.muted;
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(v === 1 ? '1.0' : v.toFixed(2), pad.l - 6, y + 4);
    });
    ctx.setLineDash([]);

    // Axes
    ctx.strokeStyle = col.muted;
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t);
    ctx.lineTo(pad.l, H - pad.b);
    ctx.lineTo(W - pad.r, H - pad.b);
    ctx.stroke();

    // Target line W=1
    ctx.strokeStyle = col.success;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t);
    ctx.lineTo(W - pad.r, pad.t);
    ctx.stroke();
    ctx.setLineDash([]);

    // Full preview curve (light)
    const maxT = Math.max(p.totalDays * 1.08, 1);
    const steps = 120;
    ctx.strokeStyle = col.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * p.totalDays;
      const w = evalProgressAt(t, p).total;
      const x = pad.l + (t / maxT) * pw;
      const y = pad.t + ph * (1 - w);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Active curve up to simTime
    ctx.strokeStyle = col.primary;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * simTime;
      const w = evalProgressAt(t, p).total;
      const x = pad.l + (t / maxT) * pw;
      const y = pad.t + ph * (1 - w);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Current dot
    const curW = evalProgressAt(simTime, p).total;
    const cx = pad.l + (simTime / maxT) * pw;
    const cy = pad.t + ph * (1 - curW);
    ctx.fillStyle = col.primary;
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();

    // Finish marker
    const fx = pad.l + (p.totalDays / maxT) * pw;
    ctx.fillStyle = col.success;
    ctx.beginPath();
    ctx.arc(fx, pad.t, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '11px Noto Sans SC, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`完工 ${p.totalDays.toFixed(2)}天`, Math.min(W - pad.r, fx + 8), pad.t + 16);

    // X label
    ctx.fillStyle = col.muted;
    ctx.textAlign = 'center';
    ctx.fillText('时间 t (天)', pad.l + pw / 2, H - 8);
  }

  function renderAreaGrid(p, L, col) {
    const svg = el('areaSvg');
    const finalP = evalProgressAt(p.totalDays, p);
    // Cap visual tiles at 60 for crispness
    const showL = L <= 60 ? L : 36;
    const cols = Math.min(12, Math.max(6, Math.ceil(Math.sqrt(showL * 2.4))));
    const rows = Math.ceil(showL / cols);
    const padX = 18, padY = 14;
    const cellW = (560 - padX * 2) / cols;
    const cellH = (112) / rows;

    const aTiles = Math.round(finalP.wa * showL);
    const bTiles = Math.round(finalP.wb * showL);
    const cur = evalProgressAt(simTime, p);
    const doneNow = Math.round(cur.total * showL);

    let html = [];
    for (let i = 0; i < showL; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      let fill = col.border;
      if (i < aTiles) fill = col.a;
      else if (i < aTiles + bTiles) fill = col.b;
      else fill = p.useC ? col.c : col.b;
      const op = i < doneNow ? 0.92 : 0.22;
      html.push(`<rect x="${padX + c * cellW + 1.5}" y="${padY + r * cellH + 1.5}" width="${Math.max(2, cellW - 3)}" height="${Math.max(2, cellH - 3)}" rx="3" fill="${fill}" opacity="${op}"/>`);
    }
    svg.innerHTML = html.join('');
    el('areaLegend').textContent = L <= 60
      ? `通分最小公倍数 LCM = ${L}：甲每日 ${L / p.a} 格，乙每日 ${L / p.b} 格${p.useC ? `，丙每日 ${L / p.c} 格` : ''}。亮起格子 = 当前已完成进度。`
      : `LCM 较大(${L})，已等比缩放为 ${showL} 格展示各队最终贡献面积占比。`;
  }

  function renderSegmentBar(p, cur, col) {
    const svg = el('segmentSvg');
    const x0 = 24, w = 512, y = 44, h = 42;
    const waW = cur.wa * w;
    const wbW = cur.wb * w;
    const wcW = cur.wc * w;
    svg.innerHTML = `
      <rect x="${x0}" y="${y}" width="${w}" height="${h}" rx="10" fill="${col.border}" opacity="0.35"/>
      <rect x="${x0}" y="${y}" width="${waW}" height="${h}" rx="6" fill="${col.a}"/>
      <rect x="${x0 + waW}" y="${y}" width="${wbW}" height="${h}" rx="4" fill="${col.b}"/>
      ${p.useC ? `<rect x="${x0 + waW + wbW}" y="${y}" width="${wcW}" height="${h}" rx="4" fill="${col.c}"/>` : ''}
      <line x1="${x0}" y1="${y - 16}" x2="${x0 + w}" y2="${y - 16}" stroke="${col.muted}" stroke-width="1.5"/>
      <line x1="${x0}" y1="${y - 22}" x2="${x0}" y2="${y - 10}" stroke="${col.muted}" stroke-width="1.5"/>
      <line x1="${x0 + w}" y1="${y - 22}" x2="${x0 + w}" y2="${y - 10}" stroke="${col.muted}" stroke-width="1.5"/>
      <text x="${x0 + w / 2}" y="${y - 22}" text-anchor="middle" fill="${col.text}" font-size="13" font-weight="700">整项工程 = 单位 1</text>
      <text x="${x0}" y="${y + h + 24}" fill="${col.a}" font-size="12" font-weight="600">甲完成 ${(cur.wa * 100).toFixed(1)}%</text>
      <text x="${x0 + w / 2}" y="${y + h + 24}" text-anchor="middle" fill="${col.b}" font-size="12" font-weight="600">乙完成 ${(cur.wb * 100).toFixed(1)}%</text>
      ${p.useC ? `<text x="${x0 + w}" y="${y + h + 24}" text-anchor="end" fill="${col.c}" font-size="12" font-weight="600">丙完成 ${(cur.wc * 100).toFixed(1)}%</text>` : `<text x="${x0 + w}" y="${y + h + 24}" text-anchor="end" fill="${col.muted}" font-size="12">剩余 ${((1 - cur.total) * 100).toFixed(1)}%</text>`}
    `;
    el('segmentCaption').textContent = `等量关系：甲的工作量 + 乙的工作量${p.useC ? ' + 丙的工作量' : ''} = 1。`;
  }

  function renderEquation(p, L, numSum) {
    const eStr = `1/${p.a} + 1/${p.b}${p.useC ? ` + 1/${p.c}` : ''}`;
    const eq = el('liveEquation');
    const s1Active = simTime > 0.01 && (p.mode !== 'leadThenTogether' || simTime <= p.lead + 0.02);
    const s2Active = simTime > 0.01 && (p.mode === 'leadThenTogether' ? simTime > p.lead + 0.02 : simTime >= p.totalDays * 0.5);
    if (p.mode === 'together') {
      eq.innerHTML = `
        <div class="eq-step ${s1Active && !s2Active ? 'active' : ''}">1) 设总工作量为 1，效率之和 = ${eStr} = (${L / p.a} + ${L / p.b}${p.useC ? ` + ${L / p.c}` : ''}) / ${L} = <strong>${fracStr(numSum, L)}</strong></div>
        <div class="eq-step ${s2Active ? 'active' : ''}">2) 合作完工时间 T = 1 ÷ (${fracStr(numSum, L)}) = <strong>${L}/${numSum} ≈ ${p.totalDays.toFixed(2)} 天</strong></div>
      `;
    } else if (p.mode === 'leadThenTogether') {
      const done = p.lead / p.a;
      const rem = Math.max(0, 1 - done);
      const tRest = rem / p.eSum;
      eq.innerHTML = `
        <div class="eq-step ${s1Active ? 'active' : ''}">1) 甲先干 ${p.lead} 天完成：${p.lead}/${p.a} = ${(done * 100).toFixed(1)}%，剩余 = 1 − ${p.lead}/${p.a} = <strong>${(rem * 100).toFixed(1)}%</strong></div>
        <div class="eq-step ${s2Active ? 'active' : ''}">2) 合作还需时间 = (${rem.toFixed(3)}) ÷ (${fracStr(numSum, L)}) = <strong>${tRest.toFixed(2)} 天</strong>，总工期 = ${p.lead} + ${tRest.toFixed(2)} = <strong>${p.totalDays.toFixed(2)} 天</strong></div>
      `;
    } else {
      const cycleLen = p.useC ? 3 : 2;
      const fullCycles = Math.floor((1 - 1e-9) / p.eSum);
      const afterFull = fullCycles * p.eSum;
      eq.innerHTML = `
        <div class="eq-step ${simTime < fullCycles * cycleLen ? 'active' : ''}">1) 每 ${cycleLen} 天为一个循环周期，完成工作量 = ${eStr} = <strong>${fracStr(numSum, L)}</strong></div>
        <div class="eq-step ${simTime >= fullCycles * cycleLen ? 'active' : ''}">2) 先走完 <strong>${fullCycles}</strong> 个完整周期（${fullCycles * cycleLen} 天），完成 ${(afterFull * 100).toFixed(1)}%，剩余部分按顺序收尾，总计 <strong>${p.totalDays.toFixed(2)} 天</strong></div>
      `;
    }
  }

  function startSim() {
    stopSim();
    const p = getSimParams();
    if (simTime >= p.totalDays - 1e-4) {
      simTime = 0;
      turnPaused = false;
    }
    playTone(580, 0.06);
    function tick(ts) {
      if (lastTs === null) lastTs = ts;
      const dt = (ts - lastTs) / 1000;
      lastTs = ts;
      const speed = Number(simSpeedEl.value);
      const pp = getSimParams();
      const prevT = simTime;
      // Teaching pace: ~3 seconds per simulated day at 1×
      simTime += dt * speed * 0.35;

      // Auto-pause at key turning points so students can digest
      if (pauseAtTurnEl.checked && !turnPaused) {
        if (pp.mode === 'leadThenTogether' && pp.lead > 0 && prevT < pp.lead && simTime >= pp.lead) {
          simTime = pp.lead;
          turnPaused = true;
          renderWorkSandbox();
          playTone(660, 0.1);
          stopSim();
          return;
        }
        if (pp.mode === 'alternate') {
          const cycleLen = pp.useC ? 3 : 2;
          const lastFullEnd = Math.floor((pp.totalDays - 1e-6) / cycleLen) * cycleLen;
          if (lastFullEnd > 0 && prevT < lastFullEnd && simTime >= lastFullEnd) {
            simTime = lastFullEnd;
            turnPaused = true;
            renderWorkSandbox();
            playTone(660, 0.1);
            stopSim();
            return;
          }
        }
      }

      if (simTime >= pp.totalDays) {
        simTime = pp.totalDays;
        renderWorkSandbox();
        playTone(760, 0.12);
        stopSim();
        return;
      }
      renderWorkSandbox();
      simRaf = requestAnimationFrame(tick);
    }
    simRaf = requestAnimationFrame(tick);
  }

  [daysAEl, daysBEl, daysCEl, enableCEl, workModeEl, leadDaysEl].forEach(node => {
    node.addEventListener('input', () => {
      stopSim();
      turnPaused = false;
      renderWorkSandbox();
    });
  });

  simScrubEl.addEventListener('input', () => {
    stopSim();
    simTime = Number(simScrubEl.value);
    renderWorkSandbox();
  });

  el('simPrevDay').addEventListener('click', () => {
    stopSim();
    simTime = Math.max(0, Math.floor(simTime - 0.01));
    turnPaused = false;
    renderWorkSandbox();
    playTone(460, 0.05);
  });

  el('simNextDay').addEventListener('click', () => {
    stopSim();
    const p = getSimParams();
    simTime = Math.min(p.totalDays, Math.floor(simTime + 1.001));
    renderWorkSandbox();
    playTone(600, 0.05);
  });

  el('simPlay').addEventListener('click', startSim);
  el('simPause').addEventListener('click', stopSim);
  el('simReset').addEventListener('click', () => {
    stopSim();
    simTime = 0;
    turnPaused = false;
    renderWorkSandbox();
    playTone(420, 0.06);
  });

  /* ---------- Sandbox B: Water Pool ---------- */
  const inAEl = el('inA');
  const outCEl = el('outC');
  const enableOutEl = el('enableOut');
  const initWaterEl = el('initWater');
  const poolSpeedEl = el('poolSpeed');
  const poolScrubEl = el('poolScrub');

  let poolTime = 0;
  let poolRaf = null;
  let poolLastTs = null;

  function stopPool() {
    if (poolRaf !== null) {
      cancelAnimationFrame(poolRaf);
      poolRaf = null;
    }
    poolLastTs = null;
  }

  function getPoolParams() {
    const a = Number(inAEl.value);
    const useOut = enableOutEl.checked;
    const c = Number(outCEl.value);
    const h0 = Number(initWaterEl.value) / 100;
    const eIn = 1 / a;
    const eOut = useOut ? 1 / c : 0;
    const net = eIn - eOut;
    let endT = 12;
    let stateText = '';
    if (net > 1e-6) {
      endT = (1 - h0) / net;
      stateText = `净进水效率 +${(net * 100).toFixed(1)}%/小时，预计 ${endT.toFixed(2)} 小时灌满`;
    } else if (net < -1e-6) {
      endT = h0 > 0 ? h0 / Math.abs(net) : 6;
      stateText = h0 > 0
        ? `排水比进水快！预计 ${endT.toFixed(2)} 小时放空`
        : `排水比进水快（净效率 ${(net * 100).toFixed(1)}%/小时），水池永远灌不满！`;
    } else {
      endT = 8;
      stateText = '进水速度 = 排水速度，水位将保持不变！';
    }
    return { a, c, useOut, h0, eIn, eOut, net, endT, stateText };
  }

  function renderPoolSandbox() {
    const p = getPoolParams();
    outCEl.disabled = !p.useOut;
    el('inAVal').textContent = p.a;
    el('outCVal').textContent = p.c;
    el('initWaterVal').textContent = `${Math.round(p.h0 * 100)}%`;

    poolTime = Math.min(poolTime, p.endT);
    poolScrubEl.max = p.endT.toFixed(2);
    poolScrubEl.value = poolTime.toFixed(2);
    el('poolScrubLabel').textContent = `${poolTime.toFixed(2)} / ${p.endT.toFixed(2)} 小时`;
    const hNow = Math.max(0, Math.min(1, p.h0 + p.net * poolTime));
    el('poolCaption').textContent = poolTime < 0.02
      ? '准备开闸！点“开闸”慢速观看（约 2.5 秒 = 1 小时），或点“+1h”逐小时看水位变化。'
      : `第 ${poolTime.toFixed(2)} 小时：进水累计 +${(poolTime * p.eIn * 100).toFixed(1)}%${p.useOut ? `，排水累计 −${(poolTime * p.eOut * 100).toFixed(1)}%` : ''}，当前水位 ${(hNow * 100).toFixed(1)}%。`;
    const col = getColors();

    // SVG tank
    const tankX = 110, tankY = 58, tankW = 200, tankH = 132;
    const waterH = hNow * tankH;
    const waterY = tankY + tankH - waterH;
    const isDraining = p.useOut && hNow > 0.005;

    el('poolSvg').innerHTML = `
      <!-- Inlet pipe -->
      <path d="M 30 34 H 150 V 58" fill="none" stroke="${col.b}" stroke-width="14" stroke-linejoin="round" opacity="0.85"/>
      <text x="26" y="22" fill="${col.b}" font-size="12" font-weight="700">进水管 A (+1/${p.a})</text>
      <line x1="150" y1="58" x2="150" y2="${Math.max(66, waterY)}" stroke="${col.b}" stroke-width="6" stroke-dasharray="6,5" opacity="0.7"/>
      <!-- Tank body -->
      <rect x="${tankX}" y="${tankY}" width="${tankW}" height="${tankH}" rx="8" fill="${col.surface}" stroke="${col.text}" stroke-width="3"/>
      <!-- Water -->
      <rect x="${tankX + 2}" y="${waterY}" width="${tankW - 4}" height="${Math.max(0, waterH - 2)}" rx="5" fill="${col.primary}" opacity="0.65"/>
      <!-- Outlet pipe -->
      ${p.useOut ? `
        <path d="M 310 176 H 388" fill="none" stroke="${col.danger}" stroke-width="12" stroke-linecap="round" opacity="${isDraining ? 0.9 : 0.35}"/>
        <text x="316" y="160" fill="${col.danger}" font-size="12" font-weight="700">出水管 C (−1/${p.c})</text>
      ` : ''}
      <!-- Level text -->
      <text x="${tankX + tankW / 2}" y="${tankY + tankH / 2 + 6}" text-anchor="middle" fill="${col.text}" font-size="22" font-weight="800" font-family="JetBrains Mono, monospace">${(hNow * 100).toFixed(0)}%</text>
      <text x="${tankX + tankW / 2}" y="210" text-anchor="middle" fill="${col.muted}" font-size="12">已用时 ${poolTime.toFixed(2)} 小时</text>
    `;

    el('poolStatus').textContent = p.stateText;
    el('poolStatus').style.color = p.net > 0 ? col.success : (p.net < 0 ? col.danger : col.c);
    el('poolFormula').textContent = `净效率 = 1/${p.a}${p.useOut ? ` − 1/${p.c}` : ''} = ${p.net >= 0 ? '+' : ''}${p.net.toFixed(3)} 池/小时`;

    // Pool canvas curve
    const canvas = el('poolCanvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const pad = { l: 42, r: 18, t: 16, b: 30 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;

    ctx.strokeStyle = col.border;
    ctx.setLineDash([4, 4]);
    [0, 0.5, 1].forEach(v => {
      const y = pad.t + ph * (1 - v);
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(W - pad.r, y);
      ctx.stroke();
      ctx.fillStyle = col.muted;
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(v * 100)}%`, pad.l - 5, y + 4);
    });
    ctx.setLineDash([]);

    const maxT = Math.max(p.endT, 1);
    ctx.strokeStyle = p.net >= 0 ? col.primary : col.danger;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const t = (i / 60) * poolTime;
      const hv = Math.max(0, Math.min(1, p.h0 + p.net * t));
      const x = pad.l + (t / maxT) * pw;
      const y = pad.t + ph * (1 - hv);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = col.muted;
    ctx.textAlign = 'center';
    ctx.fillText(`时间 t (小时, 0 → ${maxT.toFixed(1)})`, pad.l + pw / 2, H - 8);
  }

  function startPool() {
    stopPool();
    const p = getPoolParams();
    if (poolTime >= p.endT - 1e-4) poolTime = 0;
    playTone(520, 0.06);
    function tick(ts) {
      if (poolLastTs === null) poolLastTs = ts;
      const dt = (ts - poolLastTs) / 1000;
      poolLastTs = ts;
      const pp = getPoolParams();
      const speed = Number(poolSpeedEl.value);
      poolTime += dt * speed * 0.4;
      if (poolTime >= pp.endT) {
        poolTime = pp.endT;
        renderPoolSandbox();
        stopPool();
        return;
      }
      renderPoolSandbox();
      poolRaf = requestAnimationFrame(tick);
    }
    poolRaf = requestAnimationFrame(tick);
  }

  [inAEl, outCEl, enableOutEl, initWaterEl].forEach(n => {
    n.addEventListener('input', () => {
      stopPool();
      poolTime = 0;
      renderPoolSandbox();
    });
  });

  poolScrubEl.addEventListener('input', () => {
    stopPool();
    poolTime = Number(poolScrubEl.value);
    renderPoolSandbox();
  });

  el('poolPrevHr').addEventListener('click', () => {
    stopPool();
    poolTime = Math.max(0, Math.floor(poolTime - 0.01));
    renderPoolSandbox();
    playTone(460, 0.05);
  });

  el('poolNextHr').addEventListener('click', () => {
    stopPool();
    const p = getPoolParams();
    poolTime = Math.min(p.endT, Math.floor(poolTime + 1.001));
    renderPoolSandbox();
    playTone(600, 0.05);
  });

  el('poolPlay').addEventListener('click', startPool);
  el('poolPause').addEventListener('click', stopPool);
  el('poolReset').addEventListener('click', () => {
    stopPool();
    poolTime = 0;
    renderPoolSandbox();
    playTone(400, 0.06);
  });

  /* ---------- Compare Method Switcher ---------- */
  const methods = {
    unit1: {
      title: '单位“1”分数法（最通用）',
      steps: [
        '设整项工程为单位 <code>1</code>，则甲每天做 <code>1/12</code>，乙每天做 <code>1/18</code>。',
        '甲先做 2 天完成：<code>2 × 1/12 = 1/6</code>，还剩：<code>1 − 1/6 = 5/6</code>。',
        '合作每天做：<code>1/12 + 1/18 = 5/36</code>。',
        '还要的天数：<code>(5/6) ÷ (5/36) = <strong>6 天</strong></code>。'
      ]
    },
    lcm: {
      title: '最小公倍数整数法（告别通分）',
      steps: [
        '取 12 和 18 的最小公倍数 <code>36</code> 作为工程总份数。',
        '甲每天做 <code>36 ÷ 12 = 3</code> 份，乙每天做 <code>36 ÷ 18 = 2</code> 份。',
        '甲先做 2 天完成 <code>2 × 3 = 6</code> 份，还剩 <code>36 − 6 = 30</code> 份。',
        '合作每天做 <code>3 + 2 = 5</code> 份，还需 <code>30 ÷ 5 = <strong>6 天</strong></code>。'
      ]
    },
    equation: {
      title: '一元一次方程法（最稳妥）',
      steps: [
        '设甲乙合作还要 <code>x</code> 天完成，则甲一共干了 <code>(x + 2)</code> 天，乙干了 <code>x</code> 天。',
        '按“甲完成 + 乙完成 = 1”列方程：<code>(x + 2)/12 + x/18 = 1</code>。',
        '两边同时乘 36：<code>3(x + 2) + 2x = 36</code> → <code>5x + 6 = 36</code>。',
        '解得：<code>5x = 30</code> → <code>x = <strong>6 天</strong></code>。'
      ]
    }
  };

  const methodPanel = el('methodPanel');
  const methodBtns = document.querySelectorAll('.method-tabs .pill');

  function renderMethod(key) {
    const m = methods[key];
    methodPanel.innerHTML = `
      <h3 style="margin:0 0 12px">${m.title}</h3>
      <ol class="method-steps">${m.steps.map(s => `<li>${s}</li>`).join('')}</ol>
    `;
  }

  methodBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      methodBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderMethod(btn.dataset.method);
      playTone(540, 0.05);
    });
  });
  renderMethod('unit1');

  /* ---------- Tiered Quiz + Mistake Notebook ---------- */
  const quizData = [
    { id: 1, tier: 'basic', tierLabel: '基础母题', q: '甲独修一条路要 6 天，乙独修要 12 天，两人合作修完需要几天？', opts: ['3 天', '4 天', '4.5 天', '9 天'], ans: 1, exp: '合作效率 = 1/6 + 1/12 = 1/4，所以合作需要 1 ÷ (1/4) = 4 天。' },
    { id: 2, tier: 'basic', tierLabel: '基础母题', q: '一件工作，甲 10 天完成，乙 15 天完成。两人合作 3 天完成了总量的几分之几？', opts: ['1/2', '2/5', '3/5', '1/3'], ans: 0, exp: '合作 1 天完成 1/10 + 1/15 = 1/6，合作 3 天完成 3 × 1/6 = 1/2。' },
    { id: 3, tier: 'basic', tierLabel: '基础母题', q: '水池单开进水管 4 小时注满，单开出水管 12 小时放空。同时打开两管，空池几小时注满？', opts: ['3 小时', '5 小时', '6 小时', '8 小时'], ans: 2, exp: '净效率 = 1/4 − 1/12 = 2/12 = 1/6，所以需要 6 小时。' },
    { id: 4, tier: 'mid', tierLabel: '变式进阶', q: '甲 12 天完成、乙 18 天完成。甲先做 2 天后乙加入，还需几天完成？', opts: ['5 天', '6 天', '7 天', '8 天'], ans: 1, exp: '设总数 36 份：甲 3 份/天，乙 2 份/天。剩 36 − 6 = 30 份，30 ÷ 5 = 6 天。' },
    { id: 5, tier: 'mid', tierLabel: '变式进阶', q: '甲独做 8 小时，乙独做 12 小时。按“甲 1 小时、乙 1 小时”轮流做，一共需要多少小时？', opts: ['9.5 小时', '9.6 小时', '10 小时', '9 小时'], ans: 0, exp: 'LCM=24：甲 3 份/h，乙 2 份/h，每 2h 做 5 份。4 周期(8h)做 20 份，剩 4 份：甲第 9h 做 3 份，剩 1 份由乙做 1/2=0.5h，合计 9.5 小时。' },
    { id: 6, tier: 'mid', tierLabel: '变式进阶', q: '若进水管 6 小时灌满，出水管 4 小时放空。空池同时开两管，结果是？', opts: ['12 小时灌满', '24 小时灌满', '10 小时灌满', '永远灌不满'], ans: 3, exp: '进水效率 1/6 小于出水效率 1/4，净效率为负，水池永远灌不满。' },
    { id: 7, tier: 'hard', tierLabel: '中考压轴', q: '甲、乙合作 6 天完成，乙、丙合作 10 天完成，甲、丙合作 15 天完成。三人合作几天完成？', opts: ['4 天', '5 天', '6 天', '8 天'], ans: 1, exp: '两两相加得 2(甲+乙+丙) = 1/6 + 1/10 + 1/15 = 1/3，所以三人合作效率 = 1/6，需 6 天？等等再核：1/6+1/10+1/15 = (5+3+2)/30 = 10/30 = 1/3，除以 2 得 1/6，故需 6 天！选 C。', fixAns: 2 },
    { id: 8, tier: 'hard', tierLabel: '中考压轴', q: '甲 10 天、乙 15 天。两人合作期间甲请假 2 天，完成任务时一共用了几天？', opts: ['6.8 天', '7.2 天', '7.5 天', '8 天'], ans: 1, exp: '设总用时 x 天，则甲干了 (x−2) 天、乙干了 x 天：(x−2)/10 + x/15 = 1，乘 30 得 3x−6+2x=30 → 5x=36 → x=7.2 天。' },
    { id: 9, tier: 'hard', tierLabel: '中考压轴', q: '甲效率是乙的 2 倍，两人合作 4 天完成。若乙单独完成这项工程需要多少天？', opts: ['6 天', '8 天', '12 天', '16 天'], ans: 2, exp: '设乙效率为 e，甲为 2e，合作效率 3e = 1/4 → e = 1/12，所以乙单干要 12 天。' }
  ];
  // normalize Q7 answer cleanly
  quizData[6].ans = 2;
  quizData[6].exp = '两两效率和：1/6 + 1/10 + 1/15 = (5+3+2)/30 = 1/3，这是 2 倍的三人效率和，所以三人合作效率为 1/6，需 6 天。';

  let currentTier = 'all';
  let qIndex = 0;

  function getFilteredQuestions() {
    if (currentTier === 'all') return quizData;
    if (currentTier === 'mistakes') return quizData.filter(q => state.mistakes.includes(q.id));
    return quizData.filter(q => q.tier === currentTier);
  }

  function updateScoreUI() {
    const correctCount = quizData.filter(q => state.answers[q.id] === q.ans).length;
    if (correctCount > state.bestScore) {
      state.bestScore = correctCount;
      saveState();
    }
    el('bestScore').textContent = `${state.bestScore} / ${quizData.length}`;
    el('mistakeCount').textContent = String(state.mistakes.length);
  }

  function renderQuiz() {
    updateScoreUI();
    const list = getFilteredQuestions();
    const body = el('quizBody');

    if (list.length === 0) {
      el('quizCounter').textContent = '0 / 0';
      el('quizProgressFill').style.width = '100%';
      body.innerHTML = `<p class="muted" style="text-align:center;padding:28px 0">太棒了！错题本目前是空的 🎉 去挑战其他分层题吧。</p>`;
      el('prevQ').disabled = true;
      el('nextQ').disabled = true;
      return;
    }

    if (qIndex >= list.length) qIndex = 0;
    const item = list[qIndex];
    const picked = state.answers[item.id];
    const answered = picked !== undefined;

    el('quizCounter').textContent = `${qIndex + 1} / ${list.length}`;
    el('quizProgressFill').style.width = `${((qIndex + 1) / list.length) * 100}%`;
    el('prevQ').disabled = qIndex === 0;
    el('nextQ').disabled = qIndex === list.length - 1;

    body.innerHTML = `
      <div class="quiz-q-meta">
        <span class="tag">${item.tierLabel}</span>
        <span class="muted">第 ${item.id} 题</span>
      </div>
      <p class="quiz-question">${item.q}</p>
      <div class="quiz-options">
        ${item.opts.map((opt, idx) => {
          let cls = 'opt-btn';
          if (answered) {
            if (idx === item.ans) cls += ' correct';
            else if (idx === picked) cls += ' wrong';
          }
          return `<button type="button" class="${cls}" data-idx="${idx}">${String.fromCharCode(65 + idx)}. ${opt}</button>`;
        }).join('')}
      </div>
      ${answered ? `<div class="quiz-explain"><strong>${picked === item.ans ? '回答正确！' : '再想一步：'}</strong>${item.exp}</div>` : ''}
    `;

    body.querySelectorAll('.opt-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        state.answers[item.id] = idx;
        if (idx === item.ans) {
          state.mistakes = state.mistakes.filter(id => id !== item.id);
          playTone(720, 0.1);
        } else {
          if (!state.mistakes.includes(item.id)) state.mistakes.push(item.id);
          playTone(260, 0.12, 'triangle');
        }
        saveState();
        renderQuiz();
      });
    });
  }

  document.querySelectorAll('.tier-tabs .pill').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tier-tabs .pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentTier = btn.dataset.tier;
      qIndex = 0;
      renderQuiz();
    });
  });

  el('prevQ').addEventListener('click', () => { if (qIndex > 0) { qIndex--; renderQuiz(); } });
  el('nextQ').addEventListener('click', () => { qIndex++; renderQuiz(); });

  /* ---------- Checklist ---------- */
  document.querySelectorAll('[data-check]').forEach(box => {
    const key = box.dataset.check;
    box.checked = Boolean(state.checks[key]);
    box.addEventListener('change', () => {
      state.checks[key] = box.checked;
      saveState();
      if (box.checked) playTone(660, 0.06);
    });
  });

  el('resetAllBtn').addEventListener('click', () => {
    state = { ...defaultState, theme: state.theme, sound: state.sound };
    saveState();
    document.querySelectorAll('[data-check]').forEach(b => { b.checked = false; });
    qIndex = 0;
    renderQuiz();
    playTone(440, 0.08);
  });

  /* Initial Render */
  renderWorkSandbox();
  renderPoolSandbox();
  renderQuiz();
})();
