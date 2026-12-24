import json
import re
import runpy
import unittest
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
TOKENS = json.loads((ROOT / 'tokens/design.json').read_text())
SKILL = ROOT / 'skills/ui-critique'


def ms(value):
    return int(re.fullmatch(r'(\d+)ms', value).group(1))


def frontmatter(path):
    text = path.read_text()
    head = re.match(r'---\n(.*?)\n---\n', text, re.S)
    assert head, f'{path.name} has no frontmatter'
    fields = dict(line.split(': ', 1) for line in head.group(1).splitlines() if re.match(r'[\w-]+: ', line))
    return fields, text[head.end():]


class Principles(unittest.TestCase):
    def test_the_rules_are_the_owners_numbers(self):
        # Four choices, and comfort past half a second. Change these with the guide, never alone.
        time = {name: ms(value) for name, value in TOKENS['time'].items()}
        self.assertEqual(TOKENS['rule']['choices'], 4)
        self.assertEqual(time['comfort'], 500)
        ladder = [time[name] for name in ('acknowledge', 'quiet', 'comfort', 'explain', 'measure', 'release')]
        self.assertEqual(ladder, sorted(set(ladder)), 'each rung is later than the one before')
        # Quiet until 300 ms, then a fade that lands exactly on comfort.
        self.assertEqual(time['quiet'] + ms(TOKENS['motion']['change']), time['comfort'])

    def test_guide_states_the_rules_and_their_numbers(self):
        guide = (ROOT / 'guide/principles.md').read_text()
        for phrase in ('Simple first, with a path to complexity', 'more than four choices', 'Every button answers',
                       'longer than half a second', '100 ms', '300 ms', '500 ms', '0.5 to 2 s', '2 to 10 s', '10 s to 1 min', 'Over 1 min',
                       '`time.quiet`', '`time.comfort`', '`time.explain`', '`time.measure`', '`time.release`', '`time.confirm`'):
            self.assertIn(phrase, guide)
        brand = (ROOT / 'guide/brand.md').read_text()
        self.assertIn('300 ms (`time.quiet`)', brand)
        self.assertIn('500 ms (`time.comfort`)', brand)

    def test_guide_links_resolve(self):
        pages = list((ROOT / 'guide').glob('*.md')) + list(SKILL.rglob('*.md')) + [ROOT / 'README.md']
        for page in pages:
            for target in re.findall(r'\]\((?!https?:|mailto:|#)([^)#]+)', page.read_text()):
                self.assertTrue((page.parent / target).exists(), f'{page.relative_to(ROOT)} links to {target}')

    def test_code_samples_stay_narrow(self):
        # A long line in a sample pushes the page that publishes the guide sideways:
        # /brand/ on loonsec.io scrolled 44 px at 1024 px wide over a 108-character line.
        for page in sorted((ROOT / 'guide').glob('*.md')):
            inside = False
            for number, line in enumerate(page.read_text().splitlines(), 1):
                if line.startswith('```'):
                    inside = not inside
                elif inside:
                    self.assertLessEqual(len(line), 80, f'{page.name}:{number}')
            self.assertFalse(inside, f'{page.name} leaves a code block open')

    def test_generated_outputs_carry_the_new_tokens(self):
        build = runpy.run_path(str(ROOT / 'tools/build.py'))
        css, swift = build['css'](TOKENS), build['swift'](TOKENS)
        for line in ('--loon-time-comfort: 500ms;', '--loon-time-quiet: 300ms;', '--loon-rule-choices: 4;', '--loon-control-touch: 44px;'):
            self.assertIn(line, css)
        self.assertEqual(css.count('--loon-shadow-color:'), 2, 'one per theme')
        for line in ('public static let comfort: TimeInterval = 0.5', 'public static let choices = 4', 'public static let `default`: Double = 40',
                     'public static let surfaceRaised: UInt32 = 0xFCFAF4'):
            self.assertIn(line, swift)
        out = build['build']()
        with ZipFile(out / f"loon-design-{TOKENS['version']}.zip") as bundle:
            for name in ('guide/principles.md', 'guide/patterns.md', 'patterns/feedback.css', 'patterns/feedback.js', 'tokens/LoonTokens.swift'):
                self.assertIn(name, bundle.namelist())


