"""Original guided exercises, recorded separately from the quick lessons."""
from studio import *
folder=src/'workshops'
def exercises(batch):
    for row in (folder/(batch+'.txt')).read_text('utf-8-sig').splitlines():
        if not row.strip() or row.startswith('#'):continue
        name,title,*steps=row.split('|')
        board=[step.partition('~')[0] for step in steps]
        assert 2<=len(board)<=6 and all(board),name
        cues=[]
        for i,step in enumerate(steps):
            label,_,speech=step.partition('~')
            assert speech and speech[-1] in '.!?',step
            for text in re.split(r'(?<=[.?!])\s+',speech):
                cues.append(dict(chapter=title,board=board,step=i,text=text,region=None,pause=3.2 if text.endswith('?') else 0))
        assert any(c['pause'] for c in cues),name
        yield make('x'+name,'16-03',cues,'Thực hành có hướng dẫn')
def reader(obj,c):
    store=work/'speech'
    store.mkdir(exist_ok=True)
    key=store/(hashlib.sha256(c['text'].encode()).hexdigest()+'.pcm')
    if not key.exists():
        if reader.say is None: reader.say=make_voice()
        data=bytearray()
        for a in reader.say(c['text']):
            peak=np.max(abs(a))
            assert peak>.01,c
            gain=min(.91/peak,.14/max(.01,np.sqrt(np.mean(a*a))))
            data+=np.asarray(a*gain*32767,dtype='<i2').tobytes()+bytes(2*int(sr*.14))
        key.write_bytes(data+bytes(2*int(sr*.33)))
    return key.read_bytes()
reader.say=None
if __name__=='__main__':
    batch=sys.argv[1]
    lessons=list(exercises(batch))
    print(batch,len(lessons),sum(len(o['cues']) for o in lessons),flush=True)
    if 'check' not in sys.argv:
        put(work/(batch+'-queue.json'),build_audio(lessons,reader))
