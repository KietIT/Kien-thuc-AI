"""Inference adapter for the Vietnamese PP-OCRv5 export, on PyTorch CUDA.
Only implements the operations and inference options used by this checkpoint.
"""
import torch
from torch.nn import functional as F
import json, numpy as np
from pathlib import Path

def value(t):
    v=t.get("D")
    return [q['D'] for q in v] if isinstance(v,list) and v and isinstance(v[0],dict) else v

class Recognizer:
    def __init__(self):
        ops=json.loads(Path('.ocr/inference.json').read_text('utf8'))['program']['regions'][0]['blocks'][0]['ops']
        self.params={0:None}
        self.graph=[]
        torch.set_num_threads(1)
        with open('.ocr/inference.pdiparams','rb') as f:
            for o in sorted((o for o in ops if o['#']=='p'),key=lambda o:o['A'][3]):
                out=o['O']
                shape=out['TT']['D'][1]
                assert f.read(16)==bytes(16)
                f.read(int.from_bytes(f.read(4),'little'))
                a=np.fromfile(f,dtype='<f4',count=np.prod(shape)).reshape(shape)
                self.params[out['%']]=torch.from_numpy(a).cuda()
            assert not f.read(1)
        for o in ops:
            if o['#']=='p':continue
            attrs={t['N']:value(t['AT']) for t in o['A']}
            self.graph.append((o['#'][2:],attrs,[i['%'] for i in o['I']],o['O'][0]['%']))

        self.last={idx:i for i,(_,_,ids,_) in enumerate(self.graph) for idx in ids}

    @torch.inference_mode()
    def __call__(self,inputs):
        mem=self.params.copy()
        for i,(op,a,ids,out) in enumerate(self.graph):
            args=[mem[i] for i in ids]
            x,y,*_=args+[None,None]
            if op=='data':z=torch.from_numpy(inputs).permute(0,3,1,2).cuda()
            elif op in ('conv2d','depthwise_conv2d'):z=F.conv2d(x,y,None,a['strides'],a['paddings'],a['dilations'],a['groups'])
            elif op=='batch_norm_':z=F.batch_norm(*args,eps=a['epsilon'])
            elif op=='pool2d':z=F.adaptive_avg_pool2d(x,y) if a['adaptive'] else F.avg_pool2d(x,y,a['strides'])
            elif op=='layer_norm':z=F.layer_norm(x,y.shape,y,args[2],a['epsilon'])
            elif op=='add':z=x+y
            elif op in ('scale','multiply'):z=x*y
            elif op=='matmul':z=x@y
            elif op in ('assign','dropout','stack'):z=x
            elif op in ('hardsigmoid','hardswish','relu'):z=getattr(F,op)(x)
            elif op=='swish':z=F.silu(x)
            elif op=='softmax':z=F.softmax(x,dim=a['axis'])
            elif op in ('full','full_int_array'):z=a['value']
            elif op=='transpose':z=x.permute(a['perm'])
            elif op=='reshape':z=x.reshape([x.size(i) if j==0 else int(j) for i,j in enumerate(y)])
            elif op=='shape64':z=x.shape
            elif op=='slice':z=x[y[0]]
            elif op=='flatten':z=x.flatten(a['start_axis'],a['stop_axis'])
            elif op=='combine':z=args
            elif op=='concat':z=torch.cat(x,dim=int(y))
            elif op=='squeeze':z=x.squeeze(y[0])
            elif op=='fetch':return x.cpu().numpy()
            else:raise ValueError(op)
            mem[out]=z
            for idx in ids:
                if self.last[idx]==i:mem.pop(idx,None)

