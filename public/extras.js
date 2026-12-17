(function () {
  const st = document.createElement('style');
  st.textContent = `
.winerr{position:fixed;z-index:2000;width:min(340px,92vw);background:#c0c0c0;color:#000;border:2px solid;border-color:#fff #444 #444 #fff;box-shadow:3px 3px 0 #000;font:14px/1.3 Arial,sans-serif;text-shadow:none}
.winerr .t{background:#000080;color:#fff;padding:3px 6px;font-weight:bold}
.winerr .b{padding:14px;display:flex;gap:12px}.winerr .i{font-size:28px}
.winerr .x{display:flex;gap:8px;justify-content:center;padding:0 0 12px}
.winerr button{min-width:76px;padding:3px 10px;background:#c0c0c0;border:2px solid;border-color:#fff #444 #444 #fff;font:inherit;cursor:pointer}
#biscuit{position:fixed;left:0;right:0;bottom:0;z-index:800;background:#1a1a9a;color:#fff;border-top:3px double #ffb000;padding:12px 16px;font-family:'VT323',monospace;font-size:20px;text-shadow:none}
#biscuit button{font:inherit;margin:6px 8px 0 0;padding:2px 12px;cursor:pointer}
#biscuit .run{position:relative}`;
  document.head.appendChild(st);

  const boot = document.createElement('div');
  boot.className = 'boot';
  boot.innerHTML = 'LOAD "FARTNITE",8,1 &nbsp; SEARCHING FOR FARTNITE &nbsp; READY. <b>█</b>';
  document.body.prepend(boot);

  window.fakeError = function (title, msg, icon) {
    const d = document.createElement('div');
    d.className = 'winerr';
    d.style.left = Math.random() * Math.max(0, innerWidth - 360) + 'px';
    d.style.top = Math.random() * Math.max(0, innerHeight - 200) + 'px';
    d.innerHTML = `<div class="t">${title}</div><div class="b"><div class="i">${icon || '⛔'}</div><div>${msg}</div></div><div class="x"><button>OK</button><button>Cancel</button></div>`;
    const [ok, no] = d.querySelectorAll('button');
    ok.onclick = () => d.remove();
    no.onclick = () => {
      fakeError('Error', 'Cancel failed. Cancelling is not supported. Cancelling has been cancelled.');
      fakeError('Error', 'The error you were cancelling has been reported to the Ministry.');
    };
    document.body.appendChild(d);
  };

  window.stackErrors = function () {
    [['FARTNITE_SETUP.EXE', 'Fatal exception 0E has occurred at 0028:C0011E36. Also at the pub.'],
     ['Disk Doctor', 'Your hard disk has been found guilty of being a hard disk.'],
     ['SYSTEM', 'Out of memory. Have you tried remembering harder?', '⚠️'],
     ['Windows', 'This dialog box has performed an illegal operation and will be shut down. It is being very brave about it.', '❓']]
      .forEach((a, i) => setTimeout(() => fakeError(a[0], a[1], a[2]), i * 450));
  };

  setTimeout(() => {
    const b = document.createElement('div');
    b.id = 'biscuit';
    b.innerHTML = '<div>THIS SITE USES BISCUITS. (Cookies were not invented until 1994. We checked.) We keep them in a tin, with your name on it.</div><button>Accept all biscuits</button><button>Accept all biscuits (with feeling)</button><button class="run">Decline</button>';
    document.body.appendChild(b);
    const [a1, a2, no] = b.querySelectorAll('button');
    a1.onclick = a2.onclick = () => b.remove();
    no.onmouseover = () => { no.style.left = (Math.random() * 160 - 80) + 'px'; no.style.top = (Math.random() * 40 - 20) + 'px'; };
    no.onclick = () => fakeError('Biscuit Preferences', '"Decline" is not a biscuit. Please select a biscuit.', '🍪');
  }, 2500);
})();

