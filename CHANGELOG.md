# Changelog

## 0.4.0

- Add the design principles, `guide/principles.md`: simple first, with a path to complexity, and three rules that can be counted. No more than four choices without an answer. Every button answers. Any wait past half a second is comforted, and more the longer it runs.
- Add timing tokens for those rules (`time`: acknowledge 100 ms, quiet 300 ms, comfort 500 ms, explain 2 s, measure 10 s, release 60 s, confirm 2 s; `rule.choices`: 4), with `motion`, `text`, `control`, `shadow` and `layer` tokens and a per-theme `shadow-color`. The values are the ones LoonInspect and loonsec.io already use.
- Add `guide/patterns.md`, from a review of LoonSec's products: the button with its states, the result line and outcome sentence, the wait ladder, filters that answer as they go, the path from defaults to advanced to raw, states beyond the basic five, and the same rules for native apps, chat and the command line.
- Add `patterns/feedback.css` and `patterns/feedback.js`, which implement the button states and the wait ladder for the web without inline styles, and `examples/rules.html`, which shows them working.
- Generate `LoonTokens.swift` beside `tokens.css`, so native apps stop copying tokens by hand.
- Add the `ui-critique` skill, the `ui-critic` subagent and a Claude Code plugin manifest, so any repository can install the critique. Its probe counts choices, checks pressed and focus styles, measures contrast through dimmed ancestors, and times waits.
- The working loon now shows between 300 ms and 500 ms, to agree with the wait rule.
- Tests hold the guide, the skill, the probe and the patterns to the tokens.
- Keep code samples in the guide to 80 characters a line. A 108-character line in the swimming-loon sample pushed `/brand/` on loonsec.io sideways.

## 0.3.0

- Add “Readable by rule” to the brand guide: WCAG 2.2 AA as the target, grounds that change between themes change their text with them, Sun always carries Ink, Eye is an accent not a text colour, no fading below AA, a type-size floor, and the focus token.
- Add `accent-red-text` and `accent-green-text` per theme for body-size red and green text; `eye` and `pine-light` stay accents.
- Extend the foundation tests to the new tokens, to Ink on Sun, and to Eye as a 3:1 accent on the page ground.
- State that brand illustrations are authored and reproducible, and that AI imagery would be captioned.
- Prompted by the first report against loonsec.io: the dark-mode call-to-action rendered near-white on Sun at 1.4:1 (LoonMarketing #29, #30, #31).

## 0.2.0

- Add the working loon: small, inline, page, diving and lake motion files, with reversed twins, generated from the supplied artwork by `tools/motion.py`.
- Add "The loon at work" to the brand guide: when the loon may move, how it pairs with words, reduced motion, and the swimming-loon progress pattern.
- Tests hold every motion file to the supplied geometry and eye, require a reduced-motion rule, and regenerate the files byte for byte.

## 0.1.0

- Establish brand guide, integration examples, interface conventions, shared color/spacing/type tokens, and downloadable assets.
- Record Lakeside Console as LoonInspect's selected direction, without decorative sidebar footer branding.
- Provide web CSS generated from platform-neutral tokens and a reproducible source bundle.
- Existing product implementations are not automatically migrated by this release.
