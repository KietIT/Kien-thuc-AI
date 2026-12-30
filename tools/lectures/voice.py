"""Vietnamese narration and sentence-level timings. Run from the project root."""
from pathlib import Path
import sys, json, re, time, wave, logging, os
import numpy as np

cache=Path(os.environ.get('LECTURE_CACHE','.ocr/lectures'))
cache.mkdir(exist_ok=True)
output=Path('public/lessons')
output.mkdir(exist_ok=True)
pages={p['id']:p for p in json.loads(Path('public/library.json').read_text('utf8'))}
pronounce={
 'AI':'ây ai','GenAI':'gen ây ai','RAG':'rác','LLM':'eo eo em','LLMs':'eo eo em','API':'ây pi ai','ML':'em eo','DL':'đi eo',
 'NLP':'en eo pi','GPU':'gi pi diu','CPU':'xi pi diu','RAM':'ram','SQL':'ét kiu eo','NoSQL':'nâu ét kiu eo','UI':'diu ai',
 'OOP':'âu âu pi','K-Means':'cây min','PCA':'pi xi ây','KNN':'cây en en','SVM':'ét vi em','CNN':'xi en en',
 'RNN':'a en en','GAN':'gan','GPT':'gi pi ti','BERT':'bớt','MCP':'em xi pi','MLOps':'em eo óp','LLMOps':'eo eo em óp',
 'ReAct':'ri áct','React':'ri áct','LangChain':'leng chên','LangGraph':'leng gráp','LlamaIndex':'la ma in đếch',
 'embedding':'em bé đinh','embeddings':'em bé đinh','token':'tâu cần','tokenizer':'tâu cần nai dơ','tokens':'tâu cần',
 'prompt':'prôm','chatbot':'chát bót','gradient':'grây đi ần','transformer':'trăn pho mơ','attention':'a ten sần',
 'precision':'pri xi giần','recall':'ri con','epoch':'ê póc','Euclid':'ơ clít','Bayes':'bây','Python':'pai thon','GitHub':'ghít hắp',
 'Git':'ghít','Docker':'đóc cơ','Dockerfile':'đóc cơ phai','commit':'cờ mít','push':'pút','pull':'pun','merge':'mớt','branch':'bờ ranh',
 'cache':'két','metadata':'mê ta đây ta','server':'sơ vơ','client':'clai ần','HTTP':'hát tê tê pê','HTTPS':'hát tê tê pê ét',
 'BM25':'bi em hai mươi lăm','JSON':'giây sần','PDF':'pê đê ép','OCR':'âu xi a','vector':'véc tơ','agent':'ây giần','agentic':'ây gen tích',
 'class':'clát','object':'óp giếch','stack':'sờ téc','queue':'kiu','hash':'hát','JOIN':'gioin','SELECT':'si léct','WHERE':'que',
 'GROUP BY':'grúp bai','ORDER BY':'o đờ bai','HAVING':'he ving','NULL':'năn','FROM':'phờ rom','COUNT':'cao un','DISTINCT':'đít tinh',
 'LoRA':'lô ra','DevOps':'đép óp','softmax':'sóp mác','sigmoid':'xích môi','ReLU':'rê lu','zero shot':'di rô sót','few shot':'phiu sót',
 'fine-tuning':'phai tiu ninh','top k':'tóp ca','top-k':'tóp ca','TP':'tê pê','TCP':'tê xê pê','UDP':'u đê pê','DNS':'đê en ét',
 'CI':'xi ai','CD':'xi đi','REST':'rét','CAP':'cáp','ACID':'a xít','ID':'ai đi','Redis':'rê đít','CDN':'xi đi en','HTML':'hát tê em eo',
 'URL':'u a eo','CSS':'xi ét ét','CRUD':'cờ rát','HNSW':'hát en ét vê kép','MRR':'em a a','nDCG':'en đi xi gi',
}
pronounce.update({'RAG':'rắc','@K':' ở tốp ca','Plan and Execute':'plen en éc xê kiu','Reflection':'ri phléch sần','cross-encoder':'crót en câu đơ','reranker':'ri ren cơ','reranking':'ri ren kinh','retriever':'ri tri vơ','dense':'đen sờ','search':'sớt','workflow':'quớc phlâu','planner':'plen nơ','router':'rao tơ','supervisor':'su pơ vai dơ','planner-executor':'plen nơ éc xê kiu tơ','peer-to-peer':'pia tu pia','checkpoint':'chéc poi','routing':'rao tinh','chunking':'chăng kinh','code':'cốt','test':'tét','iterative retrieval':'i tơ rê típ ri tri vồ','shared state':'se sờ tết','Reciprocal Rank Fusion':'ri xi prô cồ ren phiu giần','container':'côn tây nơ','image':'i mịt','volume':'vo lùm','Compose':'côm pâu','build':'biu','tag':'tác','stash':'sờ tát','fetch':'phét','rebase':'ri bây','main':'mên','reset':'ri sét','revert':'ri vớt','status':'sờ tây tớt','add':'ét','log':'lóc','diff':'đíp','remote':'ri mốt','interface':'in tơ phây','static':'sờ ta tích','list':'lít','tuple':'tắp pồ','lambda':'lam đa','set':'sét','dict':'đích','self':'seo','heap':'híp','pop':'póp','peek':'píc','BFS':'bê ép ét','DFS':'đê ép ét','SOLID':'so lít','UML':'diu em eo','GIL':'ghiu'})
pattern=re.compile(r'\b(?:'+'|'.join(map(re.escape,sorted(pronounce,key=len,reverse=True)))+r')\b',re.I)
pronounce={k.lower():v for k,v in pronounce.items()}
def speech(s):
    return pattern.sub(lambda m:pronounce[m[0].lower()] if m[0]!='ai' else m[0],s.replace('@K',' ở tốp ca')).replace('–',', ').replace('→',', rồi ').replace('…','.')
