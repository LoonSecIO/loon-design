"""Generate CSS, Swift constants and a deterministic source bundle from the versioned foundations."""
import json
import re
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
GROUPS = ('brand', 'space', 'radius', 'font', 'text', 'control', 'shadow', 'layer', 'motion', 'time', 'rule')


def css(data):
    lines = ['/* Generated from tokens/design.json; do not edit. */', ':root {']
    for group in GROUPS:
        lines += [f'  --loon-{group}-{key}: {value};' for key, value in data[group].items()]
    lines += [f'  --loon-{key}: {value};' for key, value in data['themes']['light'].items()]
    lines += ['}', '[data-loon-theme="dark"] {']
    lines += [f'  --loon-{key}: {value};' for key, value in data['themes']['dark'].items()]
    lines += ['}', '']
    return '\n'.join(lines)


SWIFT_KEYWORDS = {'default', 'case', 'class', 'static', 'public', 'private', 'internal', 'switch', 'return', 'in', 'is', 'as', 'do',
                  'for', 'if', 'else', 'repeat', 'while', 'self', 'super', 'true', 'false', 'nil', 'let', 'var', 'func', 'enum',
                  'struct', 'import', 'init', 'break', 'continue', 'operator', 'protocol', 'extension', 'where', 'guard', 'defer',
                  'throw', 'try', 'catch'}


def _camel(name):
    head, *rest = re.split(r'[-_]', name)
    word = head + ''.join(part.title() for part in rest)
    if word in SWIFT_KEYWORDS:
        return f'`{word}`'
    return f'_{word}' if word[0].isdigit() else word


def _number(value):
    return float(re.match(r'[\d.]+', value).group())


def swift(data):
    """Constants for native apps, so nobody copies the tokens by hand.

    Colours are 0xRRGGBB pairs for the app to turn into dynamic colours; only the hex
    tokens are exported. Lengths are points, and times are seconds for Duration or
    DispatchTime.
    """
    def colours(name, values):
        rows = [f'        public static let {_camel(k)}: UInt32 = 0x{v[1:].upper()}' for k, v in values.items() if re.fullmatch(r'#[0-9A-Fa-f]{6}', v)]
        return [f'    public enum {name} {{', *rows, '    }']

    def numbers(name, kind, values, scale=1.0):
        rows = [f'        public static let {_camel(k)}: {kind} = {_number(v) * scale:g}' for k, v in values.items()]
        return [f'    public enum {name} {{', *rows, '    }']

    lines = ['// Generated from tokens/design.json; do not edit.', 'import Foundation', '', 'public enum LoonTokens {',
             f'    public static let version = "{data["version"]}"']
    lines += colours('Brand', data['brand'])
    lines += colours('Light', data['themes']['light'])
    lines += colours('Dark', data['themes']['dark'])
    lines += numbers('Space', 'Double', {f's{k}': v for k, v in data['space'].items()})
    lines += numbers('Radius', 'Double', data['radius'])
    lines += numbers('Text', 'Double', data['text'])
    lines += numbers('Control', 'Double', data['control'])
    lines += numbers('Motion', 'TimeInterval', {k: v for k, v in data['motion'].items() if v.endswith('ms')}, scale=.001)
    lines += numbers('Time', 'TimeInterval', data['time'], scale=.001)
    lines += ['    public enum Rule {', f'        public static let choices = {data["rule"]["choices"]}', '    }', '}', '']
    return '\n'.join(lines)


def build():
    data = json.loads((ROOT / 'tokens/design.json').read_text())
    out = ROOT / 'dist'
    out.mkdir(exist_ok=True)
    (out / 'tokens.css').write_text(css(data))
    (out / 'LoonTokens.swift').write_text(swift(data))
    files = [p for folder in ('assets', 'guide', 'patterns', 'tokens') for p in (ROOT / folder).rglob('*') if p.is_file()]
    files += [ROOT / p for p in ('README.md', 'LICENSE', 'BRAND-USAGE.md', 'ASSETS.md', 'CHANGELOG.md', 'sources.json')]
    files += [out / 'tokens.css', out / 'LoonTokens.swift']
    with ZipFile(out / f"loon-design-{data['version']}.zip", 'w') as bundle:
        for p in sorted(files):
            name = f'tokens/{p.name}' if p.parent == out else p.relative_to(ROOT).as_posix()
            info = ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            bundle.writestr(info, p.read_bytes())
    return out


if __name__ == '__main__':
    print(build())
