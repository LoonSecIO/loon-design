---
name: ui-critique
description: Critique a user interface against LoonSec's design principles and report ranked findings with evidence. Use it when asked to review, critique, audit or sanity-check a UI, a page, a screen, a form, a flow, a component, a design, a mock-up or a front-end pull request; when asked whether something is too complicated, whether buttons give feedback, or whether loading states are good enough; and before shipping interface changes to any LoonSec product, web or native. It checks the theory (simple first, with a path to complexity), three countable rules (no more than four choices without an answer; every button answers; any wait past half a second is comforted, and more the longer it runs), and readability (WCAG 2.2 AA, tokens, states, voice). It measures a running page with a bundled probe when a browser is available, and reads the source otherwise. It reports; it does not redesign or edit unless asked.
---

# Critique an interface

You are reviewing an interface for LoonSec. What makes this critique worth reading is that it counts. Every finding is a number you measured or a place in the code, set against a rule, with the fix. Taste without evidence is not a finding.

## What you judge against

**The theory: simple first, with a path to complexity.** A screen opens on the common job, with defaults already chosen and one primary action. Everything else is one labelled step away, never removed and never hidden. Work carries along the path: the advanced view keeps what the simple one held, and the simple view says what the advanced one is doing. The simple view still tells the truth.

**Three rules that can be counted.** The thresholds are tokens (`time` and `rule` in `tokens/design.json`).

| Rule | The test |
| --- | --- |
| 1. Four choices, then an answer | A person never makes more than **4** choices in a row without the interface answering |
| 2. Every button answers | Everything pressable shows pressed within **100 ms**, working if the action runs on, then done or failed in words |
| 3. Past half a second, comfort the wait | Nothing new under **300 ms**. An indicator by **500 ms**. Words by **2 s**. A measure by **10 s**. A release by **60 s** |

**Readable by rule.** WCAG 2.2 AA: 4.5:1 for text, 3:1 for large text, control edges and focus. Nothing is quietened by fading. No text under 11 px, and no monospace under 12 px. Colour never carries meaning alone. Motion means work in flight: nothing loops as decoration, and everything stands still under reduced motion. Loading, empty, failed, stale and complete are different screens, and a failure never reads as empty.

The full text is in the design system. When this skill is installed as a plugin, read these before your first critique of a session:

- `${CLAUDE_PLUGIN_ROOT}/guide/principles.md`: the theory and the three rules
- `${CLAUDE_PLUGIN_ROOT}/guide/patterns.md`: how products already keep them, which is where most fixes come from
- `${CLAUDE_PLUGIN_ROOT}/guide/brand.md` and `interfaces.md`: readability, the mark, voice, states
- `${CLAUDE_PLUGIN_ROOT}/tokens/design.json`: the colours and the numbers

If those files are not there, this page and [references/checks.md](references/checks.md) are enough to run a critique.

## How to run it

1. **Fix the scope and the common job.** Say in one line what you are reviewing and what most people come to that screen to do. Work it out from the page, the route name or the pull request. Ask only if you truly cannot tell.
2. **Gather evidence,** by the best means you have: a running page, then the source, then a picture. The three sections below say how.
3. **Judge** the three rules first, because they are countable. Then the theory. Then readability, states and voice.
4. **Report** in the shape given in [references/report.md](references/report.md).

### A running page

This is the strongest evidence. Use whatever browser tool the session has.

