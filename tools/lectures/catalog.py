from studio import read,pages
from pathlib import Path
import json
items={}
for key in pages:
    path=Path('public/pilot')/(key+'.json')
    if not path.is_file():continue
    a=read(path)
    b=read(Path('public/lessons')/(key+'.json'))
    assert a['id']==key==b['id'] and a['duration']>b['duration']
    items[key]=[round(a['duration']),round(b['duration'])]
Path('src/lessonTimes.json').write_text(json.dumps(items,indent=2)+'\n','utf8')
print(len(items),'detailed videos,',round(sum(a for a,b in items.values())/3600,2),'hours')
