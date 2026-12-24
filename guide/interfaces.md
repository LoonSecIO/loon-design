# Interface foundations

These are shared rules for implementation, not a shipped component library. The theory behind them is [simple first, with a path to complexity](principles.md), and [patterns](patterns.md) records how products already keep its three rules.

## Components to establish first

- Buttons: one primary action per task, visible labels, explicit disabled/busy state; destructive actions say what they delete.
- Forms: persistent labels, help beside the relevant field, errors that preserve entered values. No placeholder-only labels.
- Navigation: visible active location, keyboard operation, responsive disclosure. Preserve permissions and all existing destinations.
- Tables: semantic headers, readable row density, tabular numerals, clear sorting, and horizontal scroll confined to the table on narrow screens. Unknown values use a labeled unknown state, never zero.
- Status: loading, empty, failed, stale, and complete are separate states. Color is supplemental. Timestamps state their timezone.
- Dialogs: labeled purpose, focus containment, Escape where safe, and focus returned to the trigger.

## Keep the task in view

Start with what the person came to do. On a list, put search, the applied filters, a count and the first results ahead of the full rule editor. Give saved filters their own entry point. Keep advanced matching, raw formats and diagnostics available on demand.

- **Offer a reachable next step.** Follow the action into its destination with the same role and settings. If setup is blocked, lead with the first unmet requirement and who can resolve it. Provide a way back after the prerequisite is complete. Keep existing records and permitted management actions reachable.
- **Show what the action affects.** Put the effective organization, selection or date range next to the action. A shortcut from one source can still grant access across an organization. A checkbox on one version can select every version. Name that wider scope before the user commits.
- **Separate edits from applied results.** Mark pending changes as soon as a field changes. Clear any earlier “Saved” message. Preserve filters on the trip to a record and back. If the next view cannot honor them, say which scope now applies. If a linked source is missing, ask for a replacement before showing another source’s report.
- **Make the result easy to find.** When an action creates a required next step, show it at the point of action and move focus to its heading. Announce routine updates in place without taking focus. Give each warning a specific heading and a next step. A success claim needs evidence, including eligible records for an “all clear.”

### Connecting another app

1. Ask which app and where it runs. Check compatibility, permissions and consent before offering to create a credential. Separate the organization’s policy from a person’s connection.
2. Name the issuer, the receiving app and the exact destination field. Explain what leaves the product. Show only the chosen setup path. Let people copy commands or URLs before a one-time value so the next copy cannot overwrite it during transfer.
3. Keep a newly issued value masked and available in the active step until the person finishes or cancels. Keep it out of examples, generated configuration, logs and screenshots. Clear it on exit or account change. Explain how to replace a lost value and revoke the old grant.
4. Label each check by what it proves. “Token accepted” confirms a local check. Reserve “Connected” for a verified exchange with the other app. If the product cannot observe that exchange, give the user a check to perform in the other app.

### Review before shipping

Walk the task with a keyboard on a narrow screen and a desktop. Check an empty account, a restricted role and populated data. Open a row by its link, operate sort controls, and read adjacent table cells with long values. A page can fit its viewport while column labels run together. Submit from a scrolled position and verify that the result is visible and announced. Change one filter, then check exactly which records an export or bulk action would include.

## Accessibility and themes

Target WCAG 2.2 AA text contrast (4.5:1 normal text, 3:1 large text), visible focus, and 3:1 contrast for essential control boundaries. The token tests check the supplied foreground/background pairs; they do not certify an entire interface. Verify composed screens, keyboard flow, zoom, both themes, reduced motion, and touch targets. Aim for 44px effective touch targets without forcing desktop table rows to that height.

Two failures that have already happened, so they are rules: a surface token that changes between themes must change its text tokens with it, and a container must never be dimmed with opacity, which drags every colour inside it below AA. See “Readable by rule” in the brand guide.

On the web, apply generated variables with `[data-loon-theme="dark"]` for an explicit dark selection. The host controls system-preference resolution. Use `--loon-text` on `--loon-surface`, not arbitrary brand colors.

For a native agent, map the JSON semantic names to light/dark color assets. Use system typography, native buttons, accessibility labels, high-contrast settings, and the platform's focus and permission patterns. Example: `themes.dark.text` becomes the dark appearance of the agent's primary text color. CSS is an output, not the cross-platform contract.

## Verification and rollout

Start with tokens and the shared shell; adopt forms and tables where they are already used. Test existing search, filtering, pagination, authorization, and navigation after presentation changes. Keep the inventory-summary provider/consent behavior intact. Preserve the distinction between vulnerability publication age and first detection in a fleet.

The selected LoonInspect direction is B, Lakeside Console. Its implementation is coordinated separately with inventory summaries and the vulnerability-table work. A design release does not change those features or claim they have shipped.
