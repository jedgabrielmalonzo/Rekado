# Records every voice line into voice.js. Edit a line, run `python voices.py`, reload the game.
# Needs: pip install edge-tts, and ffmpeg on PATH.
# A line with a recording in nanay/<id>.mp3 uses that instead (ElevenLabs voices: Nanay "Aling Loleng", you "Luigi", Tita Baby "Aila Comla", Tita Girlie "Lyn Advertising"); re-record it if you change its text.
import asyncio, base64, json, pathlib, subprocess, edge_tts
NANAY, IKAW = 'fil-PH-BlessicaNeural', 'fil-PH-AngeloNeural'
# id: (subtitle, rate, pitch, what is spoken if different)
LINES = {
  's1': ("Anak! Anak! Nasaan ka na naman?", '+5%', '+25Hz', None),
  's2': ("Ay, bossing! Kumusta ang buhay-buhay? Cellphone na naman?!", '+12%', '+15Hz', None),
  's3': ("Ang dami kong lulutuin! Parating na ang mga tita mo!", '+12%', '+0Hz', None),
  's4': ("Tadtarin mo lahat ng sahog. Bilisan mo, kumukulo na ang tubig!", '+15%', '+8Hz', None),
  's5': ("Pag natagalan ka, lilipad itong tsinelas ko. Naiintindihan mo?", '+0%', '-15Hz', None),
  's6': ("Opo, 'Nay…", '+0%', '+20Hz', "Opo, Nay."),
  'BAWANG': ("Bawang muna! Umiiwas 'yan, pagurin mo!", '+10%', '+10Hz', None),
  'KAMATIS': ("Kamatis! Gumugulong 'yan, habulin mo!", '+10%', '+10Hz', None),
  'SIBUYAS': ("Sibuyas! Huwag kang iiyak.", '+12%', '+5Hz', None),
  'LUYA': ("O, luya. Iisa lang ang totoo diyan.", '+15%', '+0Hz', None),
  'SILI': ("Sili! Ang bilis! Dalawang beses iiwas 'yan!", '+18%', '+18Hz', None),
  'BANGUS': ("Bangus! Ang dulas niyan! Tatlong beses mong tadtarin!", '+5%', '+15Hz', None),
  'TALONG': ("Talong! Dalawang beses mong tadtarin!", '+12%', '+5Hz', None),
  'PATATAS': ("Patatas! Huwag mong hayaang gumulong!", '+10%', '+10Hz', None),
  'LIEMPO': ("Liempo! Ang kapal niyan! Tatlong beses, ha!", '+8%', '+15Hz', None),
  'OKRA': ("Okra! Dumadami 'yan! Hanapin mo ang totoo!", '+10%', '+5Hz', None),
  'AMPALAYA': ("Ampalaya! Umiwas na, iiwas pa ulit!", '+10%', '+5Hz', None),
  'KALABASA': ("Kalabasa! Ang tigas ng ulo niyan! Tatlong beses 'yan!", '+8%', '+15Hz', None),
  'd0': ("Unang ulam, tortang talong!", '+8%', '+10Hz', None),
  'd1': ("Paalis na raw si Tita Baby! Adobo naman!", '+12%', '+10Hz', None),
  'd2': ("Kasama pala si Tita Girlie! Pinakbet, dali!", '+12%', '+10Hz', None),
  'd3': ("Nasa kanto na sila! Bicol Express, bilis!", '+15%', '+15Hz', None),
  'd4': ("Nasa tapat na sila! Panghuli, sinigang na bangus!", '+15%', '+18Hz', None),
  'cry': ("Aray ko! Ang hapdi ng mata ko!", '+12%', '+25Hz', None),
  # the ending
  'e1': ("Ayan, nakahain na lahat! Malapit nang mag-alas dose!", '+8%', '+12Hz', None),
  'e2': ("Tao po! Nandito na kami!", '+10%', '+45Hz', None),
  'e3': ("Uy, ang laki mo na! May jowa ka na ba?", '+6%', '-32Hz', None),
  't1': ("Mga kapitbahay, tabi muna! Dadaan ang pinakamaganda sa buong barangay!", '+6%', '-32Hz', None),
  'song': ("♪ Panis Ka Na, by YOUNGSTA ♪", '+0%', '+0Hz', None),   # 1:21.0 to 1:32.3 of the song, used with the artist's permission. Fallback: nanay/song-original-rap.mp3 (100 BPM, set it in story.js)
  't2': ("Ay, ako ba 'yon? Siyempre, ako!", '+10%', '+45Hz', None),
  't3': ("Pasok pa lang namin, panis na kayong lahat!", '+10%', '+0Hz', None),
  'e4': ("Tita naman…", '-5%', '+10Hz', "Tita naman."),
  'e5': ("Anak… ang sarap.", '-18%', '+5Hz', "Anak. Ang sarap."),
  'e6': ("Mga mare, anak ko ang nagluto niyan! Anak ko!", '+12%', '+22Hz', None),
  'e7': ("Masarap… pero medyo maalat.", '-5%', '-32Hz', "Masarap. Pero medyo maalat."),
  'e8': ("Anong maalat?! Asan na ang tsinelas ko?!", '+15%', '+25Hz', None),
  'e9': ("Tatlo! Dalawa! Isa!", '-10%', '+15Hz', None),
  'e10': ("Manigong Bagong Taon, anak!", '+5%', '+25Hz', None),
  'e11': ("O, bossing, tapos na ang kasiyahan. Ikaw na ang maghugas.", '+0%', '-5Hz', None),
  'w1': ("Boss, matagal pa ba 'yan?", '+10%', '+5Hz', "Matagal pa ba yan?"),
  'w2': ("Isa… Dalawa…", '-15%', '-10Hz', "Isa! Dalawa!"),
  'w3': ("ASAN NA TSINELAS KO?!", '+15%', '+30Hz', "Asan na ang tsinelas ko?!"),
  'lose': ("Hay naku! Lechon manok na lang!", '+5%', '-5Hz', None),
  'win': ("Ang galing ng anak ko! Kain na!", '+10%', '+20Hz', None),
}
async def record(k, v):
  text, rate, pitch, spoken = v
  own = pathlib.Path('nanay', k + '.mp3')
  raw = own.read_bytes() if own.exists() else b''
  if not raw:
   async for c in edge_tts.Communicate(spoken or text, IKAW if k in ('s6', 'cry', 'e4') else NANAY, rate=rate, pitch=pitch).stream():
     if c['type'] == 'audio': raw += c['data']
  trim = 'silenceremove=start_periods=1:start_threshold=-45dB'
  song = k == 'song'
  mp3 = subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-af', f'{trim},areverse,{trim},areverse,loudnorm=I={-18 if song else -16}:TP=-1.5', '-ac', '1', '-ar', '44100' if song else '24000', '-b:a', '96k' if song else '48k', '-f', 'mp3', '-'], input=raw, capture_output=True, check=True).stdout
  assert len(mp3) > 3000, f'{k}: no audio came back'
  print(k, f'{len(mp3) / 6000:.1f}s', text)
  return k, {'t': text, **({'s': round(len(mp3) / 12000, 2)} if song else {}), 'd': base64.b64encode(mp3).decode()}   # s = seconds, when the bitrate is not the usual 48k
async def main():
  gate = asyncio.Semaphore(4)
  async def one(k, v):
    async with gate: return await record(k, v)
  out = dict(await asyncio.gather(*[one(k, v) for k, v in LINES.items()]))
  open('voice.js', 'w', encoding='utf8', newline='\n').write('// Made by voices.py: t = subtitle, d = mp3\nexport const VOICE = ' + json.dumps(out, ensure_ascii=False, indent=0) + ';\n')
asyncio.run(main())
