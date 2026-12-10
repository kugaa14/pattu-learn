// Test tool (not part of the app): opens every Practice skill at many screen sizes and reports anything that
// does not fit, overlaps or is too small to touch. Run the local server, open the app, then in the console:
//   import('/tools/layout-check.js').then((m) => m.run()).then(console.log)
const SIZES = [[360, 640], [390, 844], [320, 568], [640, 360], [844, 390], [768, 1024], [1024, 768], [1366, 768]];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function run(times = 2, sizes = SIZES, only) {
  const problems = {};
  let shown = 0;
  await Promise.all(sizes.map(async ([w, h]) => {
    const f = document.createElement('iframe');
    f.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;border:0;opacity:0.01;pointer-events:none`;
    f.src = '/?layout=' + w + 'x' + h;
    document.body.appendChild(f);
    await new Promise((r) => { f.onload = r; });
    const W = f.contentWindow, D = f.contentDocument;
    while (!W.App || !W.App.sections.length) await wait(100);
    W.Sound.sayAll = async () => {}; W.Sound.say = async () => {}; W.Sound.canSay = () => true;
    W.Store.save = () => {};                                     // never touch saved progress
    for (const L of W.LEVELS) L.choices[0] = L.choices[1];       // the fullest screens
    const pages = W.App.sections.flatMap((s) => W.SKILLS[s.id].map((k) => ({ s, k, hash: '#/q/' + s.id + '/' + k.id })));
    for (const s of W.App.sections.slice(0, 2)) for (const g of W.Play.games(s)) for (const level of [1, 2, 3]) pages.push({ s, level, k: { id: g.id + ' game level ' + level }, hash: '#/g/' + s.id + '/' + g.id });
    for (const { s, k, hash, level } of pages) for (let i = 0; i < times; i++) {
      if (level) W.Store.profile().level = level;
      if (k.make === 'mix' || (only && !only.includes(k.id))) continue;
      W.App.go('#/home'); await wait(20); W.App.go(hash);
      for (let j = 0; j < 60 && !D.querySelector('.q-options, .choices, .match'); j++) await wait(30);
      await Promise.all([...D.images].map((x) => x.decode().catch(() => {})));
      const note = (m) => { (problems[`${w}x${h} ${m}`] = problems[`${w}x${h} ${m}`] || new Set()).add(s.id + '/' + k.id); };
      const box = (e) => e.getBoundingClientRect();
      const btn = [...D.querySelectorAll('.q-options > button, .choices > button, .match button, .btn-move, .btn-icon')];
      const all = btn.concat([...D.querySelectorAll('.q-show > *, .instruction, .box-place, .find-word, .move-row .round-dots')]);
      shown++;
      if (!btn.length) note('no answers');
      for (const e of all) {
        const r = box(e);
        if (r.left < -1 || r.right > w + 1 || r.top < -1 || r.bottom > h + 1) note('outside the screen');
        if (e.scrollWidth > e.clientWidth + 2) note('text too wide: ' + e.className.split(' ')[0]);
      }
      for (const e of btn) { const r = box(e); if (r.width && (r.width < 55.5 || r.height < 55.5)) note('too small to touch'); }
      for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) {
        const x = box(all[a]), y = box(all[b]);
        if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1) note('overlap');
      }
    }
    f.remove();
  }));
  return JSON.stringify({ shown, problems: Object.fromEntries(Object.entries(problems).map(([k, v]) => [k, [...v].join(' ')])) }, null, 1);
}

// Plays every skill to its end with some wrong answers, ‹ and ›, at high speed; reports any that get stuck or fail.
export async function playAll(chance = 0.25) {
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;left:0;top:0;width:800px;height:600px;border:0;opacity:0.01;pointer-events:none';
  f.src = '/?play'; document.body.appendChild(f);
  await new Promise((r) => { f.onload = r; });
  const W = f.contentWindow, D = f.contentDocument, out = { finished: 0, stars: {}, problems: [] };
  while (!W.App || !W.App.sections.length) await wait(100);
  W.addEventListener('error', (e) => out.problems.push(e.message));
  const real = W.setTimeout.bind(W);
  W.setTimeout = (fn, ms) => real(fn, (ms || 0) / 40);
  W.Sound.sayAll = async () => {}; W.Sound.say = async () => {}; W.Store.save = () => {};
  for (const s of W.App.sections) for (const k of W.SKILLS[s.id]) {
    W.App.go('#/home'); await wait(5); W.App.go('#/q/' + s.id + '/' + k.id);
    let steps = 0;
    while (!D.querySelector('.finish') && ++steps < 900) {
      await wait(6);
      const move = [...D.querySelectorAll('.btn-move')].filter((b) => b.style.visibility !== 'hidden');
      if (chance && move.length && Math.random() < 0.02) { move[Math.floor(Math.random() * move.length)].click(); continue; }
      const b = [...D.querySelectorAll('.q-options > button:not(:disabled)')];
      const hint = b.filter((x) => x.classList.contains('hint'));
      if (b.length && !D.querySelector('.q-options .right')) (hint[0] || b[Math.floor(Math.random() * b.length)]).click();
    }
    if (steps >= 900) out.problems.push('stuck: ' + s.id + '/' + k.id); else out.finished++;
    const st = W.Store.peek('skill-' + s.id + '-' + k.id).stars; out.stars[st] = (out.stars[st] || 0) + 1;
  }
  f.remove();
  return JSON.stringify(out);
}
