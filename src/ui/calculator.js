// Generic calculator page: declarative fields → form, per-field validation,
// inputs kept in the URL (shareable), live results, summary/print actions.

import { t } from '../i18n.js';
import { esc, unitLabel, fmt } from './format.js';
import { isImperial, getPref, setPref } from '../prefs.js';
import { fromMm } from '../engine/units.js';
import { icon } from './icons.js';
import { addZoomButtons } from './zoom.js';
import { tex, texPlain } from './math.js';
import { nextStepsHtml } from './nextsteps.js';
import { newPlotSel, setPlotChoice, plotBlock, plotBody, plotOut } from './sweep.js';

/*
 Field definitions
   number: { key, type:'number', label, default, units?, unit?, pref?:'length',
             valid?: 'positive'|'nonneg'|'any' (default 'positive'), min?, max?, integer?,
             optional?, si?: true (accept 4k7 / 100n …), presets?: [{ label, value, unit? }],
             hint?, info?, show?(v) }
   choice: { key, type:'choice', label, options:[{ value, label, raw? }], default, info?, show?(v) }
   select: { key, type:'select', label, options:[...], default, info?, show?(v) }
   text:   { key, type:'text', label, default, hint?, info?, show?(v) }  (raw string, max 40 chars)
 `label` may be a function of the current values (returns an i18n key).
 Sections: { title, fields, show?(v), optional?, collapsible?, note? }
*/

const SI = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9 };

/** Parse a user number. Accepts comma decimals; with `si`, also 4k7 / 100n / 2.2u. */
export function parseNumber(text, si = false) {
  let s = String(text ?? '').trim().replace(/\s+/g, '');
  if (s === '') return NaN;
  if (si) {
    // EE notation: 4k7 → 4.7k, 2R2 → 2.2
    const ee = s.match(/^([+-]?\d+)([pnuµμmkKMGR])(\d+)$/);
    if (ee) s = `${ee[1]}.${ee[3]}${ee[2] === 'R' ? '' : ee[2]}`;
    const m = s.match(/^([+-]?[\d.,]+(?:[eE][+-]?\d+)?)([pnuµμmkKMG]?)$/);
    if (!m) return NaN;
    const n = Number(m[1].replace(',', '.'));
    return m[2] ? n * SI[m[2]] : n;
  }
  return Number(s.replace(',', '.'));
}

const labelOf = (f, v) => t(typeof f.label === 'function' ? f.label(v) : f.label);
const optLabel = (o) => (o.raw ? o.label : t(o.label));
const fieldsOf = (page) => page.sections.flatMap((s) => s.fields);

function defaultUnit(f) {
  if (f.pref === 'length' && f.units) {
    const want = isImperial() ? 'mil' : 'mm';
    if (f.units.includes(want)) return want;
  }
  return f.unit ?? f.units?.[0];
}

/**
 * Default text of a number field. Length defaults are written in the field's
 * first unit (mm); when the reader prefers mil they are converted, otherwise a
 * 0.2 mm default would appear as 0.2 mil.
 */
function defaultRaw(f) {
  if (f.default === undefined || f.default === null) return '';
  const declared = f.unit ?? f.units?.[0];
  if (typeof f.default === 'number' && f.pref === 'length' && declared === 'mm' && defaultUnit(f) === 'mil') {
    return String(Number(fromMm(f.default, 'mil').toPrecision(3)));
  }
  return String(f.default);
}

function initialState(page, given) {
  // A page whose fields changed can translate the parameters of links and saved
  // calculations made for its earlier form: legacy(copy) returns the new ones.
  let params = given;
  if (typeof page.legacy === 'function') {
    try {
      params = page.legacy(new URLSearchParams(given)) ?? given;
    } catch {
      params = given;
    }
  }
  const raw = {};
  const units = {};
  for (const f of fieldsOf(page)) {
    const p = params.get(f.key);
    if (f.type === 'number') {
      raw[f.key] = p ?? defaultRaw(f);
      const u = params.get(`${f.key}_u`);
      units[f.key] = f.units?.includes(u) ? u : defaultUnit(f);
    } else if (f.type === 'text') {
      raw[f.key] = (p ?? String(f.default ?? '')).slice(0, 40);
    } else {
      const valid = f.options.some((o) => String(o.value) === p);
      raw[f.key] = valid ? p : String(f.default);
    }
  }
  return { raw, units, open: {} };
}

function values(page, state) {
  const v = {};
  for (const f of fieldsOf(page)) {
    v[f.key] = f.type === 'number' ? parseNumber(state.raw[f.key], f.si) : state.raw[f.key];
  }
  return v;
}

/** Validation message key (+vars) for one number field, or null. */
function fieldError(f, text, n) {
  if (String(text).trim() === '') return f.optional ? null : ['fe_required'];
  if (!Number.isFinite(n)) return ['fe_number'];
  const rule = f.valid ?? 'positive';
  if (rule === 'positive' && !(n > 0)) return ['fe_positive'];
  if (rule === 'nonneg' && n < 0) return ['fe_nonneg'];
  if (f.min !== undefined && n < f.min) return ['fe_min', { min: fmt(f.min) }];
  if (f.max !== undefined && n > f.max) return ['fe_max', { max: fmt(f.max) }];
  if (f.integer && !Number.isInteger(n)) return ['fe_integer'];
  return null;
}

