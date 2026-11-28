// Conductor spacing page (src/pages/spacing.js): the two revisions of
// IPC-2221 Table 6-1, the category codes, and links made before the page had
// a revision selector. The table values themselves are pinned in pcb.js.

import { eq, ok } from '../assert.js';
import { REVISIONS, LOCATIONS, minimumSpacingMm, maxVoltageForSpacing, categoryCode } from '../../src/engine/spacing.js';
import { registerStrings, setLang, getLang } from '../../src/i18n.js';
import { renderStatic } from '../../src/ui/calculator.js';
import page from '../../src/pages/spacing.js';

registerStrings(page.strings);

const fields = page.sections.flatMap((s) => s.fields);
const plain = (html) => html.replace(/<math>[\s\S]*?<\/math>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/&#39;/g, '’').replace(/\s+/g, ' ').trim();
/** The page as a link would open it: the result as text and the values the form holds. */
function show(query) {
  const out = renderStatic(page, query);
  return { ok: out.ok, text: plain(out.resultHtml), html: out.resultHtml };
}
function inTurkish(fn) {
  const before = getLang();
  try { setLang('tr'); fn(); } finally { setLang(before); }
}
function inBothLanguages(fn) {
  const before = getLang();
  try {
    for (const l of ['tr', 'en']) { setLang(l); fn(l); }
  } finally {
    setLang(before);
  }
}

export const cases = [
  ['spacing page: fields, defaults and a label for every revision and category', () => {
    eq(fields.map((f) => f.key).join(), 'mode,rev,loc,V,d');
    const def = Object.fromEntries(fields.map((f) => [f.key, f.default]));
    eq(`${def.mode}/${def.rev}/${def.loc}/${def.V}`, 'spacing/c/ext/48', 'the current revision is the default');
    eq(fields.find((f) => f.key === 'rev').options.map((o) => o.value).join(), REVISIONS.join());
    eq(fields.find((f) => f.key === 'loc').options.map((o) => o.value).join(), LOCATIONS.join());
    ok(!fields.some((f) => f.key === 'cat'), 'the old category field is gone, so new links never carry it');
    for (const lang of ['tr', 'en']) {
      const s = page.strings[lang];
      for (const f of fields) for (const o of f.options ?? []) ok(s[o.label] || o.label === 'mode', `${lang}: ${o.label}`);
      // The option of a renumbered category names both codes.
      for (const loc of LOCATIONS) {
        const label = s[`sp_opt${loc[0].toUpperCase()}${loc.slice(1)}`];
        const [c, b] = [categoryCode('c', loc), categoryCode('b', loc)];
        ok(label.startsWith(`${c} `), `${lang} ${loc}: starts with the IPC-2221C code`);
        if (b !== c) ok(b === null ? /2221C/.test(label) : label.includes(b), `${lang} ${loc}: names the IPC-2221B code`);
        ok(s[`sp_loc${loc[0].toUpperCase()}${loc.slice(1)}`], `${lang} ${loc}: description`);
      }
    }
  }],

  ['spacing page: the default result is the IPC-2221C value, with the other revision next to it', () => {
    inTurkish(() => {
      const d = show('');
      eq(d.ok, true);
      ok(d.text.includes('0,64 mm') && d.text.includes('B2') && d.text.includes('IPC-2221C'), d.text.slice(0, 160));
      ok(/IPC-2221B \(2012\), B2: 0,6 mm/.test(d.text), 'the same category in IPC-2221B');
      ok(d.text.includes('KiCad'), 'the note and the sources say where the table comes from');
      ok(!d.text.includes('eski revizyon'), 'no old-revision warning');
      // Polymer coating at 325 V: 1.6 mm now, 0.8 mm before.
      const p = show('V=325&loc=poly');
      ok(p.text.includes('1,60 mm') && p.text.includes('B4'), p.text.slice(0, 120));
      ok(/IPC-2221B \(2012\), B4: 0,8 mm/.test(p.text));
      // A category the other revision does not have.
      const h = show('V=40&loc=leadhi');
      ok(h.text.includes('0,80 mm') && h.text.includes('A8'), h.text.slice(0, 120));
      ok(/IPC-2221B \(2012\): bu kategori yok/.test(h.text));
      // The table that is shown belongs to the revision.
      ok((d.html.match(/<th scope="col"/g) ?? []).length === 9 && d.html.includes('>A8<'), 'eight category columns');
      const b = show('rev=b');
      ok((b.html.match(/<th scope="col"/g) ?? []).length === 8 && b.html.includes('>A5<') && !b.html.includes('>A8<'), 'seven category columns');
    });
  }],

  ['spacing page: revision b on request, with a warning that it is the earlier one', () => {
    inBothLanguages((lang) => {
      const b = show('rev=b&V=48');
      eq(b.ok, true);
      ok(b.text.includes(lang === 'tr' ? '0,60 mm' : '0.60 mm') && b.text.includes('IPC-2221B'), `${lang}: ${b.text.slice(0, 120)}`);
      ok(b.text.includes(lang === 'tr' ? 'eski revizyondur' : 'earlier revision'), `${lang}: warning`);
      ok(new RegExp(`IPC-2221C \\(2023\\), B2: 0[.,]64 mm`).test(b.text), `${lang}: the IPC-2221C value next to it`);
      ok(!b.text.includes('KiCad'), `${lang}: the IPC-2221B note does not cite KiCad`);
      // IPC-2221B has no category for uncoated leads above 3050 m.
      const none = show('rev=b&loc=leadhi');
      eq(none.ok, false, lang);
      ok(none.text.includes('A8') && none.text.includes('IPC-2221C'), `${lang}: ${none.text}`);
      ok(!/sp_|spacingNoCat/.test(none.text), `${lang}: translated`);
    });
  }],

  ['spacing page: links made before the revision selector keep their category and their values', () => {
    inTurkish(() => {
      // cat=… is an IPC-2221B code; the link opens in IPC-2221B with the category it meant.
      const cases = [
        ['V=325&cat=A5', 'A5', '0,80 mm'], // conformal coating over conductors
        ['V=20&cat=A6', 'A6', '0,25 mm'], // uncoated lead (A7 in IPC-2221C)
        ['V=280&cat=A7', 'A7', '0,80 mm'], // coated lead (A6 in IPC-2221C, where it is 0.4 mm)
        ['V=48&cat=B2', 'B2', '0,60 mm'],
        ['V=325&cat=B4', 'B4', '0,80 mm'],
        ['V=325&cat=B3', 'B3', '12,50 mm'],
        ['V=600&cat=B1', 'B1', '0,50 mm'],
      ];
      for (const [query, code, value] of cases) {
        const r = show(query);
        eq(r.ok, true, query);
        ok(r.text.includes(value) && r.text.includes(`${code} —`) && r.text.includes('IPC-2221B'), `${query}: ${r.text.slice(0, 110)}`);
      }
      const v = show('mode=voltage&d=0.5&cat=B2');
      ok(/30 V/.test(v.text) && v.text.includes('IPC-2221B'), v.text.slice(0, 110));
      // An unknown old code falls back to the default category, still in the old revision.
      const u = show('V=48&cat=ZZ');
      ok(u.text.includes('0,60 mm') && u.text.includes('B2 —') && u.text.includes('IPC-2221B'), u.text.slice(0, 110));
      // Parameters of the new form win over the old one.
      const n = show('V=325&cat=A5&loc=poly&rev=c');
      ok(n.text.includes('1,60 mm') && n.text.includes('B4 —') && n.text.includes('IPC-2221C'), n.text.slice(0, 110));
      // A link of the new form is not touched.
      const c = show('V=325&loc=conf');
      ok(c.text.includes('0,80 mm') && c.text.includes('B5 —') && c.text.includes('IPC-2221C'), c.text.slice(0, 110));
    });
    // The hook itself: it returns the parameters of the new form and leaves others alone.
    const q = (s) => page.legacy(new URLSearchParams(s)).toString();
    eq(q('V=20&cat=A6'), 'V=20&loc=lead&rev=b');
    eq(q('V=20&cat=A7'), 'V=20&loc=leadconf&rev=b');
    eq(q('V=20&loc=lead'), 'V=20&loc=lead');
    eq(q(''), '');
  }],

  ['spacing page: the numbers the lessons quote for IPC-2221C', () => {
    eq(minimumSpacingMm(24, 'ext'), 0.1);
    eq(minimumSpacingMm(48, 'ext'), 0.64);
    eq(minimumSpacingMm(50, 'ext'), 0.64);
    eq(minimumSpacingMm(325, 'ext'), 2.5);
    eq(minimumSpacingMm(600, 'ext'), 3);
    eq(minimumSpacingMm(325, 'exthi'), 12.5);
    eq(minimumSpacingMm(325, 'conf'), 0.8);
    eq(minimumSpacingMm(325, 'inner'), 0.25);
    eq(minimumSpacingMm(325, 'lead'), 1.5);
    eq(maxVoltageForSpacing(0.5, 'ext'), 30);
    // The rows of the lesson's small table: B1, B2, B4, A7.
    const row = (v) => ['inner', 'ext', 'poly', 'lead'].map((l) => minimumSpacingMm(v, l)).join(' ');
    eq(row(30), '0.05 0.1 0.075 0.25');
    eq(row(50), '0.1 0.64 0.3 0.4');
    eq(row(500), '0.25 2.5 1.6 1.5');
  }],

  ['spacing page: every revision and category renders in TR and EN, in both modes', () => {
    inBothLanguages((lang) => {
      for (const rev of REVISIONS) {
        for (const loc of LOCATIONS) {
          const has = categoryCode(rev, loc) !== null;
          for (const query of [`rev=${rev}&loc=${loc}&V=12`, `rev=${rev}&loc=${loc}&V=800`, `mode=voltage&rev=${rev}&loc=${loc}&d=1`, `mode=voltage&rev=${rev}&loc=${loc}&d=0.01`, `mode=voltage&rev=${rev}&loc=${loc}&d=9`]) {
            const r = show(query);
            eq(r.ok, has, `${lang} ${query}`);
            ok(!/NaN|undefined|Infinity|\[object/.test(r.text), `${lang} ${query}: ${r.text.slice(0, 80)}`);
            ok(!/(^|\s)(ok_|warn_|err_)?sp_[A-Za-z]+|spacing[A-Z]\w+/.test(r.text), `${lang} ${query}: untranslated key`);
            if (has) ok(r.text.includes(`${categoryCode(rev, loc)} —`), `${lang} ${query}: the code of the revision`);
          }
          // The drawing never fails, with or without a result.
          const v = { mode: 'spacing', rev, loc, V: 48, d: 0.5 };
          const res = page.compute(v, { V: 'V', d: 'mm' });
          const svg = page.diagram(v, { V: 'V', d: 'mm' }, res);
          ok(svg.startsWith('<svg') && !/NaN|undefined/.test(svg), `${lang} ${rev} ${loc}: drawing`);
        }
      }
    });
  }],
];
