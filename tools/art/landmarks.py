"""Nắn thẳng mặt chính công trình biểu tượng Hà Nội từ ảnh giấy phép mở → public/tex/lm.webp + lm.json.  Chạy: python3 -I tools/art/landmarks.py <thư mục ảnh gốc>
q: 4 góc mặt phẳng tường (ảnh rộng W), m: kích thước thật (m), ext: nới trái/trên/phải/dưới (m), poly: đường viền giữ lại (ngoài ra trong suốt)"""
import sys,os,json,math,numpy as np
from PIL import Image,ImageDraw,ImageFilter
SRC=sys.argv[1]; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/tex/')
L={'church':dict(src='054.jpg',W=1100,ppm=58,q=[(157,232),(915,125),(965,1365),(68,1365)],m=(20.5,31.0),ext=(0,.2,0,0),gain=1.45,at=(0,1212),
 poly=[(68,1365),(68,1100),(105,690),(150,300),(155,232),(175,232),(178,245),(365,222),(366,200),(385,200),(387,592),(428,570),(428,520),(437,500),(447,520),(452,545),(520,497),(522,445),(487,440),(487,422),(522,418),(522,373),(542,373),(543,415),(580,415),(580,438),(543,443),(545,497),(612,540),(612,520),(625,478),(640,520),(640,560),(665,580),(665,235),(660,160),(678,155),(680,178),(895,150),(897,125),(915,125),(918,205),(965,1365)]),
 'rua':dict(src='108.jpg',W=1500,ppm=96,q=[(543,272),(905,272),(905,748),(543,748)],m=(6.3,8.3),ext=(0,0,0,0),gain=1.12,at=(1230,1212),
  poly=[(543,748),(545,612),(556,600),(556,455),(628,455),(628,395),(640,380),(655,340),(645,320),(632,295),(650,292),(665,302),(720,298),(725,275),(738,275),(742,298),(790,300),(810,292),(835,300),(815,335),(812,380),(828,395),(825,470),(898,470),(898,600),(905,615),(905,748)]),
 'opera':dict(src='122.jpg',W=1500,ppm=60,q=[(197,540),(1368,545),(1397,950),(176,950)],m=(30.5,10.6),ext=(1.3,9.0,1.3,0),gain=1.08,at=(0,0),
 poly=[(176,950),(180,850),(190,540),(200,490),(153,425),(200,418),(203,360),(225,355),(240,365),(238,330),(258,328),(300,285),(325,262),(333,212),(343,198),(353,212),(357,265),(385,285),(415,325),(440,332),(440,365),(455,355),(472,368),(475,400),(575,400),(578,355),(590,350),(600,360),(602,400),(705,400),(712,360),(735,362),(740,400),(840,400),(845,362),(867,362),(872,400),(972,400),(978,365),(997,367),(1002,400),(1103,402),(1105,372),(1130,365),(1142,375),(1142,340),(1165,338),(1200,290),(1195,285),(1200,240),(1210,228),(1222,240),(1228,285),(1262,300),(1310,350),(1335,345),(1335,375),(1352,385),(1360,428),(1410,437),(1365,492),(1372,545),(1397,950)])}
def rose(d,x,y,r): # cửa hoa hồng thay cho tấm logo treo tạm
    d.ellipse([x-r,y-r,x+r,y+r],fill=(70,68,64)); 
    for k in range(12):
        a=k*math.pi/6; c=[(58,34,44),(34,44,66),(66,52,30)][k%3]; px,py=x+math.cos(a)*r*.68,y+math.sin(a)*r*.68; q=r*.155; d.ellipse([px-q,py-q,px+q,py+q],fill=c)
        w=r*.06; d.line([(x+math.cos(a+.26)*r*.36,y+math.sin(a+.26)*r*.36),(x+math.cos(a+.26)*r*.95,y+math.sin(a+.26)*r*.95)],fill=(128,124,116),width=int(w))
    q=r*.32; d.ellipse([x-q,y-q,x+q,y+q],fill=(120,116,108)); q=r*.24; d.ellipse([x-q,y-q,x+q,y+q],fill=(44,38,58)); d.ellipse([x-r,y-r,x+r,y+r],outline=(120,116,108),width=int(r*.07))
at=Image.new('RGBA',(2048,3072),(120,116,108,0)); J={}
for n,f in L.items():
    im=Image.open(os.path.join(SRC,f['src'])).convert('RGB'); k=im.width/f['W']; al=Image.new('L',im.size,0); ImageDraw.Draw(al).polygon([(x*k,y*k) for x,y in f['poly']],fill=255)
    if n=='opera': # bỏ băng rôn quảng cáo che chân cột: chép nhịp cột bên cạnh
        for x0,x1,dx in((766,893,134),(1060,1092,34)): a=im.crop((int(x0*k),int(868*k),int(x1*k),int(956*k))); im.paste(a,(int((x0+dx)*k),int(868*k)))
    if n=='church': rose(ImageDraw.Draw(im),535*k,867*k,50*k)
    p=f['ppm']; l,t,r,b=f['ext']; w,h=f['m']; A=[];B=[]
    for (x,y),(u,v) in zip([(l,t),(l+w,t),(l+w,t+h),(l,t+h)],[(a*k,c*k) for a,c in f['q']]): x*=p*2;y*=p*2; A+=[[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]]; B+=[u,v]
    c=np.linalg.solve(np.array(A,float),np.array(B,float)); W,H=round((w+l+r)*p),round((h+t+b)*p); T=lambda i:i.transform((W*2,H*2),Image.PERSPECTIVE,list(c),Image.BICUBIC).resize((W,H),Image.LANCZOS)
    a=np.asarray(T(im)).astype(float)*f['gain']; o=Image.fromarray(np.clip(a,0,255).astype('uint8')).convert('RGBA'); m=T(al)
    # tràn màu ra ngoài viền để mép không bị quầng trời
    base=o.convert('RGB'); mm=m.filter(ImageFilter.MinFilter(5)); bl=np.asarray(Image.composite(base,Image.new('RGB',base.size),mm).filter(ImageFilter.GaussianBlur(9))).astype(float); wt=np.asarray(mm.filter(ImageFilter.GaussianBlur(9))).astype(float)[...,None]/255; fill=Image.fromarray(np.clip(bl/np.maximum(wt,.02),0,255).astype('uint8')); o=Image.composite(base,fill,mm).convert('RGBA'); o.putalpha(m); at.paste(o,f['at']); x,y=f['at']; J[n]=dict(uv=[x/2048,1-(y+H)/3072,(x+W)/2048,1-y/3072],m=[W/p,H/p]); print(n,W,H)
at.save(OUT+'lm.webp',quality=88,exact=True); json.dump(J,open(OUT+'lm.json','w'))