const isVisible = (x, v) => !(x.show && !x.show(v));

/** Validation errors of the visible number fields: field key → [message key, vars]. */
function inputErrors(page, state, v) {
  const errors = new Map();
  for (const s of page.sections) {
    if (!isVisible(s, v)) continue;
    for (const f of s.fields) {
      if (f.type !== 'number' || !isVisible(f, v)) continue;
      const e = fieldError(f, state.raw[f.key], v[f.key]);
      if (e) errors.set(f.key, e);
    }
  }
  return errors;
}

const invalidHtml = () => `<p class="msg-empty">${icon('alert', 18)} ${esc(t('inputsInvalid'))}</p>`;

/**
 * One set of values computed and rendered: the result object, the page's own
 * blocks as HTML and, apart from them, the diagram (placeDiagram puts it in).
 * With invalid inputs nothing is computed.
 */
function resultParts(page, v, units, invalid) {
  // Diagrams receive the result too (undefined while inputs are invalid) so
  // they can draw live values; a failing diagram never breaks the page.
  const res = invalid ? undefined : page.compute(v, units);
  let diagram = '';
  if (page.diagram) {
    try {
      const svg = page.diagram(v, units, res?.ok === false ? undefined : res);
      if (svg) diagram = `<div class="diagram-wrap">${svg}</div>`;
    } catch (err) {
      console.error(err);
    }
  }
  return { res, html: invalid ? invalidHtml() : page.render(res, v, units), diagram };
}

/**
 * Put the diagram into a result element. The answer comes first: the diagram
 * goes after the headline values and their warnings, before the detail tables.
 */
export function placeDiagram(result, diagram) {
  if (!diagram) return;
  let anchor = null;
  for (const el of result.children) {
    if (el.matches('.heroes, .hero, .msg, .msg-empty')) anchor = el; else break;
  }
  if (anchor) anchor.insertAdjacentHTML('afterend', diagram);
  else result.insertAdjacentHTML('afterbegin', diagram);
  addZoomButtons(result.querySelector('.diagram-wrap'));
}

function infoButton(id, f) {
  if (!f.info) return '';
  return `<button type="button" class="info-btn" aria-expanded="false" aria-controls="${id}-info" title="${esc(t('moreInfo'))}">${icon('info', 15)}<span class="sr">${esc(t('moreInfo'))}</span></button>`;
}
function infoPanel(id, f) {
  return f.info ? `<p class="info-text" id="${id}-info" hidden>${esc(t(f.info))}</p>` : '';
}

function renderField(f, state, v) {
  const id = `f-${f.key}`;
  const hintKey = f.hint ?? (f.si ? 'siHint' : null);
  const hint = hintKey ? `<small class="hint" id="${id}-hint">${esc(t(hintKey))}</small>` : '';
  const err = `<small class="field-error" id="${id}-err" hidden></small>`;
  const described = [hintKey && `${id}-hint`, `${id}-err`].filter(Boolean).join(' ');
  const hidden = isVisible(f, v) ? '' : ' hidden';

  if (f.type === 'number') {
    let unitCtl = '';
    if (f.units?.length > 1) {
      unitCtl = `<select class="unit" data-unit="${f.key}" aria-label="${esc(labelOf(f, v))}">${f.units
        .map((u) => `<option value="${u}"${u === state.units[f.key] ? ' selected' : ''}>${esc(unitLabel(u))}</option>`)
        .join('')}</select>`;
    } else if (f.units?.length === 1) {
      unitCtl = `<span class="unit unit-static">${esc(unitLabel(f.units[0]))}</span>`;
    }
    const presets = f.presets?.length
      ? `<div class="presets" role="group" aria-label="${esc(labelOf(f, v))}">${f.presets
          .map((p) => `<button type="button" class="chip" data-preset="${f.key}" data-value="${esc(p.value)}"${p.unit ? ` data-unit-value="${p.unit}"` : ''}>${esc(p.raw === false ? t(p.label) : p.label)}</button>`)
          .join('')}</div>`
      : '';
    return `
      <div class="field" data-field="${f.key}"${hidden}>
        <div class="label-row"><label for="${id}">${esc(labelOf(f, v))}${f.optional ? ` <span class="opt">${esc(t('optional'))}</span>` : ''}</label>${infoButton(id, f)}</div>
        ${infoPanel(id, f)}
        <div class="input-group">
          <input id="${id}" data-key="${f.key}" type="text" inputmode="${f.si ? 'text' : 'decimal'}" autocomplete="off"
                 spellcheck="false" value="${esc(state.raw[f.key])}" aria-describedby="${described}">
          ${unitCtl}
        </div>
        ${presets}${hint}${err}
      </div>`;
  }
  if (f.type === 'text') {
    return `
      <div class="field" data-field="${f.key}"${hidden}>
        <div class="label-row"><label for="${id}">${esc(labelOf(f, v))}</label>${infoButton(id, f)}</div>
        ${infoPanel(id, f)}
        <div class="input-group">
          <input id="${id}" data-key="${f.key}" type="text" autocomplete="off" spellcheck="false" maxlength="40"
                 value="${esc(state.raw[f.key])}"${hintKey ? ` aria-describedby="${id}-hint"` : ''}>
        </div>
        ${hint}
      </div>`;
  }
  if (f.type === 'choice') {
    return `
      <div class="field" data-field="${f.key}"${hidden}>
        <div class="label-row"><span class="label" id="${id}">${esc(labelOf(f, v))}</span>${infoButton(id, f)}</div>
        ${infoPanel(id, f)}
        <div class="segmented" role="radiogroup" aria-labelledby="${id}">
          ${f.options
            .map((o) => {
              const on = String(o.value) === state.raw[f.key];
              return `<button type="button" role="radio" aria-checked="${on}" tabindex="${on ? 0 : -1}" data-choice="${f.key}" data-value="${esc(o.value)}">${esc(optLabel(o))}</button>`;
            })
            .join('')}
        </div>
        ${hint}
      </div>`;
  }
  return `
    <div class="field" data-field="${f.key}"${hidden}>
      <div class="label-row"><label for="${id}">${esc(labelOf(f, v))}</label>${infoButton(id, f)}</div>
      ${infoPanel(id, f)}
      <select id="${id}" data-key="${f.key}"${hintKey ? ` aria-describedby="${id}-hint"` : ''}>
        ${f.options
          .map((o) => `<option value="${esc(o.value)}"${String(o.value) === state.raw[f.key] ? ' selected' : ''}>${esc(optLabel(o))}</option>`)
          .join('')}
      </select>
      ${hint}
    </div>`;
}

