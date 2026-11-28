// Unit converter (src/pages/units.js): the complex-number mode, rectangular
// form a + jb ↔ polar form |z|∠θ. Reference values are worked out by hand in
// the comments. The other modes are pinned in circuit.js ("Units: …").

import { near, eq, ok } from '../assert.js';
import { toPolar, toRect } from '../../src/engine/convert.js';
import { registerStrings, setLang, getLang } from '../../src/i18n.js';
import { renderStatic, stepsTrace } from '../../src/ui/calculator.js';
import { evaluate, agrees } from './arith.js';
import page from '../../src/pages/units.js';

registerStrings(page.strings);

const fields = page.sections.flatMap((s) => s.fields);
const plain = (html) => html.replace(/<math>[\s\S]*?<\/math>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
/** The page as a link would open it. */
function show(query) {
  const out = renderStatic(page, query);
  return { ok: out.ok, text: plain(out.resultHtml), html: out.resultHtml };
}
function inBothLanguages(fn) {
  const before = getLang();
  try {
    for (const l of ['tr', 'en']) { setLang(l); fn(l, l === 'tr' ? ',' : '.'); }
  } finally {
    setLang(before);
  }
}

export const cases = [
  ['Units: rectangular → polar', () => {
    // 3 + j4: |z| = √(9 + 16) = 5; θ = tan⁻¹(4/3) = 0.9272952 rad = 53.130102°; cos θ = 3/5
    const a = toPolar(3, 4);
    near(a.mag, 5, 1e-12); near(a.rad, 0.9272952, 1e-7); near(a.deg, 53.130102, 1e-7); near(a.cos, 0.6, 1e-12);
    // 1/z = (3 − j4)/25 = 0.12 − j0.16 = 0.2∠−53.13°
    near(a.inv.re, 0.12, 1e-12); near(a.inv.im, -0.16, 1e-12); near(a.inv.mag, 0.2, 1e-12); near(a.inv.deg, -53.130102, 1e-7);
    // The other quadrants: 180° − 53.13° = 126.87°
    near(toPolar(-3, 4).deg, 126.869898, 1e-7);
    near(toPolar(-3, -4).deg, -126.869898, 1e-7);
    near(toPolar(3, -4).deg, -53.130102, 1e-7);
    // On the axes; −180° is written +180°
    eq(toPolar(2, 0).deg, 0);
    near(toPolar(0, 2).deg, 90, 1e-12);
    near(toPolar(0, -2).deg, -90, 1e-12);
    near(toPolar(-2, 0).deg, 180, 1e-12);
    near(toPolar(-2, -0).deg, 180, 1e-12, 'negative zero');
    near(toPolar(-2, 0).inv.deg, 180, 1e-12, '1/(−2) = −0.5 = 0.5∠180°');
    near(toPolar(-2, 0).inv.re, -0.5, 1e-12);
    ok(Object.is(toPolar(2, 0).inv.deg, 0) && Object.is(toPolar(2, 0).inv.im, 0), 'no negative zero in the results');
    // Zero has a magnitude and no angle
    const z = toPolar(0, 0);
    ok(z.ok && z.zero && z.mag === 0 && z.deg === 0 && z.inv === null && Number.isNaN(z.cos), 'zero');
    ok(!toPolar(NaN, 1).ok && !toPolar(1, Infinity).ok, 'not a number');
    // Series RC, 50 Ω − j50 Ω: 50·√2 = 70.710678 Ω at −45°, power factor 0.7071
    const rc = toPolar(50, -50);
    near(rc.mag, 70.710678, 1e-7); near(rc.deg, -45, 1e-12); near(rc.cos, 0.70710678, 1e-7);
  }],

  ['Units: polar → rectangular', () => {
    // 10∠30°: a = 10·cos 30° = 8.660254, b = 10·sin 30° = 5
    const a = toRect(10, 30, 'deg');
    near(a.re, 8.660254, 1e-7); near(a.im, 5, 1e-12); near(a.deg, 30, 1e-12); near(a.radIn, Math.PI / 6, 1e-12);
    // Radians: 2∠(π/2) = j2, without the rounding noise of cos(π/2)
    const b = toRect(2, Math.PI / 2, 'rad');
    eq(b.re, 0); near(b.im, 2, 1e-12); near(b.deg, 90, 1e-12);
    const c = toRect(5, 180);
    near(c.re, -5, 1e-12); eq(c.im, 0); near(c.deg, 180, 1e-12);
    const d = toRect(5, -90);
    eq(d.re, 0); near(d.im, -5, 1e-12);
    near(toRect(10, -30).im, -5, 1e-12);
    // The angle of the result is the principal one: 400° = 40°, −270° = +90°
    near(toRect(1, 400).deg, 40, 1e-9); near(toRect(1, -270).deg, 90, 1e-9);
    near(toRect(1, 400).radIn, 400 * Math.PI / 180, 1e-12, 'the angle as entered is kept for the steps');
    const z = toRect(0, 45);
    ok(z.ok && z.zero && z.re === 0 && z.im === 0 && z.deg === 0 && z.inv === null, 'zero magnitude');
    ok(!toRect(-1, 0).ok && !toRect(1, NaN).ok && !toRect(Infinity, 0).ok, 'negative magnitude, not a number');
    // There and back, in degrees and in radians
    for (const [re, im] of [[3, 4], [-3, 4], [-3, -4], [3, -4], [0.001, 250], [-1e6, 2], [0, -7], [12, 0]]) {
      const p = toPolar(re, im);
      for (const back of [toRect(p.mag, p.deg, 'deg'), toRect(p.mag, p.rad, 'rad')]) {
        near(back.re, re, 1e-8, `${re} + j${im}: real part`);
        near(back.im, im, 1e-8, `${re} + j${im}: imaginary part`);
      }
    }
  }],

  ['units page: the complex-number mode shows the fields of the chosen direction, labelled in TR and EN', () => {
    const f = (k) => fields.find((x) => x.key === k);
    ok(f('mode').options.some((o) => o.value === 'pol'), 'the mode');
    eq(f('dir').options.map((o) => o.value).join(), 'rp,pr');
    eq(f('dir').default, 'rp');
    eq(f('ang').units.join(), 'deg,rad');
    eq(f('mag').valid, 'nonneg');
    ok(f('re').valid === 'any' && f('im').valid === 'any' && f('ang').valid === 'any', 'negative parts and angles are allowed');
    const shown = (v) => fields.filter((x) => !x.show || x.show(v)).map((x) => x.key).join();
    eq(shown({ mode: 'pol', dir: 'rp' }), 'mode,dir,re,im');
    eq(shown({ mode: 'pol', dir: 'pr' }), 'mode,dir,mag,ang');
    eq(shown({ mode: 'len', dir: 'pr' }), 'mode,len', 'nothing of it in the other modes');
    for (const lang of ['tr', 'en']) {
      const s = page.strings[lang];
      for (const k of ['dir', 're', 'im', 'mag', 'ang']) {
        ok(s[f(k).label], `${lang}: label of ${k}`);
        if (f(k).hint) ok(s[f(k).hint], `${lang}: hint of ${k}`);
        for (const o of f(k).options ?? []) ok(s[o.label], `${lang}: ${o.label}`);
      }
      ok(s.un_mPol, `${lang}: mode label`);
    }
    for (const p of f('ang').presets) ok(p.unit === 'deg' && Number.isFinite(p.value) && p.label.endsWith('°'), `preset ${p.label}`);
  }],

  ['units page: 3 + j4 is 5∠53.13°, 10∠30° is 8.66 + j5, with conjugate and reciprocal', () => {
    inBothLanguages((lang, dec) => {
      const p = show('mode=pol');
      eq(p.ok, true, lang);
      ok(p.text.includes(`5 ∠ 53${dec}1301°`) && p.text.includes(`0${dec}927295 rad`), `${lang}: ${p.text.slice(0, 140)}`);
      ok(p.text.includes('3 + j4'), `${lang}: rectangular form`);
      ok(p.text.includes(`3 − j4 · 5 ∠ −53${dec}1301°`), `${lang}: conjugate: ${p.text.slice(-260)}`);
      ok(p.text.includes(`0${dec}12 − j0${dec}16 · 0${dec}2 ∠ −53${dec}1301°`), `${lang}: reciprocal`);
      ok(new RegExp(`cos θ[^0-9]*0\\${dec}6( |$)`).test(p.text), `${lang}: cos θ`);

      const q = show('mode=pol&dir=pr');
      eq(q.ok, true, lang);
      ok(q.text.includes(`8${dec}66025 + j5`) && q.text.includes('10 ∠ 30°'), `${lang}: ${q.text.slice(0, 140)}`);
      // The same in radians; the real part of j2 is exactly zero.
      const r = show('mode=pol&dir=pr&mag=2&ang=1.5707963267948966&ang_u=rad');
      ok(r.ok && r.text.includes('0 + j2') && r.text.includes('2 ∠ 90°'), `${lang}: ${r.text.slice(0, 140)}`);
      // An angle beyond a full turn is brought back.
      const w = show('mode=pol&dir=pr&mag=1&ang=400');
      ok(w.ok && w.text.includes('1 ∠ 40°'), `${lang}: ${w.text.slice(0, 140)}`);
      for (const x of [p, q, r, w]) ok(!/un_pol|un_step|un_note|NaN|undefined|Infinity|-0( |°)/.test(x.text), `${lang}: ${x.text}`);
    });
  }],

  ['units page: the left half-plane, the imaginary axis and zero are explained', () => {
    inBothLanguages((lang, dec) => {
      const left = show('mode=pol&re=-3&im=4');
      ok(left.text.includes(`5 ∠ 126${dec}87°`) && left.text.includes(lang === 'tr' ? 'sol yarı düzlem' : 'left half-plane'), `${lang}: ${left.text.slice(0, 200)}`);
      ok(show('mode=pol&re=-3&im=-4').text.includes(`5 ∠ −126${dec}87°`), `${lang}: third quadrant`);
      ok(!show('mode=pol&re=3&im=-4').text.includes(lang === 'tr' ? 'sol yarı düzlem' : 'left half-plane'), `${lang}: no such note on the right`);
      const axis = show('mode=pol&re=0&im=-2');
      ok(axis.ok && axis.text.includes('2 ∠ −90°') && axis.text.includes(lang === 'tr' ? 'sanal eksenin' : 'imaginary axis'), `${lang}: ${axis.text.slice(0, 200)}`);
      const back = show('mode=pol&re=-2&im=0');
      ok(back.text.includes('2 ∠ 180°') && back.text.includes(`−0${dec}5 + j0 · 0${dec}5 ∠ 180°`), `${lang}: ${back.text.slice(-200)}`);
      const zero = show('mode=pol&re=0&im=0');
      eq(zero.ok, true, lang);
      ok(zero.html.includes('class="msg warn"') && zero.text.includes('0 ∠ 0°'), `${lang}: ${zero.text.slice(0, 200)}`);
      ok(!zero.text.includes(page.strings[lang].un_polInv) && !zero.text.includes(page.strings[lang].un_polConj), `${lang}: zero has no reciprocal`);
      ok(!/NaN|—|Infinity|\[object/.test(zero.text), `${lang}: ${zero.text}`);
      ok(zero.text.includes('ISO 80000-2'), `${lang}: the steps name a source`);
      // A negative magnitude is refused by its field.
      eq(show('mode=pol&dir=pr&mag=-1').ok, false, lang);
      eq(show('mode=pol&dir=pr&mag=0&ang=45').ok, true, lang);
    });
  }],

  ['units page: the numbers in the steps of both directions give the result shown', () => {
    const before = getLang();
    const links = [
      'mode=pol', 'mode=pol&re=-3&im=4', 'mode=pol&re=-3&im=-4', 'mode=pol&re=3&im=-4', 'mode=pol&re=-2&im=0', 'mode=pol&re=0.5&im=120',
      'mode=pol&dir=pr', 'mode=pol&dir=pr&mag=5&ang=126.87', 'mode=pol&dir=pr&mag=5&ang=-126.87',
      'mode=pol&dir=pr&mag=2&ang=0.75&ang_u=rad', 'mode=pol&dir=pr&mag=50&ang=400',
    ];
    let checked = 0;
    try {
      for (const lang of ['en', 'tr']) {
        setLang(lang);
        for (const link of links) {
          const seen = [];
          stepsTrace.record = (items) => seen.push(...items);
          try { eq(show(link).ok, true, link); } finally { stepsTrace.record = null; }
          // Three steps each: to polar magnitude, radians, degrees; to rectangular radians (unless entered), real, imaginary.
          eq(seen.length, link.includes('ang_u=rad') ? 2 : 3, `${link}: steps`);
          for (const s of seen) {
            ok(s.num && s.res, `${link}: ${s.sym}`);
            const calc = evaluate(s.num);
            const shown = evaluate(s.res);
            ok(agrees(calc, shown, 1e-4) && Math.abs(calc / shown - 1) < 1e-4, `${lang} ${link}: ${s.num} → ${calc}, shown ${s.res}`);
            checked++;
          }
        }
      }
    } finally {
      setLang(before);
    }
    eq(checked, 2 * (10 * 3 + 2));
  }],
];