/* ---- Round 2: chat bot, virus popups, CAPTCHA, Gen-X bits ---- */
(function () {
  const $ = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e; };
  const st = $('style');
  st.textContent = `
.chatfab{position:fixed;left:16px;bottom:70px;z-index:900;background:#1a1a9a;color:#fff;border:2px solid #ffb000;padding:8px 12px;font:20px 'VT323',monospace;cursor:pointer;text-shadow:none}
.chat{position:fixed;left:16px;bottom:70px;z-index:900;width:min(320px,92vw);height:380px;display:none;flex-direction:column;background:#000;border:2px solid #39ff88;font:18px 'VT323',monospace;color:#39ff88;text-shadow:none}
.chat.on{display:flex}.chat .h{background:#39ff88;color:#000;padding:2px 8px;display:flex;justify-content:space-between;cursor:pointer}
.chat .log{flex:1;overflow:auto;padding:8px;white-space:pre-wrap}
.chat input{background:#000;color:#39ff88;border:0;border-top:1px solid #39ff88;padding:8px;font:inherit;outline:0}
.cap{position:fixed;inset:0;z-index:2500;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center}
.cap>div{background:#fff;color:#000;width:min(320px,92vw);padding:14px;font:14px Arial,sans-serif;text-shadow:none}
.cg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:10px 0}
.cg button{font-size:34px;padding:8px;background:#eee;border:2px solid #ccc;cursor:pointer}.cg button.s{border-color:#1a73e8;background:#cde}
.cap .go{background:#1a73e8;color:#fff;border:0;padding:8px 16px;cursor:pointer;font:inherit}
.osd{position:fixed;top:10px;right:14px;z-index:900;font:26px 'VT323',monospace;color:#fff;text-shadow:2px 2px 0 #000;pointer-events:none}`;
  document.head.appendChild(st);

  /* Brenda the support bot */
  const R = [
    [/cheese|stilton|wensleydale/, "I am sorry, sir. We don't have any. It is a download site, and we don't have that either."],
    [/parrot|dead/, "It is not dead. It is pining for the fjords. Also, so is your hard drive."],
    [/inquisition|spanish/, "NOBODY expects the Spanish Inquisition!"],
    [/cunning|plan|idea/, "I have a cunning plan. We take your data, and then we have your data. As cunning as a fox who is Professor of Cunning at Oxford."],
    [/baldrick|blackadder|turnip/, "I have a turnip. It is not relevant, but I wished to share."],
    [/virus|malware|infect/, "Virus? Nonsense. It is a surprise feature. Your computer is merely being enthusiastic."],
    [/refund|money back|cancel/, "Refunds take 6-8 business decades. Please first send a stamped, self-addressed gulag."],
    [/\bip\b|address|where/, "We know exactly where you are. We are not being sinister. We are being thorough."],
    [/concrete|order|parcel|dildo|deliver/, "Your concrete order is on its way. It is very heavy. Do lift with your knees. Nudge nudge."],
    [/credit|card|cvv/, "Your card is perfectly safe. It is in a very nice drawer with several other cards."],
    [/help|support|problem|broken|working/, "Have you tried turning your soul off and on again?"],
    [/game|play|fartnite|launch/, "The game is wonderful. After the download, press LAUNCH. Do not look behind you."],
    [/who|name|brenda/, "I am Brenda. Brenda is a real human woman and not four ferrets in a coat."],
    [/russia|moscow|siberia|kgb/, "We are not in Russia. We are in a lovely, fictional Russia-adjacent place."],
    [/bye|thank/, "Do not thank us. Thanks are logged and may be held against you."],
    [/hello|\bhi\b|hey/, "Greetings, comrade. Brenda, Customer Satisfaction. Satisfaction is mandatory."]
  ];
  const F = ["Your query has been noted and fed to a goat.", "Could you rephrase that? Preferably in Latin.", "Hold please. I am consulting the tea leaves.", "That is not my department. My department is a cupboard.", "Interesting. Say more, slowly, for the microphone."];
  let fi = 0;
  const fab = $('button', 'chatfab', '💬 Chat with Brenda'), box = $('div', 'chat');
  box.innerHTML = '<div class="h"><span>BRENDA (KGB SUPPORT)</span><span>✕</span></div><div class="log"></div><input placeholder="Type here and press Enter">';
  document.body.append(fab, box);
  const log = box.querySelector('.log'), inp = box.querySelector('input');
  const say = (who, t) => { log.textContent += who + ': ' + t + '\n\n'; log.scrollTop = log.scrollHeight; };
  fab.onclick = () => { box.classList.add('on'); fab.style.display = 'none'; if (!log.textContent) say('BRENDA', 'Hello! Ask me anything. (Try: cheese, parrot, refund.)'); inp.focus(); };
  box.querySelector('.h').onclick = () => { box.classList.remove('on'); fab.style.display = ''; };
  inp.onkeydown = e => {
    if (e.key !== 'Enter' || !inp.value.trim()) return;
    const q = inp.value.trim().toLowerCase(); say('YOU', inp.value.trim()); inp.value = '';
    const hit = R.find(r => r[0].test(q));
    setTimeout(() => {
      say('BRENDA', hit ? hit[1] : F[fi++ % F.length]);
      if (hit && /inquisition/.test(q)) inquisition();
    }, 700);
  };
  function inquisition() { fakeError('NOBODY EXPECTS...', 'Our chief weapon is surprise. Surprise and fear. Fear and surprise. Our two weapons are fear and surprise, and ruthless efficiency. Our THREE weapons...', '🔥'); }
  setTimeout(inquisition, 75000);

  /* Virus alerts (they keep coming, but only five times) */
  let vc = 0;
  function virus(n) {
    if (++vc > 5) return;
    const d = $('div', 'winerr');
    d.style.left = Math.random() * Math.max(0, innerWidth - 360) + 'px';
    d.style.top = Math.random() * Math.max(0, innerHeight - 220) + 'px';
    d.innerHTML = '<div class="t" style="background:#c00">⚠ VIRUS ALERT</div><div class="b"><div class="i">☣️</div><div><b>YOUR PC IS INFECTED WITH ' + n + ' VIRUSES!</b><br>Act now. Or later. Whichever is worse.</div></div><div class="x"><button>CLEAN NOW</button><button>Ignore</button></div>';
    const [c, i] = d.querySelectorAll('button');
    c.onclick = () => { d.remove(); fakeError('Antivirus Pro', 'Cleaning... found: Trojan.Horse.Wooden, Worm.Dindins, I.Love.Biscuits.vbs, and Gary. Gary cannot be removed.', '🛡️'); setTimeout(() => virus(n + 1 + Math.floor(Math.random() * 9)), 2500); };
    i.onclick = () => { d.remove(); setTimeout(() => virus(n + 1), 4000); };
    document.body.appendChild(d);
  }
  setTimeout(() => virus(47), 14000);

  /* CAPTCHA in front of the download (always passes on the third go) */
  const origStart = window.startPhase1;
  window.startPhase1 = function () { captcha(() => origStart()); };
  function captcha(done) {
    let tries = 0;
    const o = $('div', 'cap'), b = $('div'); o.appendChild(b); document.body.appendChild(o);
    b.innerHTML = '<label style="font-size:16px"><input type="checkbox"> I am not a robot</label><p class="cm" style="margin-top:8px"></p>';
    const cb = b.querySelector('input'), cm = b.querySelector('.cm');
    cb.onchange = () => { cb.disabled = true; cm.textContent = 'Verifying... (we are very thorough)'; setTimeout(grid, 1800); };
    function grid() {
      b.innerHTML = '<b>Select all squares containing a FART</b><div class="cg"></div><button class="go">VERIFY</button><p class="cm" style="color:#c00;margin-top:8px"></p>';
      const g = b.querySelector('.cg'), m = b.querySelector('.cm');
      ['🥔', '💨', '🥔', '💨', '🐑', '🥔', '💨', '🧱', '🥔'].forEach(e => { const x = $('button', '', e); x.onclick = () => x.classList.toggle('s'); g.appendChild(x); });
      b.querySelector('.go').onclick = () => {
        tries++;
        if (tries < 3) { m.textContent = ['Incorrect. You appear to be a robot. Try again.', 'Hmm. Still very robotic. Try being more human.'][tries - 1]; g.querySelectorAll('.s').forEach(x => x.classList.remove('s')); }
        else { m.style.color = '#080'; m.textContent = 'Verified. You are probably a robot, but we are not fussy.'; setTimeout(() => { o.remove(); done(); }, 1400); }
      };
    }
  }

  /* Gen-X bits: VHS counter, Konami code, footer badge */
  const osd = $('div', 'osd'), t0 = Date.now();
  document.body.appendChild(osd);
  setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); osd.textContent = 'PLAY ▶  ' + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }, 1000);
  const K = [38, 38, 40, 40, 37, 39, 37, 39, 66, 65]; let ki = 0;
  addEventListener('keydown', e => {
    ki = e.keyCode === K[ki] ? ki + 1 : (e.keyCode === K[0] ? 1 : 0);
    if (ki === K.length) { ki = 0; fakeError('CHEAT ACTIVATED', '30 lives granted. The Ministry has been notified of your cheating.', '🕹️'); }
  });
  const f = document.querySelector('footer');
  if (f) f.appendChild($('div', '', 'BEST VIEWED ON AMSTRAD CPC 464. You are visitor #' + String(1000 + Math.floor(Math.random() * 9000)).padStart(7, '0') + ' (we counted. twice.)'));
})();