function isDefaultField(f, state) {
  const val = state.raw[f.key];
  if (f.type !== 'number') return val === String(f.default);
  return val === defaultRaw(f) && state.units[f.key] === defaultUnit(f);
}

function renderForm(page, state) {
  const v = values(page, state);
  return page.sections
    .map((s, i) => {
      const hidden = isVisible(s, v) ? '' : ' hidden';
      const legend = `${esc(t(s.title))}${s.optional ? ` <span class="opt">${esc(t('optional'))}</span>` : ''}`;
      const body = s.fields.map((f) => renderField(f, state, v)).join('')
        + (s.note ? `<p class="note">${esc(t(s.note))}</p>` : '');
      if (s.collapsible) {
        const open = state.open[i] ?? s.fields.some((f) => !isDefaultField(f, state));
        return `<details class="section collapsible" data-section="${i}"${open ? ' open' : ''}${hidden}>
          <summary>${legend}</summary><div class="section-body">${body}</div></details>`;
      }
      return `<fieldset class="section" data-section="${i}"${hidden}><legend>${legend}</legend>${body}</fieldset>`;
    })
    .join('');
}

/** Arrow-key step: one unit of the second significant digit (25 → 1, 0.3 → 0.01). */
function smartStep(n) {
  if (!Number.isFinite(n) || n === 0) return 1;
  return 10 ** Math.floor(Math.log10(Math.abs(n))) / 10;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* ignore */ }
    ta.remove();
    return ok;
  }
}

function flash(btn, labelKey) {
  const label = btn.querySelector('.btn-label');
  if (!label) return;
  label.textContent = t('copied');
  btn.classList.add('ok');
  setTimeout(() => { label.textContent = t(labelKey); btn.classList.remove('ok'); }, 1400);
}

/** Text summary of visible inputs and results (for pasting into design notes). */
function summaryText(page, root) {
  const lines = [`${t('appName')} — ${t(`tool_${page.id}`)}`, location.href, '', `${t('summaryInputs')}:`];
  root.querySelectorAll('.form .field:not([hidden])').forEach((fe) => {
    if (fe.closest('[hidden]')) return;
    const label = fe.querySelector('label, .label')?.textContent.replace(t('optional'), '').trim();
    const input = fe.querySelector('input[data-key]');
    let value;
    if (input) {
      if (!input.value.trim()) return;
      const unit = fe.querySelector('select.unit')?.selectedOptions[0]?.textContent ?? fe.querySelector('.unit-static')?.textContent ?? '';
      value = `${input.value.trim()} ${unit}`.trim();
    } else if (fe.querySelector('[aria-checked="true"]')) {
      value = fe.querySelector('[aria-checked="true"]').textContent.trim();
    } else {
      value = fe.querySelector('select')?.selectedOptions[0]?.textContent.trim();
    }
    lines.push(`  ${label}: ${value}`);
  });
  lines.push('', `${t('summaryResults')}:`);
  const result = root.querySelector('.result');
  result.querySelectorAll('.hero').forEach((h) => {
    const label = h.querySelector('.hero-label')?.textContent.trim();
    const value = h.querySelector('.hero-value')?.textContent.replace(/\s+/g, ' ').trim();
    const sub = h.querySelector('.hero-sub')?.textContent.trim();
    lines.push(`  ${label}: ${value}${sub ? ` (${sub})` : ''}`);
  });
  result.querySelectorAll('.kv tr').forEach((tr) => {
    lines.push(`  ${tr.querySelector('th').textContent.trim()}: ${tr.querySelector('td').textContent.replace(/\s+/g, ' ').trim()}`);
  });
  const warns = [...result.querySelectorAll('.msg li')].map((li) => `  ! ${li.textContent.trim()}`);
  if (warns.length) lines.push('', `${t('warnings')}:`, ...warns);
  const worked = [...result.querySelectorAll('.steps li[data-plain]')].map((li) => `  ${li.dataset.plain}`);
  if (worked.length) lines.push('', `${t('steps')}:`, ...worked);
  return lines.join('\n');
}

