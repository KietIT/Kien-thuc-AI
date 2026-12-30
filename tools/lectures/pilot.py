"""One standalone lesson. Use the Piper Python for voice, the project Python for encode."""
import re, sys, wave, json, hashlib
from pathlib import Path
import numpy as np
from voice import make_voice

cache = Path('.ocr/pilot')
cache.mkdir(exist_ok=True)
source = Path(__file__).with_suffix('.txt')
key = '16-02'
sr = 22050

def plan():
    cues, chapters = [], {}
    for row in source.read_text('utf-8-sig').splitlines():
        if not row.strip(): continue
        if row.startswith('# '):
            chapter = row[2:]
            assert chapter not in chapters
            board = chapters[chapter] = []
        elif row.startswith('@'):
            step = len(board)
            board.append(row[1:])
        elif '|' in row:
            scene = row.split('|')
            assert len(scene) == {'page':2,'list':5,'formula':4,'mail':5,'rings':2,'net':2,'table':10,'matrix':2,'bars':2}[scene[0]],row
        else:
            row,_,pause = row.partition('~')
            sentences = re.split(r'(?<=[.?!])\s+',row)
            for i,text in enumerate(sentences):
                assert text.strip() and text[-1] in '.?!',text
                cues.append(dict(chapter=chapter,board=board,step=step,scene=scene,text=text,
                    pause=float(pause or 0) if i==len(sentences)-1 else 0,
                    region=-1 if board[step].startswith('Mẹo nhớ') and i==0 and cues[-1]['step']!=step else None))
    return cues

def audio():
    cues=plan()
    say=None
    bank=cache/'phrases'
    bank.mkdir(exist_ok=True)
    with wave.open(str(cache/(key+'.wav')),'wb') as f:
        f.setparams((1,2,sr,0,'NONE','NONE'))
        for i,c in enumerate(cues):
            text=c['text'].replace('Deep Learning','đíp lơ ninh')
            p=bank/(hashlib.sha256(text.encode()).hexdigest()+'.pcm')
            if not p.exists():
                if say is None: say=make_voice()
                data=bytearray()
                for x in say(text):
                    peak=np.max(abs(x))
                    assert peak>.01,text
                    gain=min(.93/peak,.14/max(.01,np.sqrt(np.mean(x*x))))
                    data.extend(np.asarray(x*gain*32767,dtype='<i2').tobytes())
                    data.extend(bytes(2*int(sr*.14)))
                assert len(data)>sr*.3,text
                p.write_bytes(data)
            c['start']=round(f.tell()/sr,3)
            f.writeframes(p.read_bytes())
            nextcue=cues[i+1] if i+1<len(cues) else None
            br=1.2 if not nextcue or nextcue['chapter']!=c['chapter'] else .65 if nextcue['scene']!=c['scene'] else .28
            f.writeframes(bytes(2*int(sr*(br+c['pause']))))
            c['end']=round(f.tell()/sr,3)
            if not nextcue or nextcue['chapter']!=c['chapter']:print(c['chapter'],i+1,c['end'],flush=True)
    lesson=dict(id=key,title='Nền tảng AI',pilot=True,cues=cues,duration=cues[-1]['end'])
    (cache/(key+'.json')).write_text(json.dumps(lesson,ensure_ascii=False),'utf8')

if __name__=='__main__':
    if 'voice' in sys.argv: audio()
    elif 'encode' in sys.argv:
        import encode
        import shutil
        encode.cache=cache
        encode.output=cache/'export'
        encode.output.mkdir(exist_ok=True)
        encode.build(cache/key)
        target=Path('public/pilot')
        target.mkdir(exist_ok=True)
        for ext in ['.mp4','.json']:
            shutil.copyfile(encode.output/(key+ext),target/(key+ext))
    else:
        cues=plan()
        print(len(cues),'sentences',sum(len(c['text'].split()) for c in cues),'words')
