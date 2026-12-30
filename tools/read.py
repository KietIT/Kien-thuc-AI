"""Recognize batches of similarly sized text lines. Cache coordinates for source comparison."""
from sources import Path,pages
import cv2 as cv, numpy as np,time,json,sys,unicodedata
cv.setNumThreads(1)

chars=['']+Path('.ocr/vi_latin_math_dict.txt').read_text(encoding='utf8').splitlines()+[' ']

def read(net,im,boxes):
    def width(b):
        x,y,r,d=b
        return min(2400,round((r-x)*48/(d-y)))
    boxes=sorted(boxes,key=width)
    output=[]
    for start in range(0,len(boxes),16):
        group=boxes[start:start+16]
        w=(width(group[-1])+319)//320*320
        inputs=np.zeros([16,48,w,3],np.float32)
        for j,b in enumerate(group):
            x,y,r,d=b
            crop=im[y:d,x:r]
            scaled=cv.resize(crop,(width(b),48),interpolation=cv.INTER_CUBIC)
            inputs[j,:,:width(b)]=scaled.astype('float32')/127.5-1
        pred=net(inputs)
        for b,seq,conf in zip(group,pred.argmax(2),pred.max(2)):
            keep=(seq!=0)&(seq!=np.roll(seq,1))
            keep[0]=seq[0]!=0
            if not keep.any():continue
            text=unicodedata.normalize('NFC',''.join(chars[i] for i in seq[keep]).strip())
            if text:output.append([*b,round(float(conf[keep].mean()),3),text])
    return sorted(output,key=lambda b:b[1]+b[3])

if __name__=='__main__':
    from recognizer import Recognizer
    net=Recognizer()
    Path('.ocr/text').mkdir(exist_ok=True)
    start=time.time()
    for n,(k,p) in enumerate(pages()):
        if len(sys.argv)>1 and k not in sys.argv: continue
        f=Path(f'.ocr/text/{k}.json')
        if f.exists() and len(sys.argv)==1:continue
        path=Path(f'.ocr/boxes/{k}.json')
        for _ in range(30):
            if path.exists() and path.stat().st_size:break
            time.sleep(1)
        lines=read(net,cv.imread(f'public/pages/{k}.png'),json.loads(path.read_text()))
        if len(sys.argv)>1:
            for row in lines[:40]:print(*row)
        f.write_text(json.dumps(lines,ensure_ascii=False),encoding='utf8')
        if n%15==0 or n<20:print(k,len(lines),round(time.time()-start,2),flush=True)




