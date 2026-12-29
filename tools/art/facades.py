"""Nắn thẳng mặt tiền từ ảnh chụp Hà Nội giấy phép mở → public/tex/hn_*.  Chạy: python3 -I tools/art/facades.py <thư mục ảnh gốc>
Toạ độ 4 góc (trên-trái, trên-phải, dưới-phải, dưới-trái) tính theo ảnh có bề rộng W ghi kèm. Nguồn từng ảnh: xem CREDITS trong src/ui/credits.js"""
import sys,os,json,numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
SRC=sys.argv[1]; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/tex/'); PPM=112
# tên: (ảnh, W, 4 góc, rộng m, cao m, số tầng trên, sáng)
F=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'facades.json')))
def rect(im,k,q,w,h):
    d=[(0,0),(w,0),(w,h),(0,h)]; A=[];b=[]
    for (x,y),(u,v) in zip(d,[(p[0]*k,p[1]*k) for p in q]): A+=[[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]]; b+=[u,v]
    c=np.linalg.solve(np.array(A,float),np.array(b,float)); 
    # lấy mẫu gấp đôi rồi thu nhỏ để không răng cưa
    C=[c[0]/2,c[1]/2,c[2],c[3]/2,c[4]/2,c[5],c[6]/2,c[7]/2]; return im.transform((w*2,h*2),Image.PERSPECTIVE,C,Image.BICUBIC).resize((w,h),Image.LANCZOS)
def tone(a,to=132):
    x=np.asarray(a).astype(np.float32); m=np.median(x.mean(-1)); g=min(1.5,max(.75,(to/max(m,30))**.6)); y=np.clip(x*g,0,255); return Image.fromarray(y.astype(np.uint8))
if __name__=='__main__':
    cache={}; meta=[]; cells=[]
    for n,f in F.items():
        if n.startswith('_'): continue
        im=cache.get(f['src']) or cache.setdefault(f['src'],Image.open(os.path.join(SRC,f['src'])).convert('RGB')); w,h=round(f['m'][0]*PPM),round(f['m'][1]*PPM); a=tone(rect(im,im.width/f['W'],f['q'],w,h),f.get('to',132))
        if 'wb' in f: a=Image.fromarray(np.clip(np.asarray(a)*np.array(f['wb']),0,255).astype(np.uint8))
        for r in f.get('fill',[]): # vá chỗ có biển hiệu/vật cản bằng mảng bên cạnh: [x0,y0,x1,y1, dx,dy] theo tỉ lệ
            x0,y0,x1,y1,dx,dy=[int(v*(w if i%2==0 else h)) for i,v in enumerate(r)]; p=a.crop((x0+dx,y0+dy,x1+dx,y1+dy)); k=Image.new('L',p.size,0); e=max(2,min(p.size)//12); ImageDraw.Draw(k).rectangle([e,e,p.width-e,p.height-e],fill=255); a.paste(p,(x0,y0),k.filter(ImageFilter.GaussianBlur(e/2)))
        cells.append((n,a)); 
    # xếp vào tờ 4096 rộng
    cells.sort(key=lambda c:-c[1].height); X=Y=R=0; pos={}
    for n,a in cells:
        if X+a.width+8>4096: X=0; Y+=R+8; R=0
        pos[n]=(X,Y); X+=a.width+8; R=max(R,a.height)
    H=Y+R; H=2**int(np.ceil(np.log2(H))); at=Image.new('RGB',(4096,H),(128,124,116)); J={}
    for n,a in cells:
        x,y=pos[n]; b=Image.new('RGB',(a.width+8,a.height+8)); b.paste(a.resize((a.width+8,a.height+8)),(0,0)); at.paste(b,(max(0,x-4),max(0,y-4))); at.paste(a,(x,y)); c=np.asarray(a.crop((0,0,a.width,a.height))).reshape(-1,3); c=c[np.abs(c.mean(-1)-np.percentile(c.mean(-1),70))<18].mean(0)
        J[n]=dict(uv=[x/4096,1-(y+a.height)/H,(x+a.width)/4096,1-y/H],m=F[n]['m'],c='#%02x%02x%02x'%tuple(int(v) for v in c),k=F[n].get('k','tube'),n=F[n].get('n',2),nf=F[n].get('nf',0))
    at.save(OUT+'hn_up.jpg',quality=88); json.dump(J,open(OUT+'hn.json','w')); print(len(J),'mặt tiền, tờ 4096x%d'%H)