class FeedbackPatterns(unittest.TestCase):
    def test_css_uses_only_tokens_that_exist(self):
        css = (ROOT / 'patterns/feedback.css').read_text()
        defined = set(re.findall(r'(--loon-[\w-]+):', runpy.run_path(str(ROOT / 'tools/build.py'))['css'](TOKENS)))
        defined |= set(re.findall(r'(--loon-[\w-]+):', css))   # the ladder's own --loon-after
        used = set(re.findall(r'var\((--loon-[\w-]+)', css))
        self.assertTrue(used)
        self.assertEqual(sorted(used - defined), [])

    def test_css_keeps_the_readability_rules(self):
        css = (ROOT / 'patterns/feedback.css').read_text()
        self.assertIn('@media (prefers-reduced-motion: reduce)', css)
        self.assertIn('outline: 3px solid var(--loon-focus); outline-offset: 3px;', css)
        self.assertIn('.loon-button:active', css)
        # Nothing is dimmed: opacity appears only as the start of the fade-in.
        self.assertEqual(re.findall(r'opacity:\s*[\d.]+', css), ['opacity: 0'])
        self.assertNotRegex(css, r'#[0-9A-Fa-f]{3,8}\b', 'colours come from tokens')

    def test_patterns_need_no_inline_style(self):
        # They run under a Content-Security-Policy with style-src 'self'.
        script = (ROOT / 'patterns/feedback.js').read_text()
        for banned in ('.style.', 'style=', 'innerHTML', 'insertAdjacentHTML', 'eval('):
            self.assertNotIn(banned, script)
        for page in (ROOT / 'examples').glob('*.html'):
            html = page.read_text()
            self.assertNotRegex(html, r'\sstyle="', page.name)
            self.assertNotRegex(html, r'<script(?![^>]*\ssrc=)', page.name)
            for target in re.findall(r'(?:href|src)="([^"#:]+)"', html):
                if not target.startswith('../dist/'):          # built, not committed
                    self.assertTrue((page.parent / target).exists(), f'{page.name} loads {target}')

    def test_script_falls_back_to_the_tokens(self):
        script = (ROOT / 'patterns/feedback.js').read_text()
        fallback = json.loads(re.search(r'const FALLBACK = (\{.*?\});', script).group(1).replace("'", '"').replace('{ ', '{"').replace(', ', ', "').replace(': ', '": '))
        self.assertEqual(fallback, {name: ms(TOKENS['time'][name]) for name in fallback})


class Critique(unittest.TestCase):
    def test_probe_measures_against_the_tokens(self):
        probe = (SKILL / 'scripts/probe.js').read_text()
        rules = json.loads(re.search(r'const RULES = (\{.*?\});', probe).group(1))
        expected = {name: ms(TOKENS['time'][name]) for name in ('acknowledge', 'quiet', 'comfort', 'explain', 'measure', 'release')}
        expected['choices'] = TOKENS['rule']['choices']
        self.assertEqual(rules, expected)

    def test_probe_reads_and_sends_nothing(self):
        probe = (SKILL / 'scripts/probe.js').read_text()
        for banned in ('fetch(', 'XMLHttpRequest(', 'sendBeacon', 'WebSocket', 'EventSource', 'localStorage', 'sessionStorage', 'document.cookie', 'innerHTML', 'eval('):
            self.assertNotIn(banned, probe)
        # A field is named by its label. Its value is read only to see whether it has one.
        self.assertIn('never by its value', probe)

    def test_skill_states_the_same_numbers(self):
        fields, body = frontmatter(SKILL / 'SKILL.md')
        self.assertEqual(fields['name'], 'ui-critique')
        self.assertLessEqual(len(fields['description']), 1536, 'longer descriptions are cut off in the skill listing')
        self.assertLess(len(body.splitlines()), 500)
        time = {name: ms(value) for name, value in TOKENS['time'].items()}
        seconds = lambda name: f'{time[name] // 1000} s'
        for phrase in (f"more than **{TOKENS['rule']['choices']}** choices", f"**{time['acknowledge']} ms**", f"**{time['quiet']} ms**",
                       f"**{time['comfort']} ms**", f"**{seconds('explain')}**", f"**{seconds('measure')}**", f"**{seconds('release')}**"):
            self.assertIn(phrase, body)
        for path in re.findall(r'\$\{CLAUDE_PLUGIN_ROOT\}/([\w./-]+)', body):
            self.assertTrue((ROOT / path).exists(), path)

    def test_plugin_manifests_agree(self):
        plugin = json.loads((ROOT / '.claude-plugin/plugin.json').read_text())
        market = json.loads((ROOT / '.claude-plugin/marketplace.json').read_text())
        self.assertEqual(plugin['version'], TOKENS['version'])
        self.assertEqual([p['name'] for p in market['plugins']], [plugin['name']])
        self.assertEqual(market['plugins'][0]['source'], './')
        readme = (ROOT / 'README.md').read_text()
        self.assertIn(f"/plugin install {plugin['name']} --marketplace LoonSecIO/loon-design", readme)
        self.assertIn(f'"{plugin["name"]}@{market["name"]}": true', readme)
        agent, text = frontmatter(ROOT / 'agents/ui-critic.md')
        self.assertEqual(agent['name'], 'ui-critic')
        self.assertIn('Edit', agent['disallowedTools'])
        self.assertIn('ui-critique', text)


if __name__ == '__main__':
    unittest.main()
