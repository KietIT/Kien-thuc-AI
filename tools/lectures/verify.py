"""Decode local videos and verify every spoken cue against the lesson source."""
import sys,json
sys.path.insert(0,'.ocr/video-lib')
import av,numpy as np
from voice import pages,scripts,output
from seminar import curriculum,signature
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
source=dict(scripts())
expanded=curriculum()
assert set(expanded)=={k for k,v in pages.items() if v['title']!='Trang bìa'}
assert set(source)==set(pages)
def verify(k,folder=output):
    meta=json.loads((folder/f'{k}.json').read_text('utf8'))
    cues=meta['cues']
    if folder!=output:
        from pilot import plan
        # The recorded pauses may be longer than the minimum in the script.
        planned=plan()
        assert len(cues)==len(planned)
        for cue,line in zip(cues,planned):
            assert {k:v for k,v in cue.items() if k not in ('start','end','pause')}=={k:v for k,v in line.items() if k!='pause'}
            assert cue['pause']>=line['pause']-.3 and cue['pause']<cue['end']-cue['start']
        assert all(c['end']==d['start'] for c,d in zip(cues,cues[1:]))
        assert len(set(c['chapter'] for c in cues))==13
        assert sum(c['region']==-1 for c in cues)==1
    elif k in expanded:
        assert signature(expanded[k])==meta['version'],k
        assert [{a:b for a,b in c.items() if a not in ('start','end')} for c in cues]==expanded[k],k
    else:
        assert [(s['text'],s['region']) for s in cues]==source[k],k
    with av.open(str(folder/f'{k}.mp4')) as container:
        video=container.streams.video[0]
        audio=container.streams.audio[0]
        assert (video.cctx.width,video.cctx.height)==(1920,1080) and video.codec_context.name=='h264',k
        assert audio.codec_context.name=='aac',k
        for stream in [video,audio]:
            stream.codec_context.thread_count=2
            assert abs(meta['duration']-float(stream.duration*stream.time_base))<.16,k
        frames=[]
        sound=[]
        for frame in container.decode(video,audio):
            if isinstance(frame,av.VideoFrame):
                frames.append(frame.time)
            else:
                sound.append(frame.to_ndarray().ravel())
        samples=np.concatenate(sound)
        assert frames and all(b>a for a,b in zip(frames,frames[1:])),k
        for c in cues:
            assert min(abs(t-c['start']) for t in frames)<.04,(k,c)
            clip=samples[int(audio.cctx.rate*c['start']):int(audio.cctx.rate*c['end'])]
            assert np.max(np.abs(clip))>.03,(k,c)
        return len(frames)
if '--pilot' in sys.argv:
    print('Pilot verified:',verify('16-02',Path('public/pilot')),'frames. All speech cues have audio and video.')
else:
    with ThreadPoolExecutor(2) as pool:
        print('Decoded',len(pages),'videos and',sum(pool.map(verify,pages)),'frames. Every cue has sound and a corresponding frame.')
