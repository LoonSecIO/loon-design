/* loon-probe: evidence for the countable rules in LoonSec's design principles
   (guide/principles.md). Run it in a page: paste it into the console, pass it to a browser
   automation tool's "run JavaScript", or load it with Playwright's addInitScript. Then:

     loonProbe.survey()   what the page shows now: choices per form, pressable controls with
                          no pressed or focus style, contrast, type sizes, target sizes
     loonProbe.watch()    start recording presses, choices, page changes and requests
     ...use the page as a person would...
     loonProbe.report()   what happened, measured against the thresholds below

   It reads and listens. It changes nothing on the page and sends nothing anywhere. A
   navigation unloads it, so load it again on the next page. Every finding is a candidate:
   look at the control before you report it. */
(() => {
  'use strict';
  // Milliseconds, and a count. Held equal to tokens/design.json by tests/test_critique.py.
  const RULES = {"acknowledge": 100, "quiet": 300, "comfort": 500, "explain": 2000, "measure": 10000, "release": 60000, "choices": 4};

  const PRESSABLE = 'button, [role="button"], a[href], summary, input[type="submit"], input[type="button"], input[type="reset"], [role="switch"], [role="tab"], [role="menuitem"], [role="link"]';
  const CHOICE = 'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="image"]), select, textarea, [contenteditable=""], [contenteditable="true"], [role="switch"], [role="checkbox"], [role="radio"], [role="combobox"], [role="listbox"], [role="slider"], [role="spinbutton"], [role="textbox"]';
  const ANSWER = '[aria-live], [role="status"], [role="alert"], output, progress, [role="progressbar"]';
  const BUSY = 'progress, [role="progressbar"], [aria-busy="true"], [role="status"], [role="alert"]';
  const LIMIT = 25;

  const visible = (el) => (el.checkVisibility ? el.checkVisibility({ checkVisibilityCSS: true }) : el.getClientRects().length > 0);
  const enabled = (el) => !el.disabled && el.getAttribute('aria-disabled') !== 'true';
  const clip = (text, n = 48) => { const t = (text || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };

  // A field is named by its label, never by its value: what a person typed stays on the page.
  function describe(el) {
    const field = el.matches('input, select, textarea, [contenteditable]') && !el.matches('input[type="submit"], input[type="button"], input[type="reset"]');
    const label = clip(el.getAttribute('aria-label')
      || (field ? (el.labels && el.labels[0] && el.labels[0].innerText.replace(el.tagName === 'SELECT' ? el.innerText : '', '')) || el.getAttribute('placeholder') || el.getAttribute('name') || el.getAttribute('type') : el.innerText || el.value)
      || el.getAttribute('title') || el.getAttribute('name'));
    const classes = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    return { label, where: el.tagName.toLowerCase() + (el.id ? '#' + el.id : classes) };
  }

  // ---- Rule 2, at rest: does a stylesheet give this control a pressed and a focus style?

  function splitSelectors(text) {
    const out = []; let depth = 0; let start = 0;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === '(' || c === '[') depth++;
      else if (c === ')' || c === ']') depth--;
      else if (c === ',' && depth === 0) { out.push(text.slice(start, i)); start = i + 1; }
    }
    out.push(text.slice(start));
    return out.map((s) => s.trim()).filter(Boolean);
  }

  function stateSelectors() {
    const states = { pressed: /(?<!\\):active/g, hover: /(?<!\\):hover/g, focus: /(?<!\\):focus(-visible|-within)?/g };
    const found = { pressed: [], hover: [], focus: [], outlineOff: [] };
    let unreadable = 0;
    const walk = (rules, parent) => {
      for (const rule of rules) {
        let own = parent;
        if (typeof rule.selectorText === 'string') {
          const text = rule.selectorText;
          own = !parent ? text : text.includes('&') ? text.replaceAll('&', `:is(${parent})`) : `:is(${parent}) ${text}`;
          const off = rule.style && (rule.style.outlineStyle === 'none' || parseFloat(rule.style.outlineWidth) === 0 || rule.style.outlineColor === 'transparent');
          for (const selector of splitSelectors(own)) {
            if (off && !/(?<!\\):focus/.test(selector)) found.outlineOff.push(selector.replace(/::[\w-]+(\([^)]*\))?/g, '').trim() || '*');
            for (const [state, pattern] of Object.entries(states)) {
              pattern.lastIndex = 0;
              if (!pattern.test(selector)) continue;
              const bare = selector.replace(pattern, '').replace(/::[\w-]+(\([^)]*\))?/g, '').trim();
              found[state].push(bare === '' || /^[>+~]/.test(bare) ? '*' + bare : bare);
            }
          }
        }
        if (rule.cssRules && rule.cssRules.length) walk(rule.cssRules, own);
      }
    };
    for (const sheet of [...document.styleSheets, ...(document.adoptedStyleSheets || [])]) {
      try { walk(sheet.cssRules, ''); } catch { unreadable++; }
    }
    return { found, unreadable };
  }

  function styled(el, selectors, self = false) {
    for (const selector of selectors) {
      try { if (el.matches(selector) || (!self && el.querySelector(selector))) return true; } catch { /* a selector this page's engine rejects */ }
    }
    return false;
  }

  // ---- Readable by rule: contrast, with the opacity of every dimmed ancestor counted in.

  function parseColour(text) {
    const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(text || '');
    if (!m) return null;
    const alpha = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return [Number(m[1]), Number(m[2]), Number(m[3]), alpha];
  }
  const over = (top, under) => top.slice(0, 3).map((v, i) => v * top[3] + under[i] * (1 - top[3])).concat(1);
  const luminance = (c) => c.slice(0, 3).map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; })
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

  function ground(el) {
    const layers = []; let opacity = 1; let overImage = false;
    for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
      const style = getComputedStyle(node);
      opacity *= parseFloat(style.opacity);
      if (style.backgroundImage !== 'none') overImage = true;   // measured against the colour beneath: an estimate
      const colour = parseColour(style.backgroundColor);
      if (!colour) return { unknown: true, opacity };
      if (colour[3] > 0) layers.push(colour);
      if (colour[3] === 1) break;
    }
    let colour = [255, 255, 255, 1];   // the canvas, when nothing opaque is found
    for (const layer of layers.reverse()) colour = over(layer, colour);
    return { colour, opacity, overImage };
  }

  function readability() {
    const low = new Map(); const small = new Map(); let measured = 0; let unknown = 0; let overImage = 0;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    for (let node = walker.nextNode(); node && measured < 800; node = walker.nextNode()) {
      const el = node.parentElement;
      if (!el || seen.has(el) || !node.nodeValue.trim() || !visible(el)) continue;
      if (el.closest('script, style, noscript, template')) continue;
      seen.add(el);
      const style = getComputedStyle(el);
      const size = parseFloat(style.fontSize);
      const mono = /mono|courier|consolas|menlo/i.test(style.fontFamily);
      if (size < 11 || (mono && size < 12)) {
        const key = `${size}px${mono ? ' mono' : ''}`;
        if (!small.has(key)) small.set(key, { size: key, count: 0, example: describe(el) });
        small.get(key).count++;
      }
      const ink = parseColour(style.color);
      const under = ground(el);
      if (!ink || under.unknown) { unknown++; continue; }
      measured++; if (under.overImage) overImage++;
      const shown = over([ink[0], ink[1], ink[2], ink[3] * under.opacity], under.colour);
      const [lo, hi] = [luminance(shown), luminance(under.colour)].sort((a, b) => a - b);
      const ratio = (hi + 0.05) / (lo + 0.05);
      const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      const needed = large ? 3 : 4.5;
      if (ratio + 0.005 >= needed) continue;
      const key = `${hex(shown)} on ${hex(under.colour)} ${needed} ${under.overImage}`;
      if (!low.has(key)) low.set(key, { text: hex(shown), ground: hex(under.colour), ratio: Math.round(ratio * 100) / 100, needed, dimmedBy: under.opacity < 1 ? under.opacity : undefined, overImage: under.overImage || undefined, count: 0, example: describe(el) });
      low.get(key).count++;
    }
    return { measured, overImage, unknownGround: unknown, lowContrast: [...low.values()].sort((a, b) => a.ratio - b.ratio).slice(0, LIMIT), belowTypeFloor: [...small.values()].slice(0, LIMIT) };
  }

  // ---- Rule 1, at rest: how many unset choices sit in a row before anything can answer?

  function choicesAtRest() {
    const groups = [...document.querySelectorAll('form, [role="form"], dialog[open], [role="dialog"]')].filter(visible);
    const grouped = new Set(groups.flatMap((g) => [...g.querySelectorAll(CHOICE)]));
    const loose = [...document.querySelectorAll(CHOICE)].filter((el) => !grouped.has(el));
    const measure = (name, root, members) => {
      const marks = root ? [...root.querySelectorAll(`${CHOICE}, ${ANSWER}, ${PRESSABLE}`)] : members;
      const radios = new Set(); let run = 0; let longest = 0; let total = 0; let preset = 0;
      for (const el of marks) {
        if (!visible(el)) continue;
        if (!el.matches(CHOICE)) { run = 0; continue; }           // an answer, or a button that asks for one
        if (!enabled(el) || el.readOnly) continue;
        if (el.type === 'radio') { if (radios.has(el.name)) continue; radios.add(el.name); }
        total++;
        const group = el.type === 'radio' && el.name ? [...document.getElementsByName(el.name)] : [el];
        const hasDefault = el.type === 'checkbox' || el.getAttribute('role') === 'switch' ? true
          : el.type === 'radio' ? group.some((r) => r.checked)
          : Boolean(el.value && String(el.value).trim());
        if (hasDefault) { preset++; continue; }
        run++; longest = Math.max(longest, run);
      }
      return { group: name, choices: total, alreadySet: preset, longestUnansweredRun: longest, overLimit: longest > RULES.choices };
    };
    const title = (g) => clip(g.getAttribute('aria-label') || g.querySelector('h1, h2, h3, legend')?.innerText || '', 32);
    const out = groups.map((g) => measure(title(g) ? `${describe(g).where} “${title(g)}”` : describe(g).where, g));
    if (loose.length) out.push(measure('controls outside any form or dialog', null, loose));
    return out.filter((g) => g.choices > 0);
  }

  function survey() {
    const { found, unreadable } = stateSelectors();
    const pressables = [...document.querySelectorAll(PRESSABLE)].filter(visible);
    const noPressed = []; const noFocus = []; const smallTargets = []; const silentDisabled = []; let linksNoPressed = 0; let browserRingOnly = 0;
    for (const el of pressables) {
      if (!enabled(el)) {
        if (!el.getAttribute('aria-describedby') && !el.getAttribute('title')) silentDisabled.push(describe(el));
        continue;
      }
      const link = el.matches('a[href]:not([role="button"])');           // a link answers by navigating
      if (!styled(el, found.pressed)) { if (link) linksNoPressed++; else noPressed.push(describe(el)); }
      if (!styled(el, found.focus)) { if (styled(el, found.outlineOff, true)) noFocus.push(describe(el)); else browserRingOnly++; }
      const box = el.getBoundingClientRect();
      const inline = el.matches('a[href]') && getComputedStyle(el).display === 'inline';
      if (!inline && (box.width < 24 || box.height < 24)) smallTargets.push({ ...describe(el), size: `${+box.width.toFixed(1)}×${+box.height.toFixed(1)}` });
    }
    const cap = (list) => ({ count: list.length, first: list.slice(0, LIMIT) });
    return {
      page: location.pathname,
      rules: RULES,
      rule1_choices: choicesAtRest(),
      rule2_pressables: {
        total: pressables.length,
        noPressedStyle: cap(noPressed),
        linksWithNoPressedStyle: linksNoPressed,
        focusRingRemoved: cap(noFocus),
        browserFocusRingOnly: browserRingOnly,
        disabledWithoutReason: cap(silentDisabled),
        stylesheetsNotReadable: unreadable,
      },
      readable: { ...readability(), targetsUnder24px: cap(smallTargets) },
      note: 'Candidates, not verdicts, for the page as it is now: run it again in each theme, width and state. A control can show its pressed state through script, and a native control has a system one. focusRingRemoved means a rule turns the outline off and no focus rule replaces it; browserFocusRingOnly counts controls that keep the ring the browser draws and lack the design system ring. Contrast marked overImage is measured against the colour under the image. A target under 24 px passes when it has 24 px of clear space around it.',
    };
  }

  // ---- Rules 1 to 3, in use: what the page did after each press and each choice.

  let rec = null;

  function watch() {
    if (rec) return 'Already watching. Call loonProbe.report().';
    rec = { presses: [], run: [], runs: [], requests: [], lastChoice: null, lastChoiceAt: 0 };
    const pressOf = (event) => (event.target instanceof Element ? event.target.closest(PRESSABLE) : null);
    const press = (event) => {
      const el = pressOf(event);
      if (!el) return;
      const now = performance.now();
      const last = rec.presses[rec.presses.length - 1];
      if (last && last.el === el && now - last.at < 700) return;          // pointerdown, then its click
      rec.presses.push({ el, what: describe(el), at: now, changes: [], signs: {} });
    };
    const key = (event) => { if (event.key === 'Enter' || event.key === ' ') press(event); };
    // A jump link answers by moving the page.
    const moved = () => {
      const open = rec.presses[rec.presses.length - 1];
      if (!open) return;
      const at = Math.round(performance.now() - open.at);
      if (!('moved' in open.signs)) open.signs.moved = at;
      if (open.changes.length < 200) open.changes.push(at);
    };
    const choice = (event) => {
      const el = event.target instanceof Element ? event.target.closest(CHOICE) : null;
      if (!el || rec.run.includes(el)) { rec.lastChoice = el || rec.lastChoice; return; }
      rec.run.push(el); rec.lastChoice = el; rec.lastChoiceAt = performance.now();
    };
    const mutated = (records) => {
      const now = performance.now();
      const open = rec.presses[rec.presses.length - 1];
      const sign = (name) => { if (open && !(name in open.signs)) open.signs[name] = Math.round(now - open.at); };
      let answered = false; let changed = false;
      for (const r of records) {
        const target = r.target.nodeType === 1 ? r.target : r.target.parentElement;
        if (!target) continue;
        if (r.type === 'attributes' && r.oldValue === target.getAttribute(r.attributeName)) continue;   // rewritten, not changed
        changed = true;
        const own = rec.lastChoice && rec.lastChoice.contains(target);
        const verdict = r.type === 'attributes' && ['aria-invalid', 'aria-describedby', 'aria-errormessage'].includes(r.attributeName);
        if (!own || verdict) answered = true;
        if (!open) continue;
        if (r.type === 'attributes' && ['aria-busy', 'disabled', 'aria-disabled'].includes(r.attributeName)) sign('busy');
        if (r.type === 'characterData') sign('words');
        for (const node of r.addedNodes || []) {
          if (node.nodeType === 3 && node.nodeValue.trim()) sign('words');
          if (node.nodeType !== 1) continue;
          if (node.matches(BUSY) || node.querySelector(BUSY)) sign('busy');
          if (node.matches('progress, [role="progressbar"]') || node.querySelector('progress, [role="progressbar"]')) sign('measure');
          if (node.textContent.trim()) sign('words');
        }
        if (r.type === 'attributes' && r.attributeName === 'aria-valuenow') sign('measure');
      }
      if (changed && open && open.changes.length < 200) open.changes.push(Math.round(now - open.at));
      if (answered && rec.run.length) {
        rec.runs.push({ choices: rec.run.map((el) => describe(el)), answeredAfterMs: Math.round(now - rec.lastChoiceAt) });
        rec.run = [];
      }
    };
    rec.observer = new MutationObserver(mutated);
    rec.observer.observe(document, { subtree: true, childList: true, attributes: true, attributeOldValue: true, characterData: true });
    rec.performance = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (e.initiatorType !== 'fetch' && e.initiatorType !== 'xmlhttprequest') continue;
        let path = e.name; try { path = new URL(e.name).pathname; } catch { /* keep the name */ }
        rec.requests.push({ path, start: e.startTime, end: e.responseEnd });
      }
    });
    rec.performance.observe({ type: 'resource' });
    rec.listeners = [['pointerdown', press], ['click', press], ['keydown', key], ['change', choice], ['input', choice], ['scroll', moved], ['hashchange', moved]];
    for (const [type, handler] of rec.listeners) addEventListener(type, handler, true);
    return 'Watching. Use the page, then call loonProbe.report().';
  }

  function report() {
    if (!rec) return 'Not watching. Call loonProbe.watch() first.';
    for (const record of rec.performance.takeRecords ? rec.performance.takeRecords() : []) {
      if (record.initiatorType !== 'fetch' && record.initiatorType !== 'xmlhttprequest') continue;
      let path = record.name; try { path = new URL(record.name).pathname; } catch { /* keep the name */ }
      rec.requests.push({ path, start: record.startTime, end: record.responseEnd });
    }
    const presses = rec.presses.map((p, i) => {
      const until = rec.presses[i + 1] ? rec.presses[i + 1].at : performance.now();
      const mine = rec.requests.filter((r) => r.start >= p.at - 5 && r.start < until);
      const waitMs = mine.length ? Math.round(Math.max(...mine.map((r) => r.end)) - p.at) : 0;
      const firstChangeMs = p.changes.length ? p.changes[0] : null;
      const during = p.changes.filter((t) => t <= Math.max(waitMs, RULES.comfort));
      const inTime = (name, by) => name in p.signs && p.signs[name] <= by && p.signs[name] < waitMs - 50;   // during the wait, not its result
      const finding = [];
      if (firstChangeMs === null) finding.push('Nothing on the page changed after this press. Check for a pressed style and a result (Rule 2).');
      if (waitMs > RULES.comfort && !during.some((t) => t <= RULES.comfort)) finding.push(`Waited ${waitMs} ms and nothing changed in the first ${RULES.comfort} ms (Rule 3).`);
      if (waitMs > RULES.explain && !inTime('words', RULES.explain + RULES.comfort)) finding.push(`Waited ${waitMs} ms with no words about what was happening by ${RULES.explain} ms (Rule 3).`);
      if (waitMs > RULES.measure && !inTime('measure', RULES.measure + RULES.comfort)) finding.push(`Waited ${waitMs} ms with no count, step or progress by ${RULES.measure} ms (Rule 3).`);
      return { pressed: p.what, firstChangeMs, waitMs, requests: mine.map((r) => ({ path: r.path, ms: Math.round(r.end - r.start) })).slice(0, 5), signsAtMs: p.signs, finding };
    });
    const runs = rec.runs.concat(rec.run.length ? [{ choices: rec.run.map((el) => describe(el)), answeredAfterMs: null }] : []);
    const out = {
      page: location.pathname,
      rules: RULES,
      presses,
      choiceRuns: runs.map((r) => ({ count: r.choices.length, overLimit: r.choices.length > RULES.choices, answeredAfterMs: r.answeredAfterMs, choices: r.choices.slice(0, 8) })),
      note: 'Requests still in flight are not counted. A change is any change to the page, a scroll or a new hash: it is not proof the person could see an answer. A pressed style drawn only by CSS is not a page change; survey() lists controls that lack one.',
    };
    rec.observer.disconnect(); rec.performance.disconnect();
    for (const [type, handler] of rec.listeners) removeEventListener(type, handler, true);
    rec = null;
    return out;
  }

  window.loonProbe = { rules: RULES, survey, watch, report };
  return 'loonProbe is ready: survey(), watch(), report().';
})();
