"""Extract document regions and locate text lines. Keep source files read-only."""
from sources import Path,pages
import sys, json,time
sys.path.insert(0,'.ocr/lib')
import cv2 as cv, numpy as np, onnxruntime as ort
cv.setNumThreads(2)

def session(path,n=3):
    opts=ort.SessionOptions()
    opts.intra_op_num_threads=n
    opts.add_session_config_entry("session.intra_op.allow_spinning","0")
    return ort.InferenceSession(str(path),opts,providers=['CPUExecutionProvider'])

def run(net,a):
    return net.run(None,{net.get_inputs()[0].name:np.ascontiguousarray(a.transpose(0,3,1,2))})[0]

def document(p):
    a=cv.imdecode(np.fromfile(p,np.uint8),1)
    if p.suffix==".jpg":return a
    assert a.shape[:2]==(1025,1777)
    xs=np.where((a[130:970,:,1]>10).mean(0)>.28)[0]
    l,r=int(xs[0]),int(xs[-1])+1
    if l<350 or l>560 or abs(l+r-1799)>4:print(p,l,r,flush=True)
    return a[28:,l:r]

def locate(a,net):
    h,w=a.shape[:2]
    H=1472
    W=round(w/h*H/32)*32
    data=cv.resize(a,(W,H),interpolation=cv.INTER_CUBIC)
    prob=run(net,data[None].astype('float32')/127.5-1)[0,0]
    ct,_=cv.findContours((prob>.28).astype('uint8'),cv.RETR_EXTERNAL,cv.CHAIN_APPROX_SIMPLE)
    boxes=[]
    for c in ct:
        x,y,b,d=cv.boundingRect(c)
        if d<4 or b<4 or prob[y:y+d,x:x+b].max()<.54:continue
        pad=b*d*.78/(b+d)
        x1=max(0,round((x-pad)*w/W))
        x2=min(w,round((x+b+pad)*w/W))
        y1=max(0,round((y-pad)*h/H))
        y2=min(h,round((y+d+pad)*h/H))
        if x2-x1>6 and y2-y1>5:boxes.append([x1,y1,x2,y2])
    return sorted(boxes,key=lambda v:v[1])
if __name__=="__main__":
    net=session('.ocr/lib/rapidocr/models/PP-OCRv6_det_small.onnx',4)
    Path('.ocr/boxes').mkdir(exist_ok=True)
    Path('public/pages').mkdir(exist_ok=True)
    start=time.time()
    for i,(k,p) in enumerate(pages()):
        f=Path(f'.ocr/boxes/{k}.json')
        if f.exists():continue
        doc=document(p)
        cv.imwrite(f'public/pages/{k}.png',doc,[cv.IMWRITE_PNG_COMPRESSION,2])
        boxes=locate(doc,net)
        f.write_text(json.dumps(boxes))
        if i%20==0 or i<4:print(k,len(boxes),round(time.time()-start,2),flush=True)
