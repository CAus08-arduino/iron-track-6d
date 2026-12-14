#!/usr/bin/env python3
"""Genera cada frase con Harry (ElevenLabs v3) y la procesa con ffmpeg: tono -4 semitonos + saturación (versión "Rocky C")."""
import json, os, subprocess, sys, tempfile
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, '..', 'src', 'assets', 'voice')
phrases = json.load(open(os.path.join(here, 'phrases.json')))
VOICES = {'callum': 'N2lVS1w4EtoT3dr4eOWO', 'harry': 'SOYHLrjzK2X1ezoPC6cr'}
tmp = tempfile.mkdtemp()
FILTER = ("asetrate=44100*0.8,aresample=44100,atempo=1.25,highpass=f=70,volume=5,asoftclip=type=tanh,volume=0.35,"
          "equalizer=f=120:t=q:w=1:g=5,equalizer=f=2600:t=q:w=1.2:g=4,lowpass=f=7000,"
          "acompressor=threshold=-18dB:ratio=5:attack=5:release=80,alimiter=limit=0.95")
def tts(voice, text, dest):
    body = json.dumps({'text': '[shouting] ' + text, 'model_id': 'eleven_v3',
                       'voice_settings': {'stability': 0.5, 'similarity_boost': 0.9, 'style': 0.8, 'use_speaker_boost': True}})
    r = subprocess.run(['curl', '-s', '-o', dest, '-w', '%{http_code}', '-X', 'POST',
        f'https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_64',
        '-H', 'Content-Type: application/json', '-d', body], capture_output=True, text=True)
    if r.stdout.strip() != '200':
        print('FAIL', text, open(dest, errors='ignore').read()[:200]); sys.exit(1)
sys.path.insert(0, here)
from f0 import f0
raw = {}
for key, text in phrases.items():
    src = os.path.join(tmp, key + '.mp3')
    tts(VOICES['harry'], text, src)
    raw[key] = (src, f0(src))
# Repite las frases cuyo tono se desvía (la voz "se cambia" a otra): máx. 3 intentos cada una
import statistics
med = statistics.median(v for _, v in raw.values() if v)
print('tono mediano', round(med), 'Hz')
for key, (src, v) in list(raw.items()):
    tries = 0
    while (not v or abs(v - med) / med > 0.2) and tries < 3:
        tries += 1
        print('  repito', key, round(v), 'Hz, intento', tries)
        tts(VOICES['harry'], phrases[key], src); v = f0(src)
    raw[key] = (src, v)
for key, (src, v) in raw.items():
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-af', FILTER, '-b:a', '64k', os.path.join(out, key + '.mp3')], check=True)
    print('OK', key, round(v))
