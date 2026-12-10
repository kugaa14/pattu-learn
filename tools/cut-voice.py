# Cuts one long recording (many words or sentences with a pause between them) into the app's sound files.
#   python tools/cut-voice.py take.mp3 list.txt        list.txt: one file name per line, in the order they are said
#                                                      (tamil/word-a ; several names = the same sound: a b ; - = leave this one out)
#   --dry  only shows where it would cut
#   --join=15,18  cut at EVERY pause, then put sound 15 and the one after it together (எ-ட்டு has a pause inside), and 18 and 19
# It cuts at the longest pauses (one less than the number of lines), trims, makes all clips equally loud,
# and writes www/audio/<name>.mp3 (mono, small). Then: npm run checklist, npm run sw. Needs ffmpeg.
import array, os, subprocess, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
take, listing = [a for a in sys.argv[1:] if not a.startswith('--')][:2]
names = [l.split() for l in open(listing, encoding='utf-8').read().splitlines() if l.strip()]
RATE, STEP = 16000, 160   # 10 ms steps
pcm = array.array('h', subprocess.run(['ffmpeg', '-v', 'error', '-i', take, '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-'], capture_output=True, check=True).stdout)
loud = [max(abs(x) for x in pcm[i:i + STEP]) for i in range(0, len(pcm) - STEP, STEP)]
limit = max(loud) * 0.025
on = [i for i, v in enumerate(loud) if v > limit]
gaps = sorted(((b - a, a, b) for a, b in zip(on, on[1:]) if b - a > 8), reverse=True)   # (length, from, to)
need = len(names) - 1
join = [int(n) for a in sys.argv if a.startswith('--join=') for n in a[7:].split(',')]
if join:
    gaps = sorted(g for i, g in enumerate(sorted(gaps, key=lambda g: g[1]), 1) if i not in join)[::-1]
    if len(gaps) != need: sys.exit('%d clips after joining, %d names' % (len(gaps) + 1, len(names)))
if len(gaps) < need: sys.exit('only %d pauses for %d clips' % (len(gaps), len(names)))
cuts = sorted((a, b) for _, a, b in gaps[:need])
last = gaps[need - 1][0] * 10 if need else 0
extra = gaps[need][0] * 10 if len(gaps) > need else 0
clear = last > extra * 1.25
print('%s: %d clips, shortest pause used %d ms, longest not used %d ms %s' % (os.path.basename(take), len(names), last, extra, 'OK' if clear else '<-- CHECK'))
starts = [on[0]] + [b for _, b in cuts]
ends = [a for a, _ in cuts] + [on[-1]]
for group, a, b in zip(names, starts, ends):
    print('   %-28s %4d ms' % (group[0], (b - a) * 10))
    if '--dry' in sys.argv: continue
    s, d = max(0, a * 0.01 - 0.05), (b - a) * 0.01 + 0.17
    peak = max(loud[a:b + 1]) / 32768
    for n in group:
        if n == '-': continue
        out = os.path.join(ROOT, 'www', 'audio', n + '.mp3')
        os.makedirs(os.path.dirname(out), exist_ok=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '%.3f' % s, '-t', '%.3f' % d, '-i', take, '-ac', '1', '-ar', '44100',
            '-af', 'volume=%.2f,afade=t=in:d=0.02,afade=t=out:st=%.3f:d=0.08' % (min(6, 0.85 / peak), d - 0.08), '-b:a', '64k', '-map_metadata', '-1', out], check=True)