function actionButton(action, iconName, labelKey, titleKey) {
  return `<button type="button" class="btn ghost" data-action="${action}" title="${esc(t(titleKey))}">${icon(iconName, 16)}<span class="btn-label">${esc(t(labelKey))}</span></button>`;
}

/**
 * Mount a calculator page into `root`.
 * page: { id, sections, compute(v, units), render(result, v, units),
 *         diagram?(v, units, result) — result is undefined while inputs are invalid, intro?,
 *         plot? — outputs that can be drawn against one input, see ui/sweep.js }
 */
export function mountCalculator(root, page, params) {
  let state = initialState(page, params);
  // Parameter plot: the reader's choices (kept while the page is open, never
  // written to the URL) and the latest valid result the plot is drawn from.
  let plotSel = newPlotSel();
  let plotFrom = null;
  const plotCtx = () => ({ page, ...plotFrom, sel: plotSel, parse: parseNumber });

  root.innerHTML = `
    <header class="page-head">
      <div class="page-title">
        <h1>${esc(t(`tool_${page.id}`))}</h1>
        <p class="lead">${esc(t(page.intro ?? `tool_${page.id}_desc`))}</p>
        ${page.related?.length ? `<p class="related">${icon('book', 15)}<span>${esc(t('learn_related'))}</span> ${page.related
          .map((l) => `<a href="#/learn/${l.id}">${esc(l.title)}</a>`).join(' · ')}</p>` : ''}
      </div>
      <div class="page-actions" role="toolbar" aria-label="${esc(t('results'))}">
        ${actionButton('copy-link', 'link', 'copyLink', 'copyLinkTitle')}
        ${actionButton('copy-summary', 'copy', 'copySummary', 'copySummaryTitle')}
        ${actionButton('print', 'print', 'print', 'printTitle')}
        ${actionButton('reset', 'reset', 'reset', 'resetTitle')}
      </div>
    </header>
    <div class="print-meta"></div>
    <div class="calc">
      <form class="card form" novalidate autocomplete="off" aria-label="${esc(t('inputs'))}"></form>
      <section class="card result" id="result" aria-live="polite" aria-label="${esc(t('results'))}"></section>
    </div>
    <a class="peek" href="#result" hidden><span class="peek-label"></span><span class="peek-value"></span>${icon('down', 16)}</a>`;

  const form = root.querySelector('form');
  const result = root.querySelector('.result');
  const peek = root.querySelector('.peek');

  const drawForm = () => { form.innerHTML = renderForm(page, state); };

  const syncUrl = () => {
    const q = new URLSearchParams();
    for (const f of fieldsOf(page)) {
      if (isDefaultField(f, state)) continue;
      q.set(f.key, state.raw[f.key]);
      if (f.type === 'number' && f.units?.length > 1) q.set(`${f.key}_u`, state.units[f.key]);
    }
    const qs = q.toString();
    const hash = `#/${page.id}${qs ? `?${qs}` : ''}`;
    if (location.hash !== hash) history.replaceState(null, '', hash);
  };

  const update = () => {
    const v = values(page, state);
    const errors = inputErrors(page, state, v);
    const invalid = errors.size;
    page.sections.forEach((s, i) => {
      const sVisible = isVisible(s, v);
      const sEl = form.querySelector(`[data-section="${i}"]`);
      if (sEl) sEl.hidden = !sVisible;
      for (const f of s.fields) {
        const fe = form.querySelector(`[data-field="${f.key}"]`);
        if (!fe) continue;
        const visible = sVisible && isVisible(f, v);
        fe.hidden = !visible;
        if (typeof f.label === 'function') {
          const lab = fe.querySelector('label, .label');
          if (lab) lab.firstChild.textContent = labelOf(f, v) + (f.optional ? ' ' : ''); // keeps the space before the "optional" badge
        }
        if (f.type !== 'number') continue;
        const input = fe.querySelector('input');
        const errEl = fe.querySelector('.field-error');
        // Only visible number fields have an entry (see inputErrors).
        const e = (visible && errors.get(f.key)) || null;
        input.toggleAttribute('aria-invalid', !!e);
        errEl.hidden = !e;
        errEl.textContent = e ? t(e[0], e[1]) : '';
        // Optional & empty → NaN so compute can skip it.
      }
    });

    // Compute, render, then the diagram (shared with renderStatic below).
    const { res, html, diagram } = resultParts(page, v, state.units, invalid);
    result.innerHTML = html;
    placeDiagram(result, diagram);
    // Plot of one output against one input, under the page's own blocks. It is
    // rebuilt with the result; while it is closed nothing is computed.
    plotFrom = page.plot && !invalid && res && res.ok !== false ? { v, units: { ...state.units }, res } : null;
    if (plotFrom) result.insertAdjacentHTML('beforeend', plotBlock(plotCtx(), getPref('plotOpen') === true));
    // Where this result is usually taken next (links listed in src/nextsteps.js).
    if (!invalid && res && res.ok !== false) {
      result.insertAdjacentHTML('beforeend', nextStepsHtml(page.id, res, v, state.units));
    }
    const hero = result.querySelector('.hero');
    peek.querySelector('.peek-label').textContent = hero?.querySelector('.hero-label')?.textContent ?? '';
    peek.querySelector('.peek-value').textContent = hero?.querySelector('.hero-value')?.textContent.replace(/\s+/g, ' ').trim() ?? '—';
    syncUrl();
  };

  // An option may carry `set: { key: value }` — example values that make sense
  // for it (e.g. switching buck → boost). Values are in the field's first unit,
  // unless the set names another one of the field's units as `<key>_u`.
  const applySet = (key, value) => {
    const f = fieldsOf(page).find((x) => x.key === key);
    const o = f?.options?.find((x) => String(x.value) === value);
    if (!o?.set) return false;
    for (const [k, val] of Object.entries(o.set)) {
      const ff = fieldsOf(page).find((x) => x.key === k);
      if (!ff) continue;
      state.raw[k] = String(val);
      if (ff.type === 'number' && ff.units) {
        const unit = o.set[`${k}_u`];
        state.units[k] = ff.units.includes(unit) ? unit : ff.unit ?? ff.units[0];
      }
    }
    return true;
  };

  form.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.key) state.raw[el.dataset.key] = el.value;
    if (el.dataset.unit) state.units[el.dataset.unit] = el.value;
    if (el.tagName === 'SELECT' && el.dataset.key && applySet(el.dataset.key, el.value)) {
      drawForm();
      form.querySelector(`[data-key="${el.dataset.key}"]`)?.focus();
    }
    update();
  });

  form.addEventListener('click', (e) => {
    const choice = e.target.closest('[data-choice]');
    if (choice) {
      state.raw[choice.dataset.choice] = choice.dataset.value;
      if (applySet(choice.dataset.choice, choice.dataset.value)) {
        drawForm();
        form.querySelector(`[data-choice="${choice.dataset.choice}"][data-value="${choice.dataset.value}"]`)?.focus();
      } else {
        choice.parentElement.querySelectorAll('[data-choice]').forEach((b) => {
          const on = b === choice;
          b.setAttribute('aria-checked', String(on));
          b.tabIndex = on ? 0 : -1;
        });
      }
      update();
      return;
    }
    const preset = e.target.closest('[data-preset]');
    if (preset) {
      const key = preset.dataset.preset;
      state.raw[key] = preset.dataset.value;
      if (preset.dataset.unitValue) state.units[key] = preset.dataset.unitValue;
      const fe = form.querySelector(`[data-field="${key}"]`);
      fe.querySelector('input').value = state.raw[key];
      const sel = fe.querySelector('select.unit');
      if (sel) sel.value = state.units[key];
      update();
      return;
    }
    const info = e.target.closest('.info-btn');
    if (info) {
      const panel = document.getElementById(info.getAttribute('aria-controls'));
      const open = info.getAttribute('aria-expanded') !== 'true';
      info.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
    }
  });

  form.addEventListener('toggle', (e) => {
    const d = e.target.closest?.('details[data-section]');
    if (d) state.open[d.dataset.section] = d.open;
  }, true);

  form.addEventListener('keydown', (e) => {
    const choice = e.target.closest('[data-choice]');
    if (choice && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      const next = ['ArrowRight', 'ArrowDown'].includes(e.key) ? choice.nextElementSibling : choice.previousElementSibling;
      if (next) { next.focus(); next.click(); }
      e.preventDefault();
      return;
    }
    const input = e.target.closest('input[data-key]');
    if (input && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      const f = fieldsOf(page).find((x) => x.key === input.dataset.key);
      const n = parseNumber(input.value, f.si);
      if (!Number.isFinite(n)) return;
      const step = (f.step ?? smartStep(n)) * (e.shiftKey ? 10 : 1);
      let next = n + (e.key === 'ArrowUp' ? step : -step);
      next = Number(next.toPrecision(10));
      if ((f.valid ?? 'positive') === 'positive' && next <= 0) return;
      if (f.valid === 'nonneg' && next < 0) next = 0;
      // Keep the decimal separator the user typed.
      input.value = input.value.includes(',') ? String(next).replace('.', ',') : String(next);
      state.raw[f.key] = input.value;
      update();
      e.preventDefault();
    }
  });
  form.addEventListener('submit', (e) => e.preventDefault());

  // Pointing at a symbol in the "where" list of the calculation steps marks
  // the input it comes from.
  const mark = (e, on) => {
    const key = e.target.closest?.('[data-hl]')?.dataset.hl;
    if (key) form.querySelector(`[data-field="${key}"]`)?.classList.toggle('hl', on);
  };
  result.addEventListener('mouseover', (e) => mark(e, true));
  result.addEventListener('mouseout', (e) => mark(e, false));

  // Plot controls sit in the result, outside the form, and never call
  // update(): a range end or the output redraws the chart area only, so the
  // input being typed in stays in the document with its focus and caret.
  // Choosing another input also changes the range fields, so the block's
  // content is rebuilt and focus is put back on that select.
  result.addEventListener('input', (e) => {
    const el = e.target.closest?.('[data-plot]');
    const body = el?.closest('.plot-body');
    if (!body || !plotFrom) return;
    setPlotChoice(plotSel, el.dataset.plot, el.value);
    if (el.dataset.plot === 'x') {
      body.innerHTML = plotBody(plotCtx());
      body.querySelector('[data-plot="x"]')?.focus();
    } else {
      const out = body.querySelector('.plot-out');
      if (out) out.innerHTML = plotOut(plotCtx());
    }
  });
  // Open / closed is remembered like the calculation steps (the block is
  // redrawn with every result); the chart is first computed when it is opened.
  result.addEventListener('toggle', (e) => {
    const d = e.target;
    if (!d.matches?.('details.plot')) return;
    if ((getPref('plotOpen') === true) !== d.open) setPref('plotOpen', d.open);
    const body = d.querySelector('.plot-body');
    if (d.open && plotFrom && body && !body.firstElementChild) body.innerHTML = plotBody(plotCtx());
  }, true);

  result.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-copy]');
    if (!btn) return;
    if (await copyText(btn.dataset.copy)) {
      btn.classList.add('ok');
      setTimeout(() => btn.classList.remove('ok'), 1200);
    }
  });

  root.querySelector('.page-actions').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    switch (btn.dataset.action) {
      case 'reset':
        state = initialState(page, new URLSearchParams());
        plotSel = newPlotSel();
        drawForm();
        update();
        break;
      case 'copy-link':
        if (await copyText(location.href)) flash(btn, 'copyLink');
        break;
      case 'copy-summary':
        if (await copyText(summaryText(page, root))) flash(btn, 'copySummary');
        break;
      case 'print': {
        const meta = root.querySelector('.print-meta');
        meta.textContent = `${t('printedAt')}: ${new Date().toLocaleString()} · ${location.href}`;
        window.print();
        break;
      }
      default:
    }
  });

  // Mobile: show a result bar while the result card is off-screen.
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([entry]) => {
      peek.hidden = entry.isIntersecting || window.innerWidth > 900;
    }, { threshold: 0.05 });
    io.observe(result);
  }

  drawForm();
  update();
}

