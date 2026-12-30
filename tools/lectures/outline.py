from pathlib import Path
import sys,json
for p in json.loads(Path('public/library.json').read_text('utf8')):
    k=p['id']
    if k[:2]!=sys.argv[1] or not p['regions']:continue
    rows=json.loads(Path(f'.ocr/text/{k}.json').read_text('utf8'))
    qs=[]
    for x,y,r,b in p['regions']:
        lines=[s for l,t,u,v,_,s in rows if x<=(l+u)/2<r and y<=(t+v)/2<b and len(s)>3]
        qs.append((' '.join(lines).split('?')[0])[:int(sys.argv[2])])
    print(k,len(qs),'|'.join(qs))
