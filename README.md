# LoonSec design foundations

The shared brand source for LoonSec's marketing site, LoonInspect, LoonVD, and future native agent interfaces.

Version **0.1.0** established the existing marketing identity and the selected Lakeside Console application direction; **0.2.0** adds the working loon, the one sanctioned motion of the mark; **0.3.0** adds the readability rules and per-theme accent text tokens; **0.4.0** adds the design principles (simple first, with a path to complexity), three countable rules with their timing tokens, feedback patterns for the web, and a skill that critiques an interface against all of it. It is a foundation, not a complete component library. Product features and availability remain documented by their respective repositories.

- [Principles](guide/principles.md): simple first, with a path to complexity, and the three rules that can be counted.
- [Patterns](guide/patterns.md): how LoonSec products already keep those rules, with markup.
- [Brand guide](guide/brand.md): identity, assets, typography, voice, integration examples.
- [Interface patterns](guide/interfaces.md): web and native behavior, states, accessibility.
- [Tokens](tokens/design.json): platform-neutral values; generated CSS and Swift constants are in `dist/` after building.
- [Feedback patterns](patterns/): `feedback.css` and `feedback.js`, the three rules for a web page. [`examples/rules.html`](examples/rules.html) shows them working.
- [Critique skill](skills/ui-critique/SKILL.md): reviews a page, a flow or a pull request against the principles. See “Critique an interface” below.
- [Assets](assets/): existing vector mark, reverse variant, PNG, favicon, lake illustration, and the working loon's motion files (`assets/motion/`).
- [Usage terms](BRAND-USAGE.md) and [asset provenance](ASSETS.md).

## Build and validate

Python 3.12+, no dependencies:

```sh
python3 tools/build.py
python3 -m unittest discover -s tests -v
```

The build produces `dist/tokens.css`, `dist/LoonTokens.swift` and `dist/loon-design-0.4.0.zip`. `python3 tools/motion.py` regenerates `assets/motion/` from the supplied artwork. JSON is the source of truth; do not edit generated CSS or Swift. Release bundles contain source guides, tokens, patterns, assets, and usage terms. Tag releases after reviewing the output.

To see the patterns working, build, serve the repository root with `python3 -m http.server`, and open `/examples/rules.html`.

## Consumers

Marketing publishes the guide at `/brand/` from a pinned revision of this repository. Its sync tool copies a reviewed checkout into the site; builds and visitors need no GitHub access. Do not hand-edit the vendored guide or assets. Updating the pin is a marketing pull request. Code samples in the guide are kept to 80 characters a line, which is still wider than a phone, so a page that shows the guide has to keep them inside its column. Wrap them (`white-space: pre-wrap; overflow-wrap: anywhere` on `pre`). A sample that scrolls inside its own box instead needs a tab stop and a label on that box: a scrolling region the keyboard cannot reach fails an accessibility audit.

Web products can consume generated CSS and the feedback patterns; native apps take `LoonTokens.swift`, map its semantic colors to native dynamic colors, and use platform controls. No React dependency is required. Pin a release or commit rather than pulling `main` at build time. Adopting these foundations in existing products is separate work.

## Critique an interface

This repository is also a Claude Code plugin. It carries one skill, `ui-critique`, and one subagent, `ui-critic`. Both judge an interface against the principles and measure it against the three rules: no more than four choices without an answer, every button answers, and any wait past half a second is comforted. With a browser tool they load [`probe.js`](skills/ui-critique/scripts/probe.js) into the running page and count; without one they read the source.

Install it in any repository:

```
/plugin install loon-design --marketplace LoonSecIO/loon-design
```

Then ask for a critique of a page, a flow or a diff, or run `/loon-design:ui-critique`. To offer it to everyone who works in a repository, add this to that repository's `.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "loonsec": { "source": { "source": "github", "repo": "LoonSecIO/loon-design" } }
  },
  "enabledPlugins": { "loon-design@loonsec": true }
}
```

The plugin's version follows this repository's, so a product moves to new rules when it chooses to. The skill is plain Markdown with one script, and other agents can read `skills/ui-critique/SKILL.md` directly.

## Contributions

Propose changes with a pull request, rationale, screenshots in both themes, and applicable contrast/keyboard checks. Kyle owns brand decisions; an independent reviewer approves changes before merge. Breaking token removals need a major version and migration notes. Additive changes use a minor version; corrections use a patch version. See [CHANGELOG](CHANGELOG.md).

Code, tokens, and guide text use the MIT license. Logos and illustrations have separate terms in BRAND-USAGE.md. Fonts are named but not redistributed in this release.