// ---------------------------------------------------------------------------
// Static rendering: a calculation without its form (design report).
// ---------------------------------------------------------------------------

/** The visible fields as the reader filled them in: label, value text, unit, error. */
function staticInputs(page, state, v, errors) {
  const out = [];
  for (const s of page.sections) {
    if (!isVisible(s, v)) continue;
    for (const f of s.fields) {
      if (!isVisible(f, v)) continue;
      const raw = String(state.raw[f.key] ?? '').trim();
      const e = errors.get(f.key);
      let value = raw;
      let unit = '';
      if (f.type === 'number') {
        if (!raw && !e) continue; // an optional field left empty
        if (f.units?.length) unit = unitLabel(state.units[f.key]);
      } else if (f.type === 'text') {
        if (!raw) continue;
      } else {
        const o = f.options.find((x) => String(x.value) === state.raw[f.key]);
        if (o) value = optLabel(o);
      }
      out.push({ key: f.key, label: labelOf(f, v), value, unit, error: e ? t(e[0], e[1]) : '' });
    }
  }
  return out;
}

const shorten = (s, n = 60) => (s.length > n ? `${s.slice(0, n)}…` : s);

function inputsListHtml(inputs) {
  if (!inputs.length) return '';
  return `<dl class="inputs-list">${inputs.map((x) => `<div${x.error ? ' class="bad"' : ''}><dt>${esc(x.label)}</dt><dd>${esc(shorten(x.value) || '—')}${
    x.unit ? ` <span class="u">${esc(x.unit)}</span>` : ''}${x.error ? ` <small class="field-error">${esc(x.error)}</small>` : ''}</dd></div>`).join('')}</dl>`;
}

