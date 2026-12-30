"""Compile a page lesson from its annotated source and the worked examples in course/."""
import os,sys,re,json,hashlib,wave,time,subprocess
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from voice import scripts, pages, output, make_voice, narrate

root=Path('.ocr/seminar')
root.mkdir(exist_ok=True)
raw=Path('.ocr/lectures')
units=root/'units'
units.mkdir(exist_ok=True)
core=dict(scripts())
def key(s):
    return s[:2]+'-'+s[2:4]
def curriculum():
    blocks={}
    lessons={}
    for path in sorted(Path('tools/lectures/course').glob('*.txt')):
        for line in path.read_text('utf-8-sig').splitlines():
            if not line or line.startswith('#'):continue
            if '|' in line:
                code,title,*steps=line.split('|')
                assert code not in blocks and 2<=len(steps)<=6,(code,len(steps))
                board=[s.split('~')[0] for s in steps]
                block=[]
                for j,s in enumerate(steps):
                    label,text=s.split('~')
                    assert text and label,(code,j)
                    for t in re.split(r'(?<=[.?!])\s+',text):
                        block.append(dict(text=t,chapter=title,board=board,step=j,region=None))
                diagrams={'tree':[10,397,309,574], 'depth':[18,741,301,882], 'cost':[565,772,805,887]}
                if code in diagrams:
                    for cue in block:
                        cue.update(illustration='16-03',diagram=diagrams[code])
                blocks[code]=block
            else:
                page,*refs=line.split()
                k=key(page)
                assert k in pages and k not in lessons and refs,(path,k)
                lessons[k]=refs
    result={}
    for k,refs in lessons.items():
        base=core[k]
        inserts={}
        for ref in refs:
            code,_,at=ref.partition(':')
            idx=min(int(at) if at else len(base)-1,len(base)-1)
            if code.startswith('@'):
                other=key(code[1:])
                title=pages[other]['title']
                lines=[t for t,r in core[other][:-1]]
                assert len(lines)<=12,other
                block=[dict(text=t,chapter=title,region=None,illustration=other) for t in lines]
            else:
                block=blocks[code]
            inserts.setdefault(idx,[]).extend(block)
        cues=[]
        for i,(txt,r) in enumerate(base):
            cues.extend(inserts.get(i,[]))
            cues.append(dict(original=i,region=r,text=txt,chapter='Mẹo nhớ' if r==-1 else ('Đọc tài liệu' if not pages[k]['regions'] else 'Câu hỏi trên trang')))
        result[k]=cues
    return result

def signature(obj):
    return hashlib.sha256(json.dumps(obj,ensure_ascii=False).encode()).hexdigest()[:24]

def speak(ids):
    plans=curriculum()
    cache={}
    for k in core:
        meta=raw/(k+'.json')
        if not meta.exists() or not (raw/(k+'.wav')).exists(): continue
        for cue in json.loads(meta.read_text('utf8'))['cues']:
            cache[(cue['text'],cue['region']==-1)]=(raw/(k+'.wav'),cue['start'],cue['end'])
    say=None
    for k in ids:
        start=time.time()
        cues=[dict(c) for c in plans[k]]
        stamp=signature(cues)
        sr=22050
        with wave.open(str(root/(k+'.wav')),'wb') as dest:
            dest.setparams((1,2,sr,0,'NONE','NONE'))
            for i,c in enumerate(cues):
                text=c['text']
                is_tip=c['region']==-1
                ck=(text,is_tip)
                if ck not in cache:
                    name=signature(ck)
                    path=units/(name+'.wav')
                    if not path.exists():
                        if say is None:say=make_voice()
                        import numpy as np
                        if is_tip:text='Mẹo nhớ. '+text
                        if text[-1] not in '.?!':text+='.'
                        with wave.open(str(path.with_suffix('.partial')),'wb') as f:
                            f.setparams((1,2,sr,0,'NONE','NONE'))
                            for chunk in say(text):
                                peak=np.max(abs(chunk))
                                assert peak>.01,k
                                gain=min(.91/peak,.14/max(.01,np.sqrt(np.mean(chunk**2))))
                                f.writeframes(np.asarray(chunk*gain*32767,dtype='<i2').tobytes())
                                f.writeframes(bytes(2*int(sr*.24)))
                            f.writeframes(bytes(2*int(sr*.33)))
                        path.with_suffix('.partial').replace(path)
                    cache[ck]=(path,0,None)
                path,a,b=cache[ck]
                c['start']=round(dest.tell()/sr,3)
                with wave.open(str(path),'rb') as src:
                    src.setpos(round(a*sr))
                    dest.writeframes(src.readframes(round((b-a)*sr) if b else src.getnframes()))
                if i+1<len(cues) and cues[i+1]['chapter']!=c['chapter']:
                    dest.writeframes(bytes(2*int(sr*.40)))
                c['end']=round(dest.tell()/sr,3)
        obj=dict(id=k,title=pages[k]['title'],version=stamp,baseCount=len(core[k]),cues=cues,duration=cues[-1]['end'])
        target=root/(k+'.json')
        target.with_suffix('.tmp').write_text(json.dumps(obj,ensure_ascii=False),'utf8')
        target.with_suffix('.tmp').replace(target)
        print(k,len(cues),obj['duration'],round(time.time()-start,1),flush=True)

def worker(stage):
    env={**os.environ,'LECTURE_CACHE':str(root)}
    python=os.environ.get('PIPER_PYTHON','D:/Anaconda/envs/torch.cuda.12.6/python')
    cmds=[[python,'-X','utf8',__file__,'speak'],['node','tools/lectures/render.mjs'],[sys.executable,'-X','utf8','tools/lectures/encode.py']]
    n=0
    while n<120:
        plans=curriculum()
        ready=[]
        pending=0
        for k,cues in plans.items():
            target=output/(k+'.json')
            stamp=signature(cues)
            if target.exists() and (output/(k+'.mp4')).exists() and json.loads(target.read_text('utf8')).get('version')==stamp:continue
            pending+=1
            meta=root/(k+'.json')
            shots=root/k/'shots.json'
            current=0 if not meta.exists() or json.loads(meta.read_text('utf8')).get('version')!=stamp else 1 if not shots.exists() or shots.stat().st_mtime<meta.stat().st_mtime else 2
            if stage==current or (stage==3 and current==2):
                if stage>=2 and int(k.replace('-',''))%2!=stage-2:continue
                ready.append(k)
        if not ready:
            if not pending and len(plans)==sum(p['title']!='Trang bìa' for p in pages.values()):break
            time.sleep(3)
            n+=1
            continue
        n=0
        with (root/f'run{stage}.log').open('a',encoding='utf8') as log:
            subprocess.run(cmds[min(stage,2)]+ready[:12],env=env,stdout=log,stderr=subprocess.STDOUT,check=True,timeout=300)
if __name__=='__main__':
    if sys.argv[1:2]==['speak']:speak(sys.argv[2:])
    elif sys.argv[1:2]==['run']:
        with ThreadPoolExecutor(4) as pool:list(pool.map(worker,range(4)))
    else:
        plan=curriculum()
        print(len(plan),'pages',sum(len(v) for v in plan.values()),'cues')
        print('Shortest:',sorted((sum(len(c['text'].split()) for c in v),k) for k,v in plan.items())[:10])
        print('Left:',[k for k,p in pages.items() if p['title']!='Trang bìa' and k not in plan][:16])
