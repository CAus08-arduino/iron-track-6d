#!/usr/bin/env python3
"""Genera cada frase con Callum y Harry (ElevenLabs v3) y las mezcla/procesa con ffmpeg (versión "Rocky B")."""
import json, os, subprocess, sys, tempfile
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, '..', 'src', 'assets', 'voice')
phrases = json.load(open(os.path.join(here, 'phrases.json')))
VOICES = {'callum': 'N2lVS1w4EtoT3dr4eOWO', 'harry': 'SOYHLrjzK2X1ezoPC6cr'}
tmp = tempfile.mkdtemp()
FILTER = ("[0:a]asetrate=44100*0.89,aresample=44100,atempo=1.1236[a];"
          "[1:a]asetrate=44100*0.8,aresample=44100,atempo=1.25,adelay=25|25[b];"
          "[a][b]amix=inputs=2:duration=longest:weights=1 0.8:normalize=0,highpass=f=70,volume=5,asoftclip=type=tanh,volume=0.35,"
          "equalizer=f=120:t=q:w=1:g=5,equalizer=f=2600:t=q:w=1.2:g=4,lowpass=f=7000,"
          "acompressor=threshold=-18dB:ratio=5:attack=5:release=80,alimiter=limit=0.95")
def tts(voice, text, dest):
    body = json.dumps({'text': '[shouting] ' + text, 'model_id': 'eleven_v3',
                       'voice_settings': {'stability': 0.0, 'similarity_boost': 0.8, 'style': 1.0, 'use_speaker_boost': True}})
    r = subprocess.run(['curl', '-s', '-o', dest, '-w', '%{http_code}', '-X', 'POST',
        f'https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_64',
        '-H', 'Content-Type: application/json', '-d', body], capture_output=True, text=True)
    if r.stdout.strip() != '200':
        print('FAIL', text, open(dest, errors='ignore').read()[:200]); sys.exit(1)
for key, text in phrases.items():
    a, b = os.path.join(tmp, key + '-a.mp3'), os.path.join(tmp, key + '-b.mp3')
    tts(VOICES['callum'], text, a); tts(VOICES['harry'], text, b)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', a, '-i', b, '-filter_complex', FILTER, '-b:a', '64k', os.path.join(out, key + '.mp3')], check=True)
    print('OK', key)
