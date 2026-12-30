"""Source coordinates (pixels) for reviewing a question with its original diagrams."""
import re
import numpy as np

# RAG layouts vary between two columns, independent columns and a grid.
rag_grid = {
 8: [59,285,458,582,776],9:[60,283,491,672,838],10:[59,270,464,630,826],
 11:[59,341,566,792],12:[58,239,441,648,847],13:[60,321,534,786],
 14:[59,274,522,716,861],15:[58,284,459,661,845],16:[60,246,425,618,789],
 17:[58,259,442,606,806],18:[59,274,448,622,787]
}

def rag(n):
    def column(x,r,*ys):
        return [[x,y,r,end] for y,end in zip(ys,ys[1:])]
    if n==2:
        return (column(40,417,56,227,415,587,870)+column(417,766,56,184,281,365,467)
                +[[417,467,590,637],[590,467,766,637]]+column(417,766,637,749,870)
                +[[40,870,249,997],[249,870,465,997],[465,870,766,997]])
    if n==3:
        return (column(40,402,56,248,316,456,537,725,887)+column(402,766,56,227,412,495,608,693)
                +[[402,693,583,928],[583,693,766,928],[40,887,402,997],[402,928,766,997]])
    if n==4:
        return (column(40,402,56,209,363,537,723,857)+[[40,857,317,997]]
                +column(402,766,56,206,300,408,585,695,775,857)+[[317,857,542,997],[542,857,766,997]])
    if n==5:
        return (column(40,279,56,312,484,677,878,997)+column(279,526,56,221,435,545,668,997)
                +column(526,766,56,259,454,652,816,997))
    if n==6:
        return (column(40,402,56,244,430,579,730,899,997)
                +column(402,766,56,216,323,400,480,617,709,801,894,997))
    if n==7:
        return (column(40,294,56,325,555,733,839,997)+column(294,547,56,280,508,744,929,997)
                +column(547,766,56,218,356,532,818,997))
    bands=rag_grid[n]+[1001]
    regions=[]
    for i,(y,end) in enumerate(zip(bands,bands[1:])):
        splits=[280,522]
        if n in [11,13] and i<3:splits=[221,402,583]
        elif n==11:splits=[244,447]
        elif n==13:splits=[229,418]
        elif n==8 and i in [0,4]:splits=[272,503]
        elif n==14 and i==0:splits=[300,525]
        elif n==15 and i==3:splits=[243,561]
        elif n==15 and i==4:splits=[253,470]
        edges=[40]+splits+[768]
        for x,r in zip(edges,edges[1:]):
            regions.append([x,y-4,r,end-4])
    return regions

def regions(b,n,img,rows):
    if n==1:return []
    if b==1:return rag(n)
    if b not in (0,2,3):return []
    pixels=np.asarray(img,dtype='int16')
    blue=pixels[:,:,2]-pixels[:,:,0]
    boxes=[]
    edges={0:[38,391,769],2:[43,402,765],3:[60,406,765]}[b]
    for l,r in zip(edges,edges[1:]):
        heads=[]
        for x,y,right,d,c,t in rows:
            if not l-4<=x<l+60:continue
            if b==3:
                if y>115 and re.match(r'^[QO0]\s*\d+',t):heads.append(y)
                continue
            if y<65:continue
            if b==0 and (n,y) in [(5,302),(8,920),(8,965),(12,557),(15,331)]:continue
            if b==2 and (n,y) in [(22,427),(35,711)]:continue
            if not t.endswith('?') and not (b==0 and n==15 and y==786):continue
            # The second line may carry the question mark.
            prev=[row for row in rows if l-4<=row[0]<l+60 and 1<=y-row[1]<30 and row[1]>=65 and len(row[-1])>=6]
            if prev and (b==2 or (n,y) in [(6,696),(7,223),(8,884)]):
                a,u,v,m,*_=prev[-1]
                if (blue[u:m,a:v]>80).mean()>.045 and x<l+43:y=u
            heads.append(y)
        starts=sorted(set(max(65,y-4) for y in heads))
        for y,end in zip(starts,starts[1:]+[img.height]):
            if end-y>=35:boxes.append([l,y,r,end])
    return boxes

if __name__=='__main__':
    import json,glob
    from PIL import Image
    for b in [0,1,2,3]:
        counts=[]
        for file in sorted(glob.glob(f'.ocr/text/{b:02}-*.json'))[1:]:
            k=file[-10:-5]
            boxes=regions(b,int(k[-2:]),Image.open(f'public/pages/{k}.png'),json.load(open(file,encoding='utf8')))
            counts.append(len(boxes))
            if b==2 and len(counts)%2==0 and sum(counts[-2:])!=15:print(k,counts[-2:])
        print(b,sum(counts),counts)
