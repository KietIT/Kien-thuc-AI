"""Produce self-contained classroom clips once, then assemble per-page MP4s."""
from pathlib import Path
import os,sys,re,json,wave,hashlib,time,subprocess,itertools
from concurrent.futures import ThreadPoolExecutor
from voice import pages, scripts, make_voice
import numpy as np
src=Path(__file__).parent
work=Path('.ocr/studio')
media=work/'clips'
media.mkdir(parents=True,exist_ok=True)
sr=22050
texts=dict(scripts())
def read(p):
    return json.loads(p.read_text('utf-8'))
def put(path,v):
    tmp=path.with_suffix('.new')
    tmp.write_text(json.dumps(v,ensure_ascii=False),'utf-8')
    tmp.replace(path)
def groups(cues,field):
    for name,group in itertools.groupby(cues,key=lambda c:c.get(field)):
        yield name,list(group)
def make(unit,key,cues,subject=None):
    return dict(id=unit,source=key,studio=True,subject=subject,title=pages[key]['title'],cues=cues)
def foundations():
    # Keep a separate source track on each page, with a repeatable jump point for every interview panel.
    blocks={}
    for path in sorted((src/'course').glob('*.txt')):
        for row in path.read_text('utf-8-sig').splitlines():
            if '|' in row and not row.startswith('#'):
                code,title,*_ = row.split('|')
                blocks[title]=code
    cases=set()
    for key,p in pages.items():
        meta=read(Path('public/lessons')/(key+'.json'))
        if key=='16-02':
            meta=read(Path('public/pilot/16-02.json'))
            for j,(name,seq) in enumerate(groups(meta['cues'],'chapter')):
                for cue in seq:
                    cue['chapter']=name.partition(' · ')[-1]
                    cue['region']=None
                yield make('demo'+str(j),key,seq)
            continue
        base=read(Path('.ocr/lectures')/(key+'.json'))['cues']
        for idx,c in enumerate(base):
            c['chapter']='Câu hỏi trên trang' if p['regions'] else 'Giới thiệu bộ tài liệu' if p['title']=='Trang bìa' else 'Đọc sơ đồ và đặt vấn đề'
            if p['regions'] and c['region'] is not None and c['region']>=0:
                c['lead']=3.5
            c['original']=idx
        base[-1]['chapter']='Mẹo nhớ'
        yield make('s'+key,key,base[:-1])
        yield make('t'+key,key,base[-1:])
        for title,seq in groups(meta['cues'],'chapter'):
            if title not in blocks or title in cases: continue
            cases.add(title)
            for c in seq:
                if c['text'].endswith('?'): c['pause']=2.8
            yield make('b'+blocks[title],key,seq,'Ví dụ trên bảng')
    print('Cases:',len(cases),'unused:',set(blocks)-cases,flush=True)

def build_audio(lessons,reader):
    say=None
    result=[]
    for obj in lessons:
        name=obj['id']
        wav=work/(name+'.wav')
        meta=work/(name+'.json')
        stamp=hashlib.sha256(json.dumps(obj,ensure_ascii=False).encode()).hexdigest()[:20]
        result.append(dict(id=name,source=obj['source']))
        if wav.exists() and meta.exists() and read(meta).get('stamp')==stamp:continue
        obj['stamp']=stamp
        tmp=wav.with_suffix('.part')
        with wave.open(str(tmp),'wb') as dest:
            dest.setparams((1,2,sr,0,'NONE','NONE'))
            for c in obj['cues']:
                pcm=reader(obj,c)
                if pcm is None:
                    if say is None:say=make_voice()
                    data=bytearray()
                    for a in say(c['text']):
                        peak=np.max(abs(a))
                        assert peak>.01,c
                        gain=min(.91/peak,.14/max(.01,np.sqrt(np.mean(a*a))))
                        data+=np.asarray(a*gain*32767,dtype='<i2').tobytes()+bytes(2*int(sr*.14))
                    pcm=data+bytes(2*int(sr*.33))
                assert len(pcm)>sr*.22,(name,c)
                c['start']=round(dest.tell()/sr,4)
                dest.writeframes(bytes(round(sr*c.get('lead',0))*2)+pcm+bytes(round(sr*c.get('pause',0))*2))
                c['end']=round(dest.tell()/sr,4)
            dest.writeframes(bytes(2*round(.45*sr)))
            c['end']=obj['duration']=round(dest.tell()/sr,4)
        tmp.replace(wav)
        put(meta,obj)
        if len(result)%25==0:print('audio',name,len(result),flush=True)
    return result

def cached(obj,c):
    folder={'s':'lectures','t':'lectures','b':'seminar','d':'pilot'}[obj['id'][0]]
    with wave.open(str(Path('.ocr')/folder/(obj['source']+'.wav')),'rb') as f:
        f.setpos(round(sr*c['start']))
        # Pilot narration already contains the thinking interval.
        end=c['end']-(c.get('pause',0) if folder=='pilot' else 0)
        return f.readframes(round(sr*(end-c['start'])))

def run(batch):
    import encode
    encode.cache=work
    encode.output=media
    jobs=work/(batch+'-queue.json')
    todo=[x for x in read(jobs) if not (media/(x['id']+'.json')).exists() or read(media/(x['id']+'.json'))['stamp']!=read(work/(x['id']+'.json'))['stamp']]
    if not todo:return
    todo.sort(key=lambda x:x['id'])
    queue=work/(batch+'-todo.json')
    put(queue,todo)
    cmd=['node','tools/lectures/render.mjs']
    env={**os.environ,'LECTURE_CACHE':str(work),'ATLAS_UNITS':str(queue)}
    proc=subprocess.Popen(cmd,env=env)
    def produce(i):
        t=time.monotonic()
        for item in todo[i::2]:
            k=item['id']
            shots=work/k/'shots.json'
            while not shots.exists() or shots.stat().st_mtime<(work/(k+'.json')).stat().st_mtime:
                if proc.poll() is not None: raise RuntimeError('Missing frames for '+k)
                time.sleep(.45)
            encode.build(work/k)
            if time.monotonic()-t>25:
                print('encoded',k,flush=True)
                t=time.monotonic()
    try:
        with ThreadPoolExecutor(2) as pool:list(pool.map(produce,range(2)))
        assert proc.wait()==0
    finally:
        if proc.poll() is None:proc.terminate()

if __name__=='__main__':
    if sys.argv[1]=='base':
        put(work/'base-queue.json',build_audio(foundations(),cached))
    elif sys.argv[1]=='run':run(sys.argv[2])
