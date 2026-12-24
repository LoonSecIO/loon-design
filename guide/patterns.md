# Patterns that keep the rules

Interface patterns · v0.4.0

These patterns came out of a review of LoonSec's own products in December 2026: LoonInspect, loonsec.io, and the internal and native tools. Each is something one product already does well, written down so the others can do it the same way. They are how a screen keeps the three rules in [the principles](principles.md).

`patterns/feedback.css` and `patterns/feedback.js` implement the first three for the web, and `examples/rules.html` shows them working. Both need `tokens.css`, set attributes only, and run under a strict Content-Security-Policy.

## A button with its states

One label per state, stacked in the same cell. The button is as wide as its widest label, so nothing beside it moves when the label changes. The host sets `data-loon-state`; the CSS holds the rest label for `time.quiet`, so an action that finishes fast never flashes “Saving…”.

```html
<button class="loon-button" type="button" id="save">
  <span data-loon-when="rest">Save</span>
  <span data-loon-when="working">
    <span class="loon-wait" aria-hidden="true"></span>Saving…
  </span>
  <span data-loon-when="done">Saved</span>
  <span data-loon-when="failed">Not saved</span>
</button>
<p class="loon-result" id="save-result" role="status"></p>
```

```js
import { answer } from './feedback.js';
save.addEventListener('click', () =>
  answer(save, saveSettings, { result: saveResult }));
```

- **Busy, not disabled.** A working button carries `aria-busy` and `aria-disabled` and keeps focus. The `disabled` attribute would drop focus to the page. LoonInspect does this.
- **Name the work.** The working label is the verb in progress: “Saving…”, “Searching…”, “Deleting…”.
- **Put Stop beside it** when the work can be stopped, and let Stop answer too: “Stopping…”.
- **Unavailable is not faded.** A control that cannot be pressed keeps readable text and a dashed edge, and the reason sits beside it in words.
- **Copy answers like any other button.** The label reads “Copied” for `time.confirm`, and says so when the copy failed.

## The result line

Mount an empty `role="status"` line beside the control before anything happens. The space is already there and the answer is announced when it arrives.

Write the answer as an outcome sentence: **what happened, what did not change, what to do next.**

| Prefer | Avoid |
| --- | --- |
| “Saved at 14:32 UTC.” | “Success!” |
| “Could not save: the server did not answer. Your changes are still here. Try again.” | “Error 500” |
| “Sent, but no confirmation came back. Check the destination before sending again.” | “Done” after a timeout |

The third row is its own state. **Done**, **failed** and **uncertain** are three results, and an uncertain action is never retried automatically.

## The wait ladder

Put every rung inside the region that waits and mark the region `aria-busy="true"`. Each rung holds its place from the start and shows when its threshold passes, so the region does not grow as the wait runs. Give the region room for all of them.

```html
<div id="ledger">
  <img class="loon-wait" data-loon-after="comfort"
       src="loon-working.svg" alt="">
  <p data-loon-after="explain" role="status">Reading the observation ledger…</p>
  <p data-loon-after="measure">
    5,880 of 14,000 Macs.
    <button class="loon-button" type="button">Stop</button>
  </p>
  <p data-loon-after="release">You can leave this page. The result is kept.</p>
</div>
```

```js
import { comfort } from './feedback.js';
const rows = await comfort(ledger, loadLedger);
```

- **A wait known to be long opens on its rung.** Add `data-loon-expect="release"` (or `measure`, or `explain`) and those rungs show at once.
- **The last rung is a panel, not a spinner.** LoonInspect's long answers show progress against a known limit, the count in words (“41 of 120 seconds”), a Stop button and “You can leave this page; the answer is kept.” Past the limit it says so. After two missed checks it says the service is not answering and offers “Check again”.
- **Say the size before the wait** when the product knows it: a download's size, a build's six stages, a first sync's count.
- **Rows can arrive as they finish.** A list that fills in one result at a time is its own measure.

## Answer as they go

These keep a run of choices from reaching four.

