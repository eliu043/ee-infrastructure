"""Cut stretches of time out of scenes in story.js, shifting everything after them.

  python3 tools/retime.py water:44.5-49.5 lifeline:1.6-5.6,20-25

Times are in the scene's current seconds. Camera keyframes (t, at()), callouts (t and d), narration lines,
stamps, dates, imagery/overlay sequences, wellsOn, t0/t1 pairs (dim, chart, swaps, title card), datesFrom,
capUntil and dur are all moved; anything inside a cut lands on the cut's start.
"""
import re, sys, pathlib
P = pathlib.Path(__file__).resolve().parent.parent / 'story.js'
NUM = r'(\d+(?:\.\d+)?)'

def mapper(cuts):
    def f(t):
        out = t
        for a, b in cuts:
            if t > a: out -= min(t, b) - a
        return round(out, 2)
    return f

def fmt(x):
    return str(int(x)) if float(x).is_integer() else f'{x:g}'

def retime(block, cuts):
    f = mapper(sorted(cuts))
    # callouts first: { t: X, d: Y  -> keep the end in step
    def callout(m):
        t, d = float(m[1]), float(m[2]); t2 = f(t); d2 = max(1.0, f(t + d) - t2)
        return f'{{ t: {fmt(t2)}, d: {fmt(round(d2, 2))},'
    block = re.sub(r'\{ t: ' + NUM + r', d: ' + NUM + ',', callout, block)
    block = re.sub(r'(\{ t: )' + NUM + r'(, c:)', lambda m: m[1] + fmt(f(float(m[2]))) + m[3], block)
    block = re.sub(r'\bat\(' + NUM + ',', lambda m: f'at({fmt(f(float(m[1])))},', block)
    block = re.sub(r'\[' + NUM + r', (?=[\'"]|null)', lambda m: f'[{fmt(f(float(m[1])))}, ', block)
    block = re.sub(r'\b(t0|t1|capUntil|datesFrom): ' + NUM, lambda m: f'{m[1]}: {fmt(f(float(m[2])))}', block)
    block = re.sub(r'wellsOn: \[' + NUM + ', ' + NUM + r'\]', lambda m: f'wellsOn: [{fmt(f(float(m[1])))}, {fmt(f(float(m[2])))}]', block)
    block = re.sub(r'\bdur: ' + NUM, lambda m: f'dur: {fmt(f(float(m[1])))}', block, count=1)
    return block

def main(args):
    s = P.read_text()
    for arg in args:
        sid, spec = arg.split(':', 1)
        cuts = [tuple(map(float, c.split('-'))) for c in spec.split(',')]
        i = s.index(f"id: '{sid}'"); a = s.rindex('\n  {\n', 0, i); b = s.index('\n  },\n', i)
        s = s[:a] + retime(s[a:b], cuts) + s[b:]
        print(f'{sid}: cut {cuts}')
    P.write_text(s)

if __name__ == '__main__':
    main(sys.argv[1:])