/**
 * A result for reading, not for working in: buttons, button-style links and
 * form controls are taken out, and every collapsible block (calculation
 * steps, formula) is open whatever the reader's `stepsOpen` preference says.
 * Works on the HTML the pages build themselves, where every attribute value
 * is escaped, so a tag never contains a bare ">".
 */
export function staticHtml(html) {
  return String(html ?? '')
    // A design record shows what was calculated, not the textbook derivation.
    .replace(/<details class="block origin">[\s\S]*?<\/details>/g, '')
    .replace(/<button\b[^>]*>[\s\S]*?<\/button>/g, '')
    .replace(/<a\b[^>]*\sclass="btn\b[^>]*>[\s\S]*?<\/a>/g, '')
    .replace(/<select\b[^>]*>[\s\S]*?<\/select>/g, '')
    .replace(/<textarea\b[^>]*>[\s\S]*?<\/textarea>/g, '')
    .replace(/<input\b[^>]*>/g, '')
    .replace(/<details\b(?![^>]*\sopen\b)/g, '<details open');
}

/**
 * A calculation as static HTML: the same parsing, validation, compute, render
 * and diagram as mountCalculator, without a form, listeners, the parameter
 * plot or the next-step links, and without touching the address.
 *
 *   renderStatic(page, params, { values }?)
 *     → { ok, inputs, inputsHtml, resultHtml, diagramHtml }
 *
 * `params` are the URL parameters the calculator keeps (URLSearchParams or a
 * query string, e.g. a saved calculation). Parameters the page no longer has
 * are ignored and missing ones take their defaults, as on the page itself.
 * `values` is for a page that keeps its own state (page.mount): the state its
 * own parser made of the parameters is handed to compute / render / diagram
 * as it is, and there is no field list.
 *
 * ok          false when a field is invalid, the page reports an error or throws
 * inputs      [{ key, label, value, unit, error }] of the visible fields
 * inputsHtml  the same as a <dl class="inputs-list"> ('' without fields)
 * resultHtml  what the result card shows (headline values, messages, tables,
 *             steps); with invalid inputs the calculator's own message
 * diagramHtml the drawing, apart: placeDiagram(element, diagramHtml) puts it
 *             where the calculator shows it and adds the enlarge button
 */
export function renderStatic(page, params, { values: own } = {}) {
  const none = { ok: false, inputs: [], inputsHtml: '', resultHtml: '', diagramHtml: '' };
  if (typeof page?.compute !== 'function' || typeof page.render !== 'function' || !Array.isArray(page.sections)) return none;
  const query = params instanceof URLSearchParams ? params : new URLSearchParams(typeof params === 'string' ? params : '');
  try {
    const state = initialState(page, query);
    const v = own ?? values(page, state);
    const errors = own ? new Map() : inputErrors(page, state, v);
    const inputs = own ? [] : staticInputs(page, state, v, errors);
    let parts;
    try {
      parts = resultParts(page, v, state.units, errors.size);
    } catch (err) {
      // Stored values the page cannot work with: its "cannot calculate" line.
      console.error(err);
      parts = { res: undefined, html: invalidHtml(), diagram: '' };
    }
    return {
      ok: !errors.size && !!parts.res && parts.res.ok !== false,
      inputs,
      inputsHtml: inputsListHtml(inputs),
      resultHtml: staticHtml(parts.html),
      diagramHtml: staticHtml(parts.diagram),
    };
  } catch (err) {
    console.error(err);
    return { ...none, resultHtml: invalidHtml() };
  }
}

// ---------------------------------------------------------------------------
// Result building helpers (return HTML strings).
// ---------------------------------------------------------------------------

export function messages(kind, keys, vars) {
  if (!keys?.length) return '';
  const cls = kind === 'error' ? 'msg error' : kind === 'ok' ? 'msg ok' : 'msg warn';
  const prefix = kind === 'error' ? 'err' : kind === 'ok' ? 'ok' : 'warn';
  return `<ul class="${cls}">${keys
    .map((k) => `<li>${icon(kind === 'ok' ? 'check' : 'alert', 16)}<span>${esc(t(`${prefix}_${k}`, vars?.[k]))}</span></li>`)
    .join('')}</ul>`;
}

/**
 * Big headline value. `value` is HTML (number + <span class="u">unit</span>),
 * `copy` is the plain text copied by the copy button.
 */
export function hero(label, value, secondary = '', copy = '') {
  const plain = copy || value.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  return `
    <div class="hero">
      <div class="hero-label">${esc(t(label))}</div>
      <div class="hero-row">
        <div class="hero-value">${value}</div>
        <button type="button" class="copy-btn" data-copy="${esc(plain)}" title="${esc(t('copyValue'))}" aria-label="${esc(t('copyValue'))}">${icon('copy', 16)}</button>
      </div>
      ${secondary ? `<div class="hero-sub">${secondary}</div>` : ''}
    </div>`;
}

/** Several headline values side by side: items = [[label, valueHtml, sub?], …] */
export function heroes(items) {
  return `<div class="heroes">${items.filter(Boolean).map(([l, v, s]) => hero(l, v, s)).join('')}</div>`;
}

/** Key/value table. items = [[labelKey, valueHtml, strong?, rawLabel?], …] */
export function rows(items) {
  const body = items
    .filter(Boolean)
    .map(([label, value, strong, raw]) => `<tr${strong ? ' class="strong"' : ''}><th scope="row">${raw ? esc(label) : esc(t(label))}</th><td>${value}</td></tr>`)
    .join('');
  return `<table class="kv"><tbody>${body}</tbody></table>`;
}

export function block(title, inner, raw = false) {
  return `<div class="block"><h2>${raw ? esc(title) : esc(t(title))}</h2>${inner}</div>`;
}

/** Formula block; `noteKey` adds an explanatory paragraph, `refs` a source list. */
export function formulaBlock(lines, noteKey, refs) {
  const note = noteKey ? `<p class="note">${esc(t(noteKey))}</p>` : '';
  const src = refs?.length ? `<p class="refs">${refs.map(esc).join(' · ')}</p>` : '';
  return `<details class="block formula-block"><summary>${esc(t('formula'))} · ${esc(t('methodology'))}</summary>
    <pre class="formula">${lines.map(esc).join('\n')}</pre>${note}${src}</details>`;
}

// Test hook: when `record` is set, every steps() call hands it the list of steps.
export const stepsTrace = { record: null };

/**
 * Worked calculation, shown open right under the result so the reader sees
 * where the number comes from: each step is the formula in symbols, the same
 * formula with the reader's values, and the result.
 *
 *   steps([{ label?: i18nKey, labelRaw?: text,
 *            sym: 'V_{out} = V_{in} \\cdot \\frac{R_2}{R_1 + R_2}',
 *            num: `${tx('3,3 V')} \\cdot \\frac{${tx('10 kΩ')}}{…}`,   // optional
 *            res: tx('1,65 V'),                                        // optional
 *            note?: i18nKey }, …],
 *         { note?: i18nKey, refs?: [source, …],
 *           where?: [[symbolTex, labelKey, fieldKey?], …] })
 *
 * sym / num / res use the notation of ui/math.js; wrap formatted values with
 * tx(). `where` lists what each symbol stands for (and which input it is).
 * Falsy steps are skipped, so conditions can be written inline.
 */
export function steps(items, { note, refs, where } = {}) {
  stepsTrace.record?.(items.filter(Boolean));
  const list = items.filter(Boolean).map((s) => {
    const label = s.labelRaw ?? (s.label ? t(s.label) : '');
    const parts = [s.sym, s.num, s.res];
    let first = true;
    const eq = parts.map((p, i) => {
      if (!p) return '';
      const m = tex(first ? p : `= ${p}`);
      first = false;
      return i === 2 ? `<span class="step-res">${m}</span>` : m;
    }).join('');
    const plain = parts.filter(Boolean).map(texPlain).join(' = ');
    return `<li data-plain="${esc(label ? `${label}: ${plain}` : plain)}">${label ? `<div class="step-label">${esc(label)}</div>` : ''}
      <div class="step-eq">${eq}</div>${s.note ? `<p class="step-note">${esc(t(s.note))}</p>` : ''}</li>`;
  }).join('');
  const legend = where?.length
    ? `<dl class="step-where">${where.filter(Boolean).map(([sym, labelKey, field]) => `<div${field ? ` data-hl="${esc(field)}"` : ''}><dt>${tex(sym)}</dt><dd>${esc(t(labelKey))}</dd></div>`).join('')}</dl>`
    : '';
  const src = refs?.length ? `<p class="refs">${refs.map(esc).join(' · ')}</p>` : '';
  const open = getPref('stepsOpen') !== false;
  return `<details class="block steps"${open ? ' open' : ''}><summary>${esc(t('steps'))}</summary>
    <ol class="step-list">${list}</ol>${legend}${note ? `<p class="note">${esc(t(note))}</p>` : ''}${src}</details>`;
}

/** Rough printed length of a formula source: commands, braces and spacing do not count. */
const eqLength = (src) => src.replace(/\\[a-zA-Z]+|[{}_^\s]/g, '').length;

/** The relations of one link: "a = b = c" → ["a", "= b", "= c"], outside braces and parentheses. */
function eqRelations(src) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === '{' || ch === '(') depth++;
    else if (ch === '}' || ch === ')') depth = Math.max(0, depth - 1);
    if (depth === 0 && (ch === '=' || ch === '≈' || src.startsWith('\\approx', i)) && cur.trim()) {
      out.push(cur.trim());
      cur = '';
    }
    cur += ch;
  }
  out.push(cur.trim());
  return out.filter(Boolean);
}

