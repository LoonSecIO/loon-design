// LoonSec feedback helpers: Rule 2 and Rule 3 of guide/principles.md for a web page.
// An ES module with no dependencies. It needs feedback.css and tokens.css, sets
// attributes and text only, and never writes an inline style.

const FALLBACK = { quiet: 300, explain: 2000, measure: 10000, release: 60000, confirm: 2000 };

/** A time token in milliseconds, read from tokens.css. */
export function time(name) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--loon-time-${name}`).trim();
  const number = parseFloat(value);
  if (Number.isNaN(number)) return FALLBACK[name];
  return value.endsWith('ms') ? number : number * 1000;
}

/**
 * Rule 2. Run `work` for one press of `button` and show how it went.
 *
 * The button goes to working, then to done or failed, and back to rest after
 * time.confirm. While it works it keeps focus and refuses a second press. `work` may
 * return the sentence for the result line; a thrown error's message is the failure
 * sentence, so make it say what failed and what to do next.
 */
export async function answer(button, work, { result } = {}) {
  if (button.getAttribute('aria-disabled') === 'true') return 'working';
  button.dataset.loonState = 'working';
  button.setAttribute('aria-busy', 'true');
  button.setAttribute('aria-disabled', 'true');     // not `disabled`, which would drop focus
  if (result) { result.textContent = ''; delete result.dataset.loonState; }
  let state = 'done';
  let sentence = '';
  try {
    sentence = (await work()) || '';
  } catch (error) {
    state = 'failed';
    sentence = (error && error.message) || 'That did not finish. Nothing was changed. Try again.';
  }
  button.dataset.loonState = state;
  button.removeAttribute('aria-busy');
  button.removeAttribute('aria-disabled');
  if (result) { result.dataset.loonState = state; result.textContent = sentence; }
  if (state === 'done') setTimeout(() => { if (button.dataset.loonState === 'done') button.dataset.loonState = 'rest'; }, time('confirm'));
  return state;
}

/**
 * Rule 3. Mark `region` as waiting until `work` settles.
 *
 * feedback.css shows each rung (`data-loon-after`) when its threshold passes. A rung that is
 * also a live region (`role="status"`) has its words written again at that moment, so
 * the change is announced and not only drawn.
 */
export async function comfort(region, work) {
  region.setAttribute('aria-busy', 'true');
  const expected = ['explain', 'measure', 'release'].indexOf(region.dataset.loonExpect);
  const timers = [...region.querySelectorAll(':scope > [data-loon-after][role="status"]')].map((rung) => {
    const early = ['explain', 'measure', 'release'].indexOf(rung.dataset.loonAfter) <= expected;
    const after = early ? time('quiet') : time(rung.dataset.loonAfter) || time('quiet');
    return setTimeout(() => { if (!rung.children.length) rung.textContent = String(rung.textContent); }, after);
  });
  try {
    return await work();
  } finally {
    timers.forEach(clearTimeout);
    region.removeAttribute('aria-busy');
  }
}
