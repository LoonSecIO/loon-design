# Simple first, with a path to complexity

Design principles · v0.4.0

Every LoonSec surface opens as the simplest thing that does the job, and keeps a marked path to everything else. A person who came for one answer gets it without learning the product. A person who needs all of the product can reach all of it without being sent somewhere else.

This page is the theory, and three rules that can be counted. The numbers are tokens (`time` and `rule` in `tokens/design.json`), so the web, the native apps and the [critique skill](../skills/ui-critique/SKILL.md) all work from the same ones. [Patterns](patterns.md) shows how products already keep the rules.

## The theory

- **Open on the common job.** The first view does what most people came to do, with the defaults already chosen. One primary action per task. If the product can decide, it does not ask.
- **Mark the path.** Everything past the common job is one labelled step away: “Advanced”, “All filters”, “Raw record”. Nothing is removed to make a screen look simple, and nothing waits behind a gesture nobody would guess.
- **Carry the work along the path.** Opening the advanced view keeps what was entered in the simple one. Coming back, the simple view says what the advanced one is doing (“3 advanced rules apply”) instead of looking as if nothing is there.
- **Let the task add the controls.** A control earns its place because a person's task needs it, not because the system has a setting for it.
- **Simple still tells the truth.** The simple view shows real counts, real states and real limits. It leaves detail out; it does not round the facts off.

Two questions test a screen. Can a person on their first day finish the common job without opening anything marked advanced? Can a person on their hundredth day reach every setting without leaving the product? Both answers are yes.

## Rule 1: Four choices, then an answer

**A person never makes more than four choices in a row without the interface answering.**

A **choice** is anything the person has to decide: a field to fill, an option to pick, a switch to set, which of several buttons to press. A default the person can leave alone is not a choice until they change it.

An **answer** is the interface showing where those choices led: a preview, a count of results, a mark that a value was accepted, a summary of what will happen next, the next step opening. It appears where the person is looking and it is about what they chose. No error yet is not an answer.

- **Default first.** Every choice the product makes for the person is one they do not have to.
- **Break at four.** A longer task becomes steps of four choices or fewer, and each step ends by showing what it produced.
- **Answer along the way.** A filter bar that updates its count after each filter never reaches four. A preview that redraws as fields change resets the count every time. A typed choice gets its answer within `time.quiet` of the last keystroke.
- **Count the path, not the page.** A settings page can hold twenty switches when each one saves and confirms by itself. A form with six fields and one Save at the bottom cannot.

| Prefer | Avoid |
| --- | --- |
| Host, client ID and secret, then “Test connection” and its result, then the schedule | Nine fields and a Save at the bottom |
| Filters that update “214 of 14,000 Macs” as each one is set | Eight filter controls and an Apply at the end |
| A setup step that ends “Found 214 Macs in 3 sites” | A setup step that ends “Next” |

## Rule 2: Every button answers

**Everything a person can press shows that it was pressed, what it is doing, and how it ended.**

| State | What the person sees | When |
| --- | --- | --- |
| Pressed | The control itself changes: it sinks, darkens or fills | Within `time.acknowledge` (100 ms) of the press, before any request returns |
| Working | The control shows work in flight and a label that names it (“Saving…”). It keeps its width and focus, and refuses a second press | Once the action has run 300 to 500 ms without finishing |
| Done | The result, where the person is looking: the label reads “Saved” or “Copied”, or the thing that changed is visibly changed beside it | When the action ends. Held for `time.confirm` (2 s), then back to rest |
| Failed | What failed and what to do next, beside the control. Everything the person entered is still there, and the control can be pressed again | When the action fails or times out |

- **It applies to everything pressable.** Icon buttons, links that act, switches, copy buttons, row actions, menu items and native controls. A link that navigates answers by navigating; if the next view takes longer than half a second, Rule 3 takes over.
- **Pointer and keyboard get their own states.** Hover where there is a pointer, and the `focus` ring for the keyboard. Neither replaces the pressed state.
- **A disabled control says why.** Put what is missing in words beside it. A greyed button with no explanation is a dead end, not feedback.
- **Announce it as well as showing it.** Routine results go to a polite live region without taking focus. A working control carries `aria-busy="true"`.
- **Colour is never the only answer.** “Saved” is a word, and a failure has a sentence: what happened, what did not change, what to do next. See “Readable by rule” in the [brand guide](brand.md).
- **Uncertain is its own result.** When the product cannot tell whether an action landed, it says so and says how to check. It does not report success, and it does not retry by itself.

On native platforms, use the system control and keep its pressed state. Put the progress indicator inside the button while it works. Add a haptic where the platform expects one, and never as the only answer.

## Rule 3: Past half a second, comfort the wait

**Anything that keeps a person waiting longer than half a second says it is working, and the longer it takes, the more it says.**

| The wait so far | What the person gets | Token |
| --- | --- | --- |
| Under 0.5 s | Nothing new. The control's pressed state is the answer, and no indicator flashes | `time.comfort` |
| 0.5 to 2 s | A sign of work, in place: the small working loon on the button or the region that is waiting. Nothing on the page jumps | `time.comfort` |
| 2 to 10 s | Words for what is happening, in the product's own terms (“Reading the observation ledger…”), and a placeholder the shape of what is coming | `time.explain` |
| 10 s to 1 min | A measure: the count when there is one (“5,880 of 14,000 Macs”), the step and the time elapsed when there is not. A way to cancel when cancelling is safe | `time.measure` |
| Over 1 min | Release: say the person can leave, say where the result will be, and tell them when it is done. The work survives a reload | `time.release` |

- **Start where the wait will end up.** When the product knows a first sync takes minutes, it opens at the last row. It does not make the person watch a spinner turn into an apology.
- **Otherwise, climb.** Start quiet and add comfort as each threshold passes. Each row keeps what the row above it showed, and nothing drops back.
- **Give long work a limit, and say it.** Past the limit the screen says the work is running over. When the service stops answering it says that, with a way to check again.
- **Quiet until 300 ms, comforting by 500 ms.** Bring the indicator in between `time.quiet` and `time.comfort`: hidden for 300 ms, then a 200 ms fade (`motion.change`). A fast answer never flashes one, and a slow one never leaves the person guessing.
- **Comfort where the wait is.** A button's wait shows on the button and a table's in the table. Cover the whole page only when the whole page cannot be used.
- **Comfort is honest.** No progress bar that moves without progress, and no reassuring status the product has not earned. When work stalls, say so: “Still waiting on Jamf Pro (45 s).” A timeout becomes a failed state with a next step.
- **Stop when the work stops.** The result replaces the indicator. Finished, empty, failed and stale states never show motion.
- **Words carry it under reduced motion.** The loon stands still and the status text does the work.

The working loon and the swimming-loon progress pattern in the [brand guide](brand.md) are the supplied indicators for rows two to four.

## Checking a screen

Run the [critique skill](../skills/ui-critique/SKILL.md) against a page, a component or a pull request. It counts choices, checks each pressable control for its states, and times waits against the rows above. Its thresholds are the tokens, so a change to a number here is a change to `tokens/design.json`, and the tests hold the guide, the skill and the tokens together.