/**
 * The pieces a formula line may wrap at: "\to", "\quad" and ", " outside
 * braces and parentheses; a long piece also breaks before its "=" signs.
 */
function eqLinks(src) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === '{' || ch === '(') depth++;
    else if (ch === '}' || ch === ')') depth = Math.max(0, depth - 1);
    if (depth === 0 && src.startsWith('\\to ', i)) {
      out.push(cur.trim());
      cur = '\\to ';
      i += 3;
    } else if (depth === 0 && src.startsWith('\\quad', i)) {
      out.push(cur.trim());
      cur = '';
      i += 4;
    } else if (depth === 0 && ch === ',' && src[i + 1] === ' ') {
      out.push(`${cur.trim()},`);
      cur = '';
      i += 1;
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out.filter(Boolean).flatMap((link) => (eqLength(link) > 24 ? eqRelations(link) : [link]));
}

/**
 * "Where does this formula come from?" — a short derivation of the page's main
 * formula and the limits of its validity, shown closed under the steps.
 *
 *   origin(['xx_orgIdea', { tex: 'V = L \\cdot \\frac{ΔI}{Δt}' }, 'xx_orgLimits'], { refs })
 *
 * parts: i18n keys (one paragraph each) and { tex } formula lines in the
 * notation of ui/math.js, in reading order; falsy parts are skipped.
 */