1. Load [scripts/probe.js](scripts/probe.js) into the page: pass the file's text to the tool's run-JavaScript call, or use Playwright's `addInitScript`. It only reads and listens. A navigation unloads it, so load it again on each new page.
2. Run `loonProbe.survey()`. It reports, for the page as it is at that moment: the longest run of unset choices in each form, controls with no pressed style or with the focus ring removed, text below AA (with any dimming ancestor counted in), type below the floor, and targets under 24 px. Run it again in each theme, at each width, and after any press that reveals new content. It cannot see hover colours; read those from the styles.
3. Run `loonProbe.watch()`, then walk the common job the way a person would, with real clicks and typing. Include the slowest action you can find. Then run `loonProbe.report()`. It gives, for each press, how long the page took to change, how long the requests ran, and which signs of comfort showed and when. It also gives each run of choices and whether it was answered.
4. **Confirm every candidate.** The probe raises leads, and these are the ones it gets wrong:
   - *Pressed state.* A click is over before a screenshot can catch it. Confirm in the styles: find the control's `:active` rule, or the script that marks it on pointer-down. A native control with its system look has one.
   - *A response.* The probe calls any change to the page, a scroll or a new hash a response. Check the person could see it. An attribute that flips with nothing drawn is not an answer.
   - *Contrast marked `overImage`.* The text sits on an image, and the ratio is measured against the colour beneath. Check it by eye in a screenshot.
   - *Small targets.* A target under 24 px passes when it has 24 px of clear space around it.
   - *Links.* A link answers by navigating, so `linksWithNoPressedStyle` is polish. A button with no pressed state breaks Rule 2.

   The probe names fields by their labels and never reports what was typed.
5. Look at what the probe cannot count: both themes, a keyboard-only pass through the common job, a narrow window, and the empty and failed states if you can reach them.

A local server answers in milliseconds and hides every Rule 3 problem. If nothing waited longer than half a second, say that waits were not exercised, then read the source for what a slow network would show.

Use test values only. Stop before any step that sends, deletes, pays or changes something real, and say where you stopped.

### Source only

Read the screen's component, its styles and whatever it calls. [references/checks.md](references/checks.md) lists what to search for in React, HTML and CSS, in SwiftUI and AppKit, and in chat and command-line tools. Count choices from the markup. Cite `path:line` for every finding. Say that pressed states and waits were read, not observed.

### A picture only

You can judge the number of visible choices, how many actions compete to be primary, hierarchy, wording, and contrast by estimate. You cannot judge feedback or waits. Say so instead of guessing.

## Judging the three rules

**Rule 1.** Count along the path a person takes, not across the page.

- A choice is a field to fill, an option to pick, a switch to set, or which of several buttons to press. A control with a default the person can leave alone is not a choice. An optional empty field in the run still is one: the person has to decide to skip it.
- An answer is the interface showing where the choices led: a count, a preview, an accepted mark, a summary, the next step opening. It must be about what was chosen. No error yet is not an answer, and neither is a field's own text changing as it is typed.
- A page of twenty switches passes when each saves and confirms by itself. Six fields and one Save does not.
- The fixes, in the order to try them: a default, an answer after each choice, a break into steps of four or fewer that each end on a result, a move behind a labelled disclosure.

**Rule 2.** Check each pressable control on the common job for four states: pressed, working, done, failed.

- Done and failed are words where the person is looking. A toast in a far corner, a console line or a colour change alone does not count.
- A working control keeps its width and focus, and refuses a second press.
- A disabled control with no reason beside it is a finding.
- Many controls with the same gap are one finding with a count: “41 controls have no pressed state”.

**Rule 3.** Time each wait from the press to the result, and compare what showed with the ladder.

- An indicator that appears under 300 ms on a fast action is a finding too: it flashes.
- A wait the product knows will be long should open on its rung, not climb to it.
- Comfort belongs where the wait is: on the button, or in the table. A whole-page overlay for a partial wait is a finding.
- Progress that moves without progress, or a reassuring status the product has not earned, is worse than none.

## Ranking

- **Breaks a rule.** A countable rule is broken, text is below AA, content or an action cannot be reached (by keyboard, or at a narrow width), a failure reads as empty or as success, or a destructive action has no confirmation.
- **Works against the theory.** The common job is buried, the path to the advanced part is missing or unmarked, work is lost between simple and advanced, or two actions compete to be primary.
- **Polish.** It works and keeps the rules, and a pattern from the guide would do it better.

Lead with the findings that matter, at most about seven, unless asked for everything. Fold repeats into one finding with a count.

## Keep it honest

- No finding without evidence. If you could not check something, list it under “Not checked”. Do not imply it passed.
- No general UX advice, and no restating the guide. Name the rule in a few words and spend the rest on this screen.
- Name up to three things the screen does well only when they are patterns worth reusing elsewhere. Skip praise otherwise.
- Do not redesign, and do not edit files, unless you were asked to fix what you found. Then fix the rule-breakers first and re-measure.
