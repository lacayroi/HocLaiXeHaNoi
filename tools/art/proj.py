# python3 -I proj.py car altima file.png | people man f1.png f2.png ... -> public/models/p_*.webp
import sys,numpy as np
from PIL import Image,ImageFilter
S=__import__('os').environ.get('ART_TMP','./art_tmp')+'/'; OUT='public/models/'
def mask(a): return (a.min(-1)<238)
def fill(m):  # lấp lỗ trắng nằm trong hình (đèn, biển số)
    from collections import deque
    h,w=m.shape; o=np.zeros_like(m); I=Image.fromarray((m*255).astype(np.uint8)); 
    from PIL import ImageDraw
    J=Image.new('L',(w+2,h+2),0); J.paste(I,(1,1)); ImageDraw.floodfill(J,(0,0),128); return np.asarray(J)[1:-1,1:-1]!=128
def iou(a,b): return (a&b).sum()/max(1,(a|b).sum())
def align(img,g):
    """dịch/co giãn nhẹ từng khung cho khớp bóng của tờ mẫu"""
    gm=fill(mask(np.asarray(g))); a=np.asarray(img); m=fill(mask(a)); 
    bb=lambda m:(lambda y,x:(np.percentile(x,.3),np.percentile(x,99.7),np.percentile(y,.3),np.percentile(y,99.7)))(*np.nonzero(m)); A=bb(m);B=bb(gm)
    best=(iou(m,gm),None); W,H=img.size
    kx=(A[1]-A[0])/(B[1]-B[0]); ky=(A[3]-A[2])/(B[3]-B[2]); base=(kx,A[0]-B[0]*kx,ky,A[2]-B[2]*ky)
    M=Image.fromarray((m*255).astype(np.uint8)).resize((W//2,H//2),Image.BOX); g2=np.asarray(Image.fromarray((gm*255).astype(np.uint8)).resize((W//2,H//2),Image.BOX))>127
    def t(p): return iou(np.asarray(M.transform((W//2,H//2),Image.AFFINE,(p[0],0,p[1]/2,0,p[2],p[3]/2)))>127,g2)
    p=(1,0,1,0) if best[0]>=t(base) else base; cur=t(p); st=[.01,4,.01,4]
    for _ in range(5):
        imp=True
        while imp:
            imp=False
            for i in range(4):
                for sg in(-1,1):
                    q=list(p); q[i]+=sg*st[i]
                    if i in(0,2): c=(B[0]+B[1])/2 if i==0 else (B[2]+B[3])/2; q[i+1]-=sg*st[i]*c
                    v=t(q)
                    if v>cur+1e-5: p,cur,imp=tuple(q),v,True
        st=[x/2 for x in st]
    r=img.transform((W,H),Image.AFFINE,(p[0],0,p[1],0,p[2],p[3]),Image.BICUBIC,fillcolor='white'); return r,best[0],cur,gm
def dilate(img,gm,er=2):
    """kéo màu trong hình ra ngoài mép để không lem nền trắng"""
    a=np.asarray(img).astype(np.float32); m=fill(mask(np.asarray(img))); m=np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MinFilter(er*2+1)))>0
    lv=[]; c=a*m[...,None]; w=m.astype(np.float32)
    while min(w.shape)>1:
        lv.append((c,w)); h2,w2=(w.shape[0]+1)//2,(w.shape[1]+1)//2; C=np.zeros((h2*2,w2*2,3),np.float32); Wt=np.zeros((h2*2,w2*2),np.float32); C[:c.shape[0],:c.shape[1]]=c; Wt[:w.shape[0],:w.shape[1]]=w
        s=C.reshape(h2,2,w2,2,3).sum((1,3)); q=Wt.reshape(h2,2,w2,2).sum((1,3)); k=np.minimum(q,1)/np.maximum(q,1e-6); c=s*k[...,None]; w=np.minimum(q,1)
    f=c/np.maximum(w,1e-6)[...,None]
    for c,w in reversed(lv): u=f.repeat(2,0).repeat(2,1)[:c.shape[0],:c.shape[1]]; f=c+u*(1-w)[...,None]
    return Image.fromarray(np.clip(f,0,255).astype(np.uint8))
def views(kind,im,g,name):
    W,H=1536,1024; im=im.convert('RGB'); im=im.resize((W,H),Image.LANCZOS) if im.size!=(W,H) else im; bx=[(0,0,W,512),(0,512,768,H),(768,512,W,H)] if kind=='car' else [(0,0,768,H),(768,0,W,H)]; o=Image.new('RGB',(W,H),'white')
    for b in bx: r,a,c,gm=align(im.crop(b),g.crop(b)); print(name,b[:2],'IoU %.3f -> %.3f'%(a,c)); o.paste(dilate(r,gm),b[:2])
    return o
def tintmask(o,k,long):
    """vùng áo được nhuộm màu: gần đúng theo lưới, chốt theo màu xám trung tính"""
    import importlib.util; sp=importlib.util.spec_from_file_location('g',S+'guide.py'); G=importlib.util.module_from_spec(sp); sp.loader.exec_module(G)
    v,n,c,tri,H=G.people(k,long); b=c[:,2]; sh=(c==np.array([176,196,214.])).all(1); q=np.where(sh[:,None],[255.,255,255],[0.,0,0]); sc=940/H; r=np.zeros((1024,1536),np.uint8); up=np.zeros_like(n); up[:,1]=1
    for i,(sg,mir) in enumerate([(-1,-1),(1,1)]): a,d=G.raster(v,n,q,tri,768,1024,sc,-384/sc,-42/sc,(0,mir),1,2,sg); r[:,i*768:(i+1)*768]=((a[...,0]>60)&d)*255
    I=Image.fromarray(r).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MaxFilter(9)); near=np.asarray(I)>0; core=np.asarray(Image.fromarray(r).filter(ImageFilter.MinFilter(9)))>0
    x=np.asarray(o).astype(int); neu=(x.max(-1)-x.min(-1)<22)&(x.mean(-1)>105); m=(near&neu)|core; m[:int(982-.862*940),:768]=False; m[:int(982-.888*940),768:]=False; back=x[int(982-.888*940):int(982-.84*940),768:]; bn=(back.max(-1)-back.min(-1)<22)&(back.mean(-1)>120); m[int(982-.888*940):int(982-.84*940),768:]|=bn&(np.abs(np.arange(768)-384)<60)[None,:]; return Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(.8))
def plate(o):
    """biển số trắng: alpha thấp để không bị nhuộm màu sơn"""
    x=np.asarray(o).astype(int); m=(x.min(-1)>243); m[:512]=False; return Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(11))
def level(o,m,to):
    """đưa độ sáng giữa của vùng nhuộm màu về một mức chung"""
    x=np.asarray(o).astype(np.float32); y=x.mean(-1); q=(np.asarray(m)>200)&(x.max(-1)-x.min(-1)<20)&(y>140)&(y<244); med=np.median(y[q]) if q.sum()>500 else to; k=(to/med); w=(np.asarray(m).astype(np.float32)/255)[...,None]; print('  sáng %.0f -> %d'%(med,to)); return Image.fromarray(np.clip(x*(1+(k-1)*w),0,255).astype(np.uint8))
def rgba(o,m): a=np.asarray(m).astype(np.float32)/255*127+128; return Image.fromarray(np.dstack([np.asarray(o),a.astype(np.uint8)]),'RGBA')
if __name__=='__main__':
    kind,k,*fs=sys.argv[1:]
    if kind=='car': 
        o=views(kind,Image.open(fs[0]),Image.open(S+f'gd/g_{k}.png').convert('RGB'),k); from PIL import ImageOps; pl=plate(o); iv=ImageOps.invert(pl); x=np.asarray(o).astype(int); nm=np.clip((x.mean(-1)-110)/50,0,1)*np.clip((34-(x.max(-1)-x.min(-1)))/12,0,1); nm=Image.fromarray((nm*np.asarray(iv)).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1)); o=level(o,nm,200) if k!='x' else o; rgba(o,iv).save(OUT+f'p_{k}.webp',quality=88,alpha_quality=80,exact=True,method=6)
        for q in(0,1): print(k,'biển',('đầu','đuôi')[q],pl.crop((q*768,512,q*768+768,1024)).getbbox())
    else:
        at=Image.new('RGBA',(2048,2048)); C={}
        for i in range(4):
            f=fs[i%len(fs)]; gn=S+f'gd/g_{k}'+('_long' if f.endswith('_long.png') else '')+'.png'; lg=f.endswith('_long.png')
            if f not in C: o=views(kind,Image.open(f),Image.open(gn).convert('RGB'),f[-14:]); tm=tintmask(o,k,lg); o=level(o,tm,188) if ('_1.' in f or (k!='old' and '_3_long' in f)) else o; C[f]=rgba(o,tm)
            o=C[f]
            for q in(0,1): at.paste(o.crop((q*768+84,0,q*768+684,1024)).resize((512,1024),Image.LANCZOS),((i%2)*1024+q*512,(i//2)*1024))
        at.save(OUT+f'p_{k}.webp',quality=86,alpha_quality=80,exact=True,method=5)
