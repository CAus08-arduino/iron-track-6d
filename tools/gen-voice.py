#!/usr/bin/env python3
"""Genera los audios del coach con ElevenLabs. Uso: python3 tools/gen-voice.py [VOICE_ID]
La clave la inyecta el proxy / se pasa por la variable ELEVEN_API_KEY."""
import json, os, subprocess, sys
voice = sys.argv[1] if len(sys.argv) > 1 else 'VR6AewLTigWG4xSOukaG'
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, '..', 'src', 'assets', 'voice')
os.makedirs(out, exist_ok=True)
phrases = json.load(open(os.path.join(here, 'phrases.json')))
hdr = ['-H', f"xi-api-key: {os.environ['ELEVEN_API_KEY']}"] if os.environ.get('ELEVEN_API_KEY') else []
for key, text in phrases.items():
    body = json.dumps({'text': text, 'model_id': 'eleven_multilingual_v2', 'language_code': 'es',
                       'voice_settings': {'stability': 0.4, 'similarity_boost': 0.8, 'style': 0.55, 'use_speaker_boost': True, 'speed': 1.05}})
    dest = os.path.join(out, key + '.mp3')
    r = subprocess.run(['curl', '-s', '-o', dest, '-w', '%{http_code}', '-X', 'POST',
        f'https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_64',
        '-H', 'Content-Type: application/json', *hdr, '-d', body], capture_output=True, text=True)
    ok = r.stdout.strip() == '200'
    print(('OK  ' if ok else 'FAIL ') + key, os.path.getsize(dest) if os.path.exists(dest) else 0)
    if not ok:
        print(open(dest, errors='ignore').read()[:300]); os.remove(dest); sys.exit(1)