- **Filters (n).** One disclosure holds the filters past the common ones. Its label carries the count that are set. It opens by itself when a filter applies, and only the person closes it. Applied filters also show as removable chips and live in the URL. From LoonInspect.
- **Changed, not yet applied.** When a group of fields applies together, say so the moment one changes: “Filter changed. Press Return to apply.” Clear any earlier “Saved”. Hold paging and export until the change is applied.
- **Answer a typed choice within `time.quiet`** of the last keystroke. A search box that waits for Enter is a choice with no answer.
- **Check in the step.** A setup of three steps shows “1 of 3” and runs a live check inside each step, so every step ends on a result.
- **Only the next step is primary.** In a list of setup steps, one button is the primary action. Ticks come from what the server reports, not from what was clicked, and an optional step says it is optional.
- **One primary action, chosen by state.** A home or first-run screen shows one card: what is true now, one sentence, one button. The state decides which card.

## The path to complexity

- **Defaults, then Advanced, then raw.** The common settings are on the page. “Advanced settings…” opens the rest and names the default it replaces. The raw record or the command line is one more step, for the person who wants it.
- **A disclosure says what is inside.** Put the count in its title and a short preview under it, and build the body when it opens.
- **Presets before fields.** Offer the two or three common configurations by name. The fields behind a preset stay editable.
- **Top ten, then “See all”.** Lead with the rows that matter and say how many more there are.
- **Paste to fill.** Where a person already holds the values in another form, accept the whole thing and fill the fields.

## More than five states

Loading, empty, failed, stale and complete are the minimum. Products have needed these as well:

| State | Say |
| --- | --- |
| Not yet checked | “Not checked yet. The first check runs at 02:00 UTC.” |
| Cannot see | “This account cannot read patch policies, so none are shown.” |
| Partly checked | “Checked 3 of 4 sources. Could not check Apple Business Manager.” |
| Truncated | “Showing 10 of 214. See all.” |
| Paused | “Updates are paused while this tab is hidden.” |
| Cached | “Cached snapshot from 14:32 UTC. Checking now…” |
| All clear, dated | “No findings as of 14:32 UTC, in 14,000 Macs checked.” |

- **A failure never reads as empty.** “No results” and “could not load results” are different screens.
- **Keep the last good data in place.** While a table reloads, or after a reload fails, the earlier rows stay and are labelled with their age. Mark them with words and `aria-busy`, not by fading them: opacity drags text below AA.
- **Show age, and keep it current.** “As of 14:32 UTC (2 h ago)” ticks without a reload. Call data stale once it is three poll intervals old.
- **For a check that repeats, compare with last time:** passing, fixed, still failing, new failure, failing again.

## Destructive actions

Confirm in the row, in two steps. The first press turns the control into “Delete 3 destinations?” with Cancel beside it. The second runs it and reads “Deleting…”. Name what will be deleted, with the count.

## Native apps

- **Use the generated constants.** `LoonTokens.swift` in the build output carries the colours, sizes and times, so no app copies them by hand.
- **Keep the system control.** It has the platform's pressed state. Swap the label for the working verb and put a `ProgressView` in the button.
- **Say why a control is unavailable** in a line of text beside it, as well as in its help tag.
- **Follow the system's accessibility settings.** Under Reduce Motion the mark stands still. Under Increase Contrast, borders go from 1 pt to 2 pt.
- **One symbol per meaning:** `checkmark.circle` done, `exclamationmark.triangle` needs attention, `clock` waiting, `xmark.circle` failed. Each carries a word.
- **A dialog that waits says how long,** and closes itself when the thing arrives, when the time is up, or when the connection is lost.

## Chat and the command line

The same three rules hold where there is no screen to draw on.

- **Acknowledge at once.** A message gets a receipt the moment it is heard, and a command prints its first line before it calls the network.
- **State the wait before it starts:** “This takes about 10 to 60 seconds.” Give long work a limit, and announce the limit.
- **Mark each phase** with a line when it starts and a line when it ends, with the seconds it took.
- **End with an outcome sentence,** including at the limit: “I ran out of time on that one. Nothing was changed. Ask again, or ask for a smaller piece.”
- **Say when there was nothing to do:** “Already filed. Nothing to do.”
