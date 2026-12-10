// "Where does this formula come from?" boxes (origin() in ui/calculator.js):
// every calculator on the list shows exactly one, after its calculation
// steps, with a readable derivation in both languages.

import { ok, eq } from '../assert.js';
import { TOOLS } from '../../src/registry.js';
import { dictionaries, registerStrings, setLang, getLang } from '../../src/i18n.js';
import { origin, staticHtml, parseNumber } from '../../src/ui/calculator.js';

const pageById = new Map();
for (const tool of TOOLS) {
  try {
    const page = (await tool.load()).default;
    pageById.set(tool.id, page);
    if (page.strings) registerStrings(page.strings);
  } catch { /* reported by "every module loads" in diagrams.js */ }
}

/** Calculators that explain their main formula. */
const EXPECTED = [
  'trace', 'via', 'fusing', 'impedance', 'crosstalk', 'termination', 'signal', 'stencil', 'landpattern', 'embresistor', 'diffvia', 'linkbudget', 'antenna', 'xtalgm',
  'dcdc', 'thermal', 'thermalvia', 'pdn', 'holdup', 'divider', 'rc', 'led', 'i2c', 'ntc', 'shunt', 'adc', 'hysteresis', 'uart', 'canbit',
];

const fieldsOf = (page) => (page.sections ?? []).flatMap((s) => s.fields);

/** Defaults, plus one variant per option of every choice/select (with the values it sets). */
function variants(page) {
  const raw0 = {};
  const units0 = {};
  for (const f of fieldsOf(page)) {
    raw0[f.key] = f.default === undefined || f.default === null ? '' : String(f.default);
    if (f.type === 'number') units0[f.key] = f.unit ?? f.units?.[0];
  }
  const list = [{ raw: raw0, units: units0, label: 'defaults' }];
  for (const f of fieldsOf(page)) {
    for (const o of f.options ?? []) {
      if (String(o.value) === raw0[f.key]) continue;
      const raw = { ...raw0, [f.key]: String(o.value) };
      const units = { ...units0 };
      for (const [k, val] of Object.entries(o.set ?? {})) {
        const ff = fieldsOf(page).find((x) => x.key === k);
        if (!ff) continue;
        raw[k] = String(val);
        if (ff.type === 'number' && ff.units) units[k] = ff.units.includes(o.set[`${k}_u`]) ? o.set[`${k}_u`] : ff.unit ?? ff.units[0];
      }
      list.push({ raw, units, label: `${f.key}=${o.value}` });
    }
  }
  return list;
}

const BOX = /<details class="block origin">([\s\S]*?)<\/details>/g;
const plain = (html) => html.replace(/<math>[\s\S]*?<\/math>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

export const cases = [
  ['origin: the block is closed, escaped and made of paragraphs and formula lines', () => {
    registerStrings({ tr: { t_orgA: 'Isı <b> dengesi', t_orgB: 'Sınır' }, en: { t_orgA: 'Heat <b> balance', t_orgB: 'Limit' } });
    const html = origin(['t_orgA', { tex: 'P = I^{2} \\cdot R' }, false, 't_orgB'], { refs: ['Source <1>'] });
    ok(html.startsWith('<details class="block origin"><summary>') && !/<details[^>]*\sopen/.test(html), 'closed by default');
    ok(html.includes(`<summary>${dictionaries[getLang()].originTitle}</summary>`), 'title');
    eq((html.match(/<p>/g) ?? []).length, 2, 'two paragraphs, the falsy part is skipped');
    ok(html.includes('&lt;b&gt;') && !html.includes('<b>'), 'paragraph text is escaped');
    ok(html.includes('<div class="origin-eq"><math>') && html.includes('</math></div>'), 'formula line as MathML');
    ok(html.includes('class="refs"') && html.includes('Source &lt;1&gt;'), 'sources, escaped');
    eq(origin([]), '', 'nothing to say, no block');
    eq(origin([false, null, undefined]), '');
  }],

  ['origin: a design report leaves the derivation out', () => {
    registerStrings({ tr: { t_orgA: 'Isı dengesi' }, en: { t_orgA: 'Heat balance' } });
    const page = `<div class="hero">1</div><details class="block steps"><summary>s</summary><ol></ol></details>${origin(['t_orgA', { tex: 'a = b' }])}<table class="kv"></table>`;
    const out = staticHtml(page);
    ok(!out.includes('origin') && out.includes('class="hero"') && out.includes('class="kv"'), 'the block is removed, the rest stays');
    ok(/<details class="block steps" open|<details open class="block steps"|<details open/.test(out), 'the steps are opened');
  }],

  ['origin: every calculator on the list explains its formula after its steps, in TR and EN', () => {
    const before = getLang();
    const problems = [];
    let boxes = 0;
    try {
      for (const id of EXPECTED) {
        const page = pageById.get(id);
        if (!page) { problems.push(`${id}: page did not load`); continue; }
        let shown = 0;
        for (const { raw, units, label } of variants(page)) {
          const v = {};
          for (const f of fieldsOf(page)) v[f.key] = f.type === 'number' ? parseNumber(raw[f.key], f.si) : raw[f.key];
          for (const lang of ['tr', 'en']) {
            setLang(lang);
            const where = `${id} [${label}] (${lang})`;
            let html;
            try {
              const r = page.compute(v, units);
              if (r && r.ok === false) continue; // an invalid result shows its error, not a derivation
              html = page.render(r, v, units);
            } catch (e) { problems.push(`${where}: ${e.message}`); continue; }
            const found = [...html.matchAll(BOX)];
            if (found.length > 1) { problems.push(`${where}: ${found.length} origin blocks`); continue; }
            if (!found.length) {
              // A mode without calculation steps has nothing to derive.
              if (html.includes('class="block steps"')) problems.push(`${where}: steps without an origin block`);
              continue;
            }
            shown++;
            boxes++;
            const body = found[0][1];
            const at = html.indexOf('<details class="block origin">');
            const steps = html.indexOf('class="block steps"');
            if (steps < 0 || at < steps) problems.push(`${where}: the block must follow the calculation steps`);
            if ((body.match(/<math>/g) ?? []).length !== (body.match(/<\/math>/g) ?? []).length) problems.push(`${where}: unbalanced <math>`);
            if (!(body.match(/<div class="origin-eq">/g) ?? []).length) problems.push(`${where}: no formula line`);
            if ((body.match(/<p>/g) ?? []).length < 2) problems.push(`${where}: fewer than two paragraphs`);
            if (/<mi>(frac|sqrt|text|cdot|times|approx|quad|le|ge|pm|to)<\/mi>/.test(body)) problems.push(`${where}: unparsed command in a formula`);
            if (/NaN|undefined|Infinity|\[object/.test(body)) problems.push(`${where}: a missing value`);
            if (/\{[a-zA-Z]+\}/.test(plain(body))) problems.push(`${where}: unfilled placeholder`);
            if (/(^|[\s(])(ok_|warn_|err_)?[a-z0-9]{2,}_org[A-Za-z0-9]*/.test(plain(body))) problems.push(`${where}: untranslated key`);
            const words = plain(body).split(' ').length;
            if (words < 35) problems.push(`${where}: too short to explain anything (${words} words)`);
            if (words > 260) problems.push(`${where}: too long for a box (${words} words)`);
          }
        }
        if (!shown) problems.push(`${id}: no origin block in any mode`);
      }
    } finally {
      setLang(before);
    }
    ok(problems.length === 0, `\n${[...new Set(problems)].slice(0, 24).join('\n')}`);
    ok(boxes >= EXPECTED.length * 2, `expected a box per page and language, found ${boxes}`);
  }],
];
