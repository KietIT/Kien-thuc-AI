"""Validate clip sources once, verify every final MP4 stream and timeline."""
from assemble import *
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
from studio import texts
def inspect(path,meta,full):
    with av.open(str(path)) as f:
        vs,a=f.streams.video[0],f.streams.audio[0]
        assert (vs.cctx.width,vs.cctx.height,vs.cctx.name,a.cctx.name)==(1920,1080,'h264','aac'),path
        for s in (vs,a):
            s.cctx.thread_count=2
            assert abs(float(s.duration*s.time_base)-meta['duration'])<.16,path
        chapters=f.chapters()
        if chapters:
            starts=[c for i,c in enumerate(meta['cues']) if not i or c['chapter']!=meta['cues'][i-1]['chapter']]
            assert len(chapters)==len(starts),path
            for section,c in zip(chapters,starts):
                assert section['metadata']['title']==c['chapter'],path
                assert abs(float(section['start']*section['time_base'])-c['start'])<.01,path
        times=[]
        samples=[]
        if full:
            for frame in f.decode(vs,a):
                if isinstance(frame,av.VideoFrame):times.append(frame.time)
                else:samples.append(frame.to_ndarray().ravel())
            samples=np.concatenate(samples)
        else:
            last=[-1,-1]
            for p in f.demux(vs,a):
                if not p.size:continue
                idx=p.stream.index
                assert p.pts>last[idx],(path,p.pts,last)
                if idx==0:times.append(p.pts/15360)
                else: assert p.pts in [0,last[1]+1024],path
                last[idx]=p.pts
        assert times and times[0]==0
        timeline=np.array(times)
        for c in meta['cues']:
            assert min(abs(timeline-c['start']))<.041,(path,c)
            if full:
                pcm=samples[round(c['start']*sr):round(c['end']*sr)]
                assert np.max(np.abs(pcm))>.03,(path,c)
        return len(times)

def check_unit(name):
    meta=info(name)
    if name.startswith(('s','b','t','demo')):
        folder={'s':'lectures','t':'lectures','b':'seminar','d':'pilot'}[name[0]]
        source=read(Path('.ocr')/folder/(meta['source']+'.json'))['cues']
        for cue in meta['cues']:
            assert cue['text'] in [a['text'] for a in source],(name,cue['text'])
    token=work/(name+'.verified')
    path=media/(name+'.mp4')
    if token.exists() and token.stat().st_mtime>path.stat().st_mtime:return int(token.read_text())
    n=inspect(path,meta,True)
    token.write_text(str(n))
    return n

def final(k):
    data=read(output/(k+'.json'))
    seq=tasks[k]
    assert data['units']==seq,k
    cues=data['cues']
    assert [c['text'] for c in cues]==[c['text'] for code in seq for c in info(code)['cues']],k
    assert [(c['text'],c['region']) for c in cues if 'original' in c and not c.get('illustration')]==texts[k],k
    assert all(c['start']<c['end'] for c in cues) and all(c['end']==d['start'] for c,d in zip(cues,cues[1:])),k
    assert cues[-1]['region']==-1 and sum(c.get('pause',0)>0 or c.get('lead',0)>0 for c in cues)>0,k
    assert data['duration']>read(Path('public/lessons')/(k+'.json'))['duration'],k
    path=output/(k+'.mp4')
    token=work/(k+'.checked')
    if not token.exists() or token.stat().st_mtime<=path.stat().st_mtime:
        n=inspect(path,data,False)
        assert n==sum(counts[code] for code in seq),k
        token.write_text(str(n))
    return len(cues)

tasks=plans()
if '--ready' in sys.argv:
    tasks={k:v for k,v in tasks.items() if (output/(k+'.json')).exists()}
else:assert set(tasks)==set(pages)-{'16-02'},set(pages)-set(tasks)
units=sorted({code for seq in tasks.values() for code in seq})
with ThreadPoolExecutor(2) as pool:
    counts=dict(zip(units,pool.map(check_unit,units)))
    print(len(units),'clips decoded',sum(counts.values()),'frames',flush=True)
    print(len(tasks),'new lessons verified',sum(pool.map(final,tasks)),'cues',flush=True)
