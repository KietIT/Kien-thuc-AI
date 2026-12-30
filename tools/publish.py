"""Build the static search index and readable transcripts, without browser chrome."""
import re, json
from sources import Path, pages
from headings import headings
from PIL import Image
from regions import regions

fixes={
 'GenAl':'GenAI', 'OpenAl':'OpenAI','LlMs':'LLMs','RAg':'RAG','Rag ':'RAG ',
 'Llamalndex':'LlamaIndex','Llamaindex':'LlamaIndex','LLm':'LLM','LIm':'LLM',
 'Lượng text':'lượng text','khổng Lồ':'khổng lồ','dữ Liệu':'dữ liệu','ngữ cành':'ngữ cảnh','ngữ cánh':'ngữ cảnh','kiến thúc':'kiến thức',
 'phàn hổi':'phản hồi','phản hổi':'phản hồi','phàn hồi':'phản hồi','câu trà lời':'câu trả lời','vi dụ':'ví dụ','Vi dụ':'Ví dụ',
 'thông tin đề':'thông tin để','đề tạo':'để tạo','đề tìm':'để tìm','dùng đề':'dùng để','Môhình':'Mô hình','môhình':'mô hình',
 'DAlL-E':'DALL-E','DALL-E':'DALL·E','hỏiphỏng':'hỏi phỏng','khámphá':'khám phá','U1/Ux':'UI/UX','Tọo ':'Tạo ',
 'BH25':'BM25','(ành)':'(ảnh)','Ngôn ngũ':'Ngôn ngữ','Kiến thúc':'Kiến thức','Biểu diển':'Biểu diễn','tối ưu hớa':'tối ưu hóa',
 'cấutrúc':'cấu trúc','giài thuật':'giải thuật','Lập trinh':'Lập trình','APl':'API','APi':'API','Python3':'Python 3',
 'trí tuệ nhân tọo':'trí tuệ nhân tạo','lập trinh':'lập trình','Grenerative':'Generative','hỏitrí':'hỏi trí',
 'Naprow AI':'Narrow AI','chinh xác':'chính xác','cộp nhật':'cập nhật','dụm trên':'dựa trên','trà Lời':'trả lời','càu trà':'câu trả','Vi sao':'Vì sao','Ý tướng':'Ý tưởng','thểtạo':'thể tạo','mớinhư':'mới như','tài Liệu':'tài liệu','chi dựn':'chỉ dựa','tin Liên':'tin liên','đư ra':'đưa ra','thuờng':'thường','nguời':'người','evduation':'evaluation','hữu ich':'hữu ích','chúng khoán':'chứng khoán','gìi?':'gì?','truyvấn':'truy vấn','sế ':'sẽ ','tồng quan':'tổng quan',
 'CẩM NANG':'CẨM NANG','CẦM NANG':'CẨM NANG','CẤM NANG':'CẨM NANG','CẨN BIẾT':'CẦN BIẾT','VỂ GENAI':'VỀ GENAI',
 'OoP':'OOP','SOLiD':'SOLID','OOps':'OOP','Inteligencee':'Intelligence','guan trọng':'quan trọng',
}
def clean(s):
    s=re.sub(r'\bAl\b','AI',s)
    s=re.sub(r'\bgi\?', 'gì?',s)
    s=re.sub(r'^[sx]\s+(?=[A-ZĐ])','• ',s)
    for a,b in fixes.items():s=s.replace(a,b)
    s=re.sub(r'^\.\s+', '• ',s)
    s=re.sub(r'^([0-9]{1,3})(?=[A-ZĐ])',r'\1. ',s)
    return re.sub(r'^\[(\d+)\]\s*',r'\1. ',s)

def transcript(rows,w,b,rects):
    rows=[r for r in rows if r[4]>=.55]
    if not rows:return ''
    # Find a vertical gutter, allowing full-width headings and footers.
    def cost(split):
        return sum(x<split-4 and r>split+4 for x,y,r,d,c,t in rows if y>70)+.02*abs(split-w*.53)
    mid=min(range(int(w*.43),int(w*.63)),key=cost)
    cols=cost(mid)<len(rows)*.12 and len(rows)>20
    if b in [0,1,2,3] and len(rows)>40:
        mid=w*[.505,.536,.52,.525][b]
        cols=True
    def split(batch):
        return [[r for r in batch if r[0]+r[2]<2*mid],
                [r for r in batch if r[0]+r[2]>=2*mid]]
    blocks=[]
    if rects:
        blocks=[[r for r in rows if r[1]<min(box[1] for box in rects)]]
        for x,y,right,end in rects:
            blocks.append([r for r in rows if x<=(r[0]+r[2])/2<right and y<=r[1]<end])
    elif cols:
        full=[r for r in rows if r[0]<mid-8 and r[2]>mid+8 and r[2]-r[0]>w*.34]
        tail=rows
        for rule in full:
            y=(rule[1]+rule[3])/2
            batch=[r for r in tail if (r[1]+r[3])/2<y]
            tail=[r for r in tail if (r[1]+r[3])/2>=y and r!=rule]
            blocks.extend([*split(batch),[rule]])
        blocks.extend(split(tail))
    else:blocks=[rows]
    out=[]
    for block in blocks:
        lines=[]
        for row in block:
            x,y,r,d,c,t=row
            if lines and abs(y+d-lines[-1][0][1]-lines[-1][0][3])<.7*(d-y):
                lines[-1].append(row)
            else:lines.append([row])
        prev=None
        for line in lines:
            line.sort()
            left,top,right,end,c,t=line[0]
            if len(line)>1 and re.fullmatch(r'[\[(]?\d{1,3}[\])\.]?',t):
                s=clean(t.strip('[.()]'))+'. '+ '   '.join(clean(q[-1]) for q in line[1:])
            else:s='   ·   '.join(clean(q[-1]) for q in line)
            if (prev and len(line)==1 and prev[2]-prev[0]>w*.18 and abs(left-prev[0])<28
                and top-prev[3]<6 and re.match('[a-zà-ỹ]',s) and not out[-1].endswith(('.','?',':','!'))):
                out[-1]+=' '+s
            else:out.append(s)
            prev=line[0] if len(line)==1 else None
    return '\n'.join(out)

assert len(headings)==24
data=[]
for id,p in pages():
    b,n=map(int,id.split('-'))
    titles=headings[b].split('|') if b<len(headings) else []
    if len(titles)+1==len(list(p.parent.glob('Q*.png'))):titles.insert(0,'Trang bìa')
    assert len(titles)==len(list(p.parent.glob('Q*.png'))) or b==4,(id,titles)
    title=titles[n-1]
    page=Path(f'public/pages/{id}.png')
    f=Path(f'.ocr/text/{id}.json')
    raw=json.loads(f.read_text('utf8'))
    with Image.open(page) as img:
        rects=regions(b,n,img,raw)
        content=transcript(raw,img.width,b,rects)
    if b==4:content=(p.parent/'Nội dung.txt').read_text('utf-8-sig')
    edited=Path(f'tools/edited/{id}.txt')
    if edited.exists():content=edited.read_text('utf8').strip()
    assert page.exists() and f.exists() and content,id
    data.append(dict(id=id,book=b,number=n,title=title,text=content,regions=rects,edited=edited.exists()))
print(len(data),sum(bool(row['text']) for row in data),sum(len(row['text']) for row in data))
Path('public/library.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),'utf8')