/* ---- Round 3: Dynamic Stereo ---- */
(function () {
  const $ = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e; };
  const st = $('style');
  st.textContent = `
.stereo{position:fixed;inset:0;z-index:2400;background:rgba(0,0,0,.75);display:none;align-items:center;justify-content:center}
.stereo.on{display:flex}
.stereo .w{width:min(640px,94vw);background:#000;border:2px solid #39ff88;color:#39ff88;font:20px 'VT323',monospace;text-shadow:none;box-shadow:0 0 30px rgba(57,255,136,.3)}
.stereo .h{background:#39ff88;color:#000;padding:3px 10px;display:flex;justify-content:space-between}
.stereo .h span:last-child{cursor:pointer}
.stereo .b{padding:12px}
.stereo canvas{width:100%;height:auto;display:block;border:1px solid #145c33}
.stereo .r{display:flex;align-items:center;gap:10px;margin:10px 0}
.stereo input[type=range]{flex:1;accent-color:#39ff88}
.stereo .ham{width:100%;background:#000;color:#ff2e63;border:2px solid #ff2e63;font:inherit;padding:6px;cursor:pointer}
.stereo .ham:disabled{opacity:.5;cursor:default}
.stereo .m{min-height:2.4em;margin-top:8px}`;
  document.head.appendChild(st);
  const ov = $('div', 'stereo', '<div class="w"><div class="h"><span>DYNAMIC STEREO™ - TAPE OUTPUT GAIN CONTROLLER</span><span>[X]</span></div><div class="b"><canvas width="600" height="300"></canvas><div class="r"><label>TAPE OUTPUT GAIN</label><input type="range" min="0" max="100" value="40"><b class="v">40%</b></div><div class="np">NOW PLAYING: (click anywhere to start the tape)</div><button class="ham">☠ Touch VHS hamster without consent</button><div class="m"></div></div></div>');
  document.body.appendChild(ov);
  const cv = ov.querySelector('canvas'), cx = cv.getContext('2d'), sl = ov.querySelector('input'), vl = ov.querySelector('.v'),
        np = ov.querySelector('.np'), msg = ov.querySelector('.m'), ham = ov.querySelector('.ham');
  let gain = .4, tracks = [], ti = -1, life = 1, dead = false, busy = false, hi = 0, ac;
  const audio = new Audio(); audio.volume = gain;

  /* music */
  const nice = f => f.replace(/\.mp3$/i, '').replace(/[_-]+/g, ' ');
  function play() {
    if (!tracks.length) { np.textContent = 'NOW PLAYING: (no cassette loaded)'; return; }
    ti = (ti + 1) % tracks.length;
    audio.src = 'music/' + encodeURIComponent(tracks[ti]); audio.volume = gain;
    np.textContent = 'NOW PLAYING: ' + nice(tracks[ti]);
    audio.play().catch(() => {});
  }
  audio.onended = play;
  let armed = false;
  const arm = () => {
    if (armed) return; armed = true;
    fetch('/api/music').then(r => r.json()).then(l => { const FIRST = ['yourlatesttrick.mp3', 'alwayslookonthebrightsideoflife.mp3'];
      const found = l.filter(f => FIRST.includes(f.toLowerCase()));
      const lead = found.length ? found[Math.floor(Math.random() * found.length)] : null;
      const rest = l.filter(f => f !== lead);
      for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
      tracks = lead ? [lead, ...rest] : rest; }).catch(() => {}).then(() => { if (!busy) play(); });
  };
  ['pointerdown', 'keydown'].forEach(e => addEventListener(e, arm, { once: true }));
  sl.oninput = () => { gain = sl.value / 100; vl.textContent = sl.value + '%'; audio.volume = gain; };
  window.openStereo = () => ov.classList.add('on');
  ov.onclick = e => { if (e.target === ov || e.target.closest('.h span:last-child')) ov.classList.remove('on'); };
  addEventListener('keydown', e => { if (e.key === 'Escape') ov.classList.remove('on'); });

  /* waveform graph */
  const L = ['#39ff88', '#2bd46f', '#1fa857', '#188a46'].map(col => ({ col, base: 8 + Math.random() * 18, ph: Math.random() * 6, sp: .6 + Math.random() * .8 }));
  const FQ = ['20', '50', '100', '200', '500', '1k', '2k', '5k', '10k', '15k', '20k'];
  function draw(t) {
    requestAnimationFrame(draw);
    if (!ov.classList.contains('on')) return;
    const W = 600, H = 300, pl = 56, top = 8, pw = W - pl - 6, ph = H - 38 - top, bh = ph / 4, s = t / 1000;
    life += ((dead ? 0 : 1) - life) * .12;
    cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H);
    cx.strokeStyle = '#0d4d2a'; cx.lineWidth = 1; cx.fillStyle = '#39ff88'; cx.font = '16px VT323, monospace';
    for (let i = 0; i <= 10; i++) { const x = pl + pw * i / 10; cx.beginPath(); cx.moveTo(x, top); cx.lineTo(x, top + ph); cx.stroke(); }
    for (let i = 0; i <= 4; i++) { const y = top + bh * i; cx.beginPath(); cx.moveTo(pl, y); cx.lineTo(pl + pw, y); cx.stroke(); }
    cx.textAlign = 'left';
    for (let i = 0; i < 4; i++) { const y0 = top + bh * i; cx.fillText('+6', 22, y0 + 13); cx.fillText('0', 22, y0 + bh / 2 + 4); cx.fillText('-6', 22, y0 + bh - 4); }
    cx.textAlign = 'center';
    FQ.forEach((f, i) => cx.fillText(f, pl + pw * i / 10, top + ph + 15));
    cx.fillText('FREQUENCY (Hz)', pl + pw / 2, H - 5);
    cx.save(); cx.translate(12, top + ph / 2); cx.rotate(-Math.PI / 2); cx.fillText('AMPLITUDE (dB)', 0, 0); cx.restore();
    L.forEach((l, i) => {
      const cy = top + bh * (i + .5);
      const peaks = Math.max(5, Math.min(30, l.base + 5 * Math.sin(s * .25 + i * 2)));
      const amp = (.55 + .45 * Math.sin(s * .6 * l.sp + i * 1.7)) * gain * life * bh * .42;
      cx.strokeStyle = l.col; cx.lineWidth = 2; cx.beginPath();
      for (let x = 0; x <= pw; x += 2) {
        const u = x / pw, y = cy + amp * Math.sin(6.2832 * peaks * u + s * l.sp * 4 + l.ph) * (.7 + .3 * Math.sin(u * 9 + s));
        x ? cx.lineTo(pl + x, y) : cx.moveTo(pl + x, y);
      }
      cx.stroke();
    });
  }
  requestAnimationFrame(draw);

  /* synthesised sound effects */
  const sv = () => .3 + .7 * gain;
  function squeak(t, v) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle';
    o.frequency.setValueAtTime(1700, t); o.frequency.exponentialRampToValueAtTime(3400, t + .1);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * sv(), t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .14);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .16);
  }
  function noise(t, d, type, f0, f1, v) {
    const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(v * sv(), t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    s.connect(f).connect(g).connect(ac.destination); s.start(t);
  }
  function smack(t) {
    noise(t, .18, 'bandpass', 2200, 250, 1);
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(40, t + .15);
    g.gain.setValueAtTime(sv(), t); g.gain.exponentialRampToValueAtTime(.001, t + .2);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .22);
  }
  function tape(t) { noise(t, .12, 'lowpass', 900, 100, .9); noise(t + .15, 1.3, 'bandpass', 400, 2600, .5); noise(t + 1.5, .05, 'highpass', 3000, 6000, .4); }

  /* the hamster */
  const NAMES = ['Gerald', 'Brian', 'Nigel', 'Kevin', 'Sir Squeaksalot', 'Baldrick', 'Mr Biscuit'];
  ham.onclick = () => {
    if (busy) return; busy = true; ham.disabled = true;
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    const t = ac.currentTime + .05, old = NAMES[hi % NAMES.length], nw = NAMES[++hi % NAMES.length];
    audio.pause(); msg.textContent = 'Touching ' + old + ' without consent...';
    squeak(t, .25); squeak(t + .26, .5); squeak(t + .52, .9);
    setTimeout(() => { smack(ac.currentTime); dead = true; msg.textContent = 'RIP ' + old + '. Sent to a better place (the shed).'; }, 1000);
    setTimeout(() => { tape(ac.currentTime); msg.textContent = 'Loading new cassette hamster...'; }, 2600);
    setTimeout(() => { dead = false; msg.textContent = 'NEW HAMSTER: ' + nw + '. He has been told nothing.'; play(); busy = false; ham.disabled = false; }, 4300);
  };
})();
