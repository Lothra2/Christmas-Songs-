"""Records the narrator (story.js VOICE) with Fish Audio. Usage: python3 tools/voice.py [+es|+en] [key ...]   Needs FISH_API_KEY, node, ffmpeg."""
import json, os, subprocess, sys, concurrent.futures as cf
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = json.loads(subprocess.check_output(['node', '-e', 'global.window={};require(process.argv[1]);console.log(JSON.stringify(window.VOICE))', here + '/story.js']))
REF = {'es': 'a915219a5a4d477a82480860f80ac05d', 'en': '933563129e564b19a115bedd57b7406a'}  # official Fish Audio voices: Manuela (Latin American Spanish, Colombia), Sarah
langs = [a[1:] for a in sys.argv[1:] if a[0] == '+'] or ['es', 'en']; only = {a for a in sys.argv[1:] if a[0] != '+'}  # +es records only Spanish
def rec(job):
    k, i, lang = job; out = f'{here}/snd/{lang}/{k}.mp3'; os.makedirs(os.path.dirname(out), exist_ok=True); raw = out + '.raw'
    body = json.dumps({'text': V[k][i], 'reference_id': REF[lang], 'format': 'mp3', 'mp3_bitrate': 128, 'prosody': {'speed': 0.95}, 'latency': 'normal'})
    r = subprocess.run(['curl', '-s', '-m', '90', '-w', '%{http_code}', '-o', raw, '-H', 'Content-Type: application/json', '-H', 'model: s1', '-H', 'Authorization: Bearer ' + os.environ.get('FISH_API_KEY', 'x'), '-d', body, 'https://api.fish.audio/v1/tts'], capture_output=True, text=True)
    if r.stdout != '200': return k, lang, r.stdout, open(raw).read()[:200] if os.path.exists(raw) else ''
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-17:TP=-1.5', '-ac', '1', '-ar', '32000', '-b:a', '48k', out], check=True); os.remove(raw)
    return k, lang, os.path.getsize(out)
jobs = [(k, i, l) for k in V if not only or k in only for i, l in enumerate(('es', 'en')) if l in langs]
with cf.ThreadPoolExecutor(4) as ex:
    for r in ex.map(rec, jobs): print(*r)
