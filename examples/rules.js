import { answer, comfort } from '../patterns/feedback.js';

const sleep = (ms, signal) => new Promise((resolve, reject) => {
  const timer = setTimeout(resolve, ms);
  if (signal) signal.addEventListener('abort', () => { clearTimeout(timer); reject(new Error('Stopped. Nothing was loaded.')); });
});

// The theme switch answers by changing its own label.
const theme = document.getElementById('theme');
theme.addEventListener('click', () => {
  const dark = document.documentElement.dataset.loonTheme !== 'dark';
  document.documentElement.dataset.loonTheme = dark ? 'dark' : 'light';
  theme.firstElementChild.textContent = dark ? 'Use the light theme' : 'Use the dark theme';
});

// Rule 1: every choice gets its count back.
const filters = document.getElementById('filters');
const count = document.getElementById('count');
const more = document.getElementById('more-count');
filters.addEventListener('input', () => {
  const data = new FormData(filters);
  let macs = 14000;
  if (data.get('site')) macs = Math.round(macs * 0.31);
  if (data.get('os')) macs = Math.round(macs * 0.42);
  if (data.get('stale')) macs = Math.round(macs * 0.08);
  if (data.get('unpatched')) macs = Math.round(macs * 0.55);
  const extra = ['model', 'serial'].filter((name) => data.get(name).trim()).length;
  macs = Math.round(macs / (1 + extra * 3));
  count.textContent = `${macs.toLocaleString('en-US')} of 14,000 Macs`;
  more.textContent = `(${extra})`;
});
filters.addEventListener('submit', (event) => event.preventDefault());

// Rule 2: pressed, working, then done or failed, with the sentence beside the button.
const saved = document.getElementById('save-result');
for (const button of document.querySelectorAll('[data-save]')) {
  button.addEventListener('click', () => answer(button, async () => {
    await sleep(Number(button.dataset.save));
    if ('fail' in button.dataset) throw new Error('Could not save: the server did not answer. Your changes are still here. Try again.');
    return `Saved at ${new Date().toLocaleTimeString()}.`;
  }, { result: saved }));
}

// Rule 3: one region, and the longer it waits the more it says.
const ledger = document.getElementById('ledger');
const elapsed = document.getElementById('elapsed');
const result = document.getElementById('wait-result');
let stop = null;
document.getElementById('cancel').addEventListener('click', () => stop && stop.abort());
for (const button of document.querySelectorAll('[data-wait]')) {
  button.addEventListener('click', async () => {
    if (stop) return;
    stop = new AbortController();
    const started = performance.now();
    const clock = setInterval(() => { elapsed.textContent = `${Math.round((performance.now() - started) / 1000)} s`; }, 1000);
    if (button.dataset.loonExpect) ledger.dataset.loonExpect = button.dataset.loonExpect; else delete ledger.dataset.loonExpect;
    result.textContent = '';
    try {
      await comfort(ledger, () => sleep(Number(button.dataset.wait), stop.signal));
      result.textContent = `Loaded 214 observations in ${((performance.now() - started) / 1000).toFixed(1)} s.`;
    } catch (error) {
      result.textContent = error.message;
    } finally {
      clearInterval(clock); elapsed.textContent = '0 s'; stop = null;
    }
  });
}
