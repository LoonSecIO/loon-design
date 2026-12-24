# The report

Write it for the person who will fix the screen. They should be able to act on each finding without asking you anything.

## Shape

```markdown
## Critique: <what was reviewed>

**Common job:** <what most people come here to do>
**Evidence:** <running page with the probe | source | picture>, <themes, widths, states covered>
**Verdict:** <one sentence: does it keep the three rules, and is it simple first?>

### Breaks a rule
1. **<the finding, as a fact with its number>** (Rule <n>)
   Where: <control or path:line>
   Fix: <the change, naming the pattern from the guide when there is one>

### Works against the theory
…

### Polish
…

### Worth keeping
- <a pattern here that other screens should copy> (at most three, or leave the section out)

### Not checked
- <what you could not observe, and why>
```

## Rules for the report

- A finding states the fact first, with the measurement: “Save waits 1.5 s and nothing on the page changes until it finishes”, not “loading feedback could be improved”.
- One finding per cause. Forty-one controls missing the same state is one finding with the count and three examples.
- The fix is specific to this screen. Point at a pattern in `guide/patterns.md` when one fits.
- Leave out a section that has nothing in it, except “Not checked”. That one always appears, even when it says “Nothing: the common job was walked end to end in both themes.”
- No scores and no grades. The counts are the score.

## Example

An invented screen, to show the shape.

```markdown
## Critique: Settings › New destination

**Common job:** send events to one destination.
**Evidence:** running page with the probe, light theme, 1280 px. Dark theme and the failed state read from source.
**Verdict:** it breaks Rules 1 and 2. The path to the advanced settings is good.

### Breaks a rule
1. **Six choices before anything answers** (Rule 1)
   Where: name, type, URL, token, format and batch size, then Save. `DestinationForm.tsx:120-210`
   Fix: default the name from the URL's host and the format from the type, which leaves four, and run “Send a test event” as soon as the token is entered.
2. **Save shows no working state for 1.8 s** (Rules 2 and 3)
   Where: the Save button only disables. First page change at 1,812 ms. `DestinationForm.tsx:238`
   Fix: the button-with-states pattern: “Saving…” after 300 ms, then “Saved” and a result line.
3. **No control on the page has a pressed state** (Rule 2)
   Where: 14 of 14 pressable controls; the base button has no `:active` style. `button.tsx:46`
   Fix: add the pressed style to the base button once.

### Worth keeping
- “Advanced settings” names the default it replaces, and a pasted configuration fills the fields: a good path to complexity.

### Not checked
- Waits over 2 s: the local server never took that long.
- Keyboard-only pass.
```