export function origin(parts, { refs } = {}) {
  const body = parts.filter(Boolean).map((p) => (typeof p === 'string'
    ? `<p>${esc(t(p))}</p>`
    // A chain "a = b → c = d" or a list "a = b, c = d" becomes one formula per
    // link, so that it wraps in the narrow result column instead of scrolling.
    : `<div class="origin-eq">${eqLinks(p.tex).map(tex).join('')}</div>`)).join('');
  if (!body) return '';
  const src = refs?.length ? `<p class="refs">${refs.map(esc).join(' · ')}</p>` : '';
  return `<details class="block origin"><summary>${esc(t('originTitle'))}</summary><div class="origin-body">${body}${src}</div></details>`;
}

export function invalid(errors) {
  return `<p class="msg-empty">${icon('alert', 18)} ${esc(t('inputsInvalid'))}</p>${messages('error', errors)}`;
}

/** Pass/fail badge row used by rule checks. */
export function checks(items) {
  // ok: true = passes, false = fails, 'warn' = passes with a caution, null = not applicable.
  const look = (ok) => (ok === null ? ['na', 'dash'] : ok === 'warn' ? ['warn', 'alert'] : ok ? ['pass', 'check'] : ['fail', 'x']);
  return `<ul class="checks">${items.filter(Boolean).map(([ok, labelHtml, detail]) => `
    <li class="${look(ok)[0]}">${icon(look(ok)[1], 16)}
      <span><b>${labelHtml}</b>${detail ? `<small>${detail}</small>` : ''}</span></li>`).join('')}</ul>`;
}
