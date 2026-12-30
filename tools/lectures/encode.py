from pathlib import Path
import sys,wave,json,io,math,time,os
sys.path[:0]=['.ocr/video-lib','.ocr/levels']
import av,numpy as np
from fractions import Fraction
from PIL import Image

cache=Path(os.environ.get('LECTURE_CACHE','.ocr/lectures'))
output=Path('public/lessons')
def master(a):
    # 22.05 kHz speech. Apply K-weighting and gate quiet 400 ms windows.
    import pyloudnorm as pyln
    level=pyln.Meter(22050).integrated_loudness(a)
    a=a*10**((-14-level)/20)
    peaks=np.abs(a)>.8
    a[peaks]=np.sign(a[peaks])*(.8+.15*np.tanh((np.abs(a[peaks])-.8)/.15))
    return a.astype(np.float32)
def build(d):
    k=d.name
    lesson=json.loads((cache/(k+'.json')).read_text('utf8'))
    shots=json.loads((d/'shots.json').read_text())
    tmp=cache/(k+'.mp4')
    with wave.open(str(cache/(k+'.wav')),'rb') as f:
        a=master(np.frombuffer(f.readframes(f.getnframes()),'<i2').astype('float32')/32768)
    with av.open(str(tmp),'w',options={'movflags':'+faststart'}) as mux:
        video=mux.add_stream('libx264',rate=30)
        video.cctx.width=1920
        video.cctx.height=1080
        video.cctx.pix_fmt='yuv420p'
        video.codec_context.thread_count=3
        video.cctx.options={'preset':'superfast','crf':'19','tune':'stillimage','bf':'0','g':'8'}
        tick=Fraction(1,30)
        video.codec_context.time_base=tick
        audio=mux.add_stream('aac',rate=22050)
        audio.cctx.layout='mono'
        audio.cctx.bit_rate=64000
        def picture(frame,n):
            frame.pts=n
            frame.time_base=tick
            mux.mux(video.encode(frame))
        for i,t in enumerate(shots):
            with av.open(str(d/f'{i}.jpg'),'r',format='mjpeg') as image:
                frame=next(image.decode(video=0)).reformat(format='yuv420p',dst_color_range='MPEG')
                picture(frame,round(t*30))
        picture(frame,round(lesson['duration']*30)-1)
        mux.mux(video.encode(None))
        for offset in range(0,len(a),8192):
            f=av.AudioFrame.from_ndarray(a[None,offset:offset+8192],format='fltp',layout='mono')
            f.sample_rate=22050
            f.pts=offset
            f.time_base=Fraction(1,22050)
            mux.mux(audio.encode(f))
        mux.mux(audio.encode(None))
    with av.open(str(tmp)) as m:
        assert len(m.streams)==2
        for s in m.streams:
            assert abs(float(s.duration*s.time_base)-lesson['duration'])<.15,(k,s.duration,s.time_base)
    tmp.replace(output/(k+'.mp4'))
    metadata=output/(k+'.json')
    metadata.with_suffix('.tmp').write_text(json.dumps(lesson,ensure_ascii=False),'utf8')
    metadata.with_suffix('.tmp').replace(metadata)
if __name__=='__main__':
    start=time.time()
    n=0
    for q in sorted(cache.glob('*/shots.json')):
        d=q.parent
        out=output/(d.name+'.mp4')
        if len(sys.argv)>1 and d.name not in sys.argv:continue
        if out.exists() and out.stat().st_mtime>=q.stat().st_mtime:continue
        build(d)
        n+=1
        if n%10==1:print(n,d.name,round(time.time()-start,2),flush=True)
    print('Encoded',n)


