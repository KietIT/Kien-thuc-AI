"""Join compatible 1080p H.264/AAC clips without re-encoding speech. Run from repo root."""
import sys, json, os, shutil, time, hashlib
from pathlib import Path
from fractions import Fraction
from functools import lru_cache
sys.path.insert(0,'.ocr/video-lib')
import av
from studio import read, media, work, pages, src, put, sr

output=Path('public/pilot')
outlines=src/'outlines'
def plans():
    result={}
    for path in sorted(outlines.glob('*.txt')):
        for row in path.read_text('utf-8-sig').splitlines():
            if not row or row.startswith('#'): continue
            code,*refs=row.split()
            k=code[:2]+'-'+code[2:]
            assert k in pages and k not in result and k!='16-02',k
            seq=['s'+k]
            for r in refs:
                if r.startswith('@'):seq.append('s'+r[1:3]+'-'+r[3:])
                elif r.startswith('!'):seq.append('demo'+r[1:])
                elif r.startswith('+'):seq.append('x'+r[1:])
                elif r.startswith('-'):seq.append('b'+r[1:])
                else:seq.extend(['b'+r,'x'+r])
            seq.append('t'+k)
            assert len(set(seq))==len(seq),(k,seq)
            result[k]=seq
    return result

@lru_cache(None)
def info(code):
    return read(media/(code+'.json'))

def publish(k,seq):
    assert k!='16-02'
    fingerprint=hashlib.sha256(json.dumps([(name,info(name)['stamp']) for name in seq]).encode()).hexdigest()
    if (output/(k+'.mp4')).exists() and (output/(k+'.json')).exists() and read(output/(k+'.json')).get('version')==fingerprint:return False
    if shutil.disk_usage(work).free<6_000_000_000:raise RuntimeError('Disk space low')
    cues=[]
    total=0
    video_tick=15360
    tmp=work/('full-'+k+'.mp4')
    with av.open(str(tmp),'w',options={'movflags':'+faststart'}) as dest:
        for j,name in enumerate(seq):
            meta=info(name)
            offset=total/sr
            for cue in meta['cues']:
                c=dict(cue)
                if name.startswith('s') and name[1:]!=k:
                    c.update(illustration=name[1:],chapter=pages[name[1:]]['title'],region=None)
                elif name.startswith('demo'):
                    c.update(illustration='16-02')
                c['start']=round(c['start']+offset,4)
                if cues:cues[-1]['end']=c['start']
                cues.append(c)
            with av.open(str(media/(name+'.mp4'))) as part:
                if not j:
                    streams=[dest.add_stream_from_template(stream) for stream in part.streams]
                    configs=[stream.codec_context.extradata for stream in part.streams]
                assert [s.codec_context.extradata for s in part.streams]==configs,name
                assert part.streams[0].time_base==Fraction(1,video_tick) and part.streams[1].time_base==Fraction(1,sr)
                base=[round(total*video_tick/sr),total]
                for packet in part.demux():
                    if not packet.size or packet.pts<0:continue
                    idx=packet.stream.index
                    packet.pts+=base[idx]
                    packet.dts+=base[idx]
                    if idx==1:total=packet.pts+1024
                    packet.stream=streams[idx]
                    dest.mux(packet)
                assert abs(total/sr-offset-meta['duration'])<.11,(k,name)
    duration=round(total/sr,4)
    cues[-1]['end']=duration
    with av.open(str(tmp)) as f:
        for stream in f.streams:
            assert abs(float(stream.duration*stream.time_base)-duration)<.15,k
    obj=dict(id=k,title=pages[k]['title'],version=fingerprint,units=seq,duration=duration,cues=cues)
    target=output/(k+'.mp4')
    try: tmp.replace(target)
    except PermissionError:shutil.copyfile(tmp,target)
    put(output/(k+'.json'),obj)
    print(k,round(duration),len(cues),flush=True)
    return True

if __name__=='__main__':
    args=sys.argv[1:]
    tasks=plans()
    if len(args)==1 and (outlines/(args[0]+'.txt')).exists():
        args=[line[:2]+'-'+line[2:4] for line in (outlines/(args[0]+'.txt')).read_text('utf-8-sig').splitlines() if line[:1].isdigit()]
    for k,seq in tasks.items():
        if args and k not in args:continue
        publish(k,seq)