def scripts():
    for path in sorted(Path('tools/lectures/scripts').glob('*.txt')):
        for num,row in enumerate(path.read_text('utf-8-sig').splitlines(),1):
            if not row.strip() or row.startswith('#'):continue
            assert row.count('|')==2,(path,num,row)
            ids,main,tip=row.strip().split('|')
            for key in ids.split(','):
                page=pages[key]
                if ';' in main:
                    parts=main.split(';')
                    assert len(parts)==len(page['regions']),(key,len(parts),len(page['regions']))
                    scenes=[(t.strip(),i) for i,t in enumerate(parts)]
                else:
                    scenes=[(t,None) for t in re.split(r'(?<=[.?!])\s+',main)]
                yield key,scenes+[(tip.strip(),-1)]

def make_voice():
    sys.path.insert(0,'.ocr/voice-gpu')
    import onnxruntime as ort
    ort.set_default_logger_severity(3)
    ort.preload_dlls()
    from piper_tts import PiperVoice,SynthesisConfig
    logging.disable(logging.WARNING)
    v=PiperVoice.load('.ocr/vi_VN-vais1000-medium.onnx',use_cuda=True)
    cfg=SynthesisConfig(length_scale=1.19,noise_scale=.4,noise_w_scale=.23)
    return lambda t: [c.audio_float_array for c in v.synthesize(speech(t),cfg)]

def narrate(key,scenes,say):
    start=time.monotonic()
    lines=[]
    sr=22050
    tmp=cache/(key+'.wav')
    with wave.open(str(tmp),'wb') as f:
        f.setparams((1,2,sr,0,'NONE','NONE'))
        for i,(text,reg) in enumerate(scenes):
            lines.append(dict(start=round(f.tell()/sr,3),text=text,region=reg))
            if reg==-1:text='Mẹo nhớ. '+text
            if text[-1] not in '.?!':text+='.'
            for chunk in say(text):
                peak=np.max(abs(chunk))
                assert peak>.01,key
                gain=min(.91/peak,.14/max(.01,np.sqrt(np.mean(chunk**2))))
                f.writeframes(np.asarray(chunk*gain*32767,dtype='<i2').tobytes())
                f.writeframes(bytes(2*int(sr*.16)))
            f.writeframes(bytes(2*int(sr*(.32 if reg!=-1 else .85))))
            lines[-1]['end']=round(f.tell()/sr,3)
    obj=dict(id=key,title=pages[key]['title'],cues=lines,duration=lines[-1]['end'])
    file=cache/(key+'.json')
    file.with_suffix('.tmp').write_text(json.dumps(obj,ensure_ascii=False),'utf8')
    file.with_suffix('.tmp').replace(file)
    print(key,len(lines),obj['duration'],round(time.monotonic()-start,2),flush=True)

if __name__=='__main__':
    items=list(scripts())
    assert len(set(k for k,_ in items))==len(items)
    print(len(items),'scripts',flush=True)
    if '--check' not in sys.argv:
        say=make_voice()
        for k,sc in items:
            if len(sys.argv)>1 and k not in sys.argv:continue
            if len(sys.argv)==1 and (cache/(k+'.json')).exists():continue
            narrate(k,sc,say)
