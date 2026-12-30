from pathlib import Path

books = [p for p in Path().iterdir() if any(p.glob("Q*.png")) or any(p.glob("Nội dung.txt"))]
books.sort(key=lambda p:p.name.lower())
def pages():
    for i, book in enumerate(books):
        for p in sorted(book.glob("Q*.png")) or book.glob("*.jpg"):
            yield f"{i:02}-{int(p.stem[-2:]) if p.suffix=='.png' else 1:02}",p

if __name__=='__main__':
    import numpy as np, cv2
    from collections import Counter
    for i,p in enumerate(books):
        print(i,p)
    ctr=Counter()
    for k,p in pages():
        img=cv2.imdecode(np.fromfile(p,np.uint8),0)
        xs=np.where((img[200:800,:]>50).mean(0)>.65)[0]
        if not len(xs): print(k);continue
        ctr[(xs.min().item(),xs.max().item())]+=1
    print(ctr.most_common(25))
