# What to look for, by platform

Use this when reading source, and to chase down a candidate the probe raised. Each line is a place a rule usually breaks. A hit is a lead, not a finding: open the file and confirm it.

## Web: React, HTML, CSS

**Rule 1: choices.**
- Count the controls in each `<form>`, dialog and settings panel in the order a person meets them: `input`, `select`, `textarea`, switches, radio groups (one per group), custom comboboxes.
- Subtract the ones with a real default (`defaultValue`, `defaultChecked`, a preselected option).
- Find where the interface answers: `aria-live`, `role="status"`, `role="alert"`, a count or preview that re-renders on change, per-field validation that also confirms a good value, a step boundary.
- Leads: one `onSubmit` for a long form; validation only on submit; `aria-invalid` used rarely; a filter panel with an Apply button; a wizard step whose only exit is Next.

**Rule 2: buttons.**
- The base button component is the first file to read. Look for a pressed state (`:active`, `active:` utilities, a press scale), a busy state (a `busy` or `loading` prop, `aria-busy`, a label that changes), and a result.
- Search for `:active` and `active:` across the styles. None at all is one finding for the whole product.
- Search for `disabled={` beside an `await`. A button that only disables while it works, with the same label, has no working state.
- Search for `outline: none` and `outline-none` without a replacement focus style.
- Look for where results go: a line beside the control, a toast, or nowhere. Look for `disabled` with no `title`, `aria-describedby` or text beside it.
- Copy buttons: is there a “Copied” state, and what happens when the copy fails?

**Rule 3: waits.**
- List every `fetch`, query hook and mutation on the screen, and for each one find its loading branch. No loading branch is a finding. `isLoading && <Spinner />` with no delay flashes on fast answers.
- Search for timing numbers: `setTimeout`, `delay`, `debounce`, `animation-delay`, polling intervals, request timeouts. Compare them with 300, 500, 2000, 10000 and 60000 ms.
- A request with no timeout and no failed branch can wait forever.
- For anything that can run past 10 s: is there a count, a step or elapsed time, a way to stop, and past a minute a way to leave?
- Search for full-page overlays and skeleton screens, and check they match the part that is actually waiting.

**Readable.**
- Hex colours and raw utility colours (`amber-500`, `#c30000`) where a token exists. Text on a ground that changes between themes.
- `opacity` on a container that holds text. Text sizes under 11 px, monospace under 12 px.
- Inline `style` attributes, if the product runs under a strict Content-Security-Policy.
- States: does a failed load render the same thing as an empty one? Is there a stale state with an age?

## Native: SwiftUI and AppKit

**Rule 1.** Count the controls in each `Form`, sheet and settings pane. Look for `.onChange` handlers that update something visible, and for a single Save at the bottom of a long form.

**Rule 2.**
- `.buttonStyle(.plain)` removes the system pressed state. Each use needs its own.
- A label that swaps to the working verb, with `.disabled` and a `ProgressView` in the button, is the working state. `.disabled` alone is not.
- Look for what happens after: a line of result text, or nothing. Look for `.help(` or text giving the reason beside a disabled control.
- Copy actions (`NSPasteboard`, `UIPasteboard`): is there a “Copied” state that resets?

**Rule 3.**
- Every `Task {` and `await` behind a button needs a visible state while it runs. Search for `ProgressView` and check each has words beside it.
- Timeouts (`timeoutInterval`, `Task.sleep`) tell you how long a wait can last. A 75 s limit with only a line of text is a finding.
- Long work: stage “n of m”, elapsed time, Cancel that answers “Cancelling…”.
- `accessibilityReduceMotion` honoured for any animation.

**Readable.** Colours from the asset catalogue or generated constants, not literals or `.red`. Dynamic Type styles, not fixed sizes. Light and dark variants for every colour, and high-contrast ones where the app draws its own borders.

## Chat and the command line

- **Rule 1.** Count required flags, prompts and form fields before the tool responds. Errors reported one at a time make every fix a new attempt.
- **Rule 2.** Does a command print anything before it calls the network? Does a message get a receipt when it is heard?
- **Rule 3.** For each long step: a line when it starts, a line when it ends, the time it took, and a stated limit. Silence for minutes between two lines is a finding.
- **Results.** The last line says what happened, what did not change and what to do next. “Nothing to do” is said, not implied by silence.

## Wording, wherever it appears

- Lead with what happened, then its scope, then the next step. No “Oops”, no “Success!”, no certainty the evidence does not support.
- “No findings”, “outside the corpus” and “not assessed” are three different statements.
- Timestamps name their timezone. Unknown is a labelled state, never zero.
