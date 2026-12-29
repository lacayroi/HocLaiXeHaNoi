# Bỏ huy hiệu hãng xe khỏi lưới (mảnh rời nằm giữa đầu/đuôi xe). Chạy một lần: python3 -I tools/models/unbadge.py
import json,os,numpy as np
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/models/'); h=json.load(open(P+'bikes.json')); b=bytearray(open(P+'bikes.bin','rb').read())
BOX={'altima':[(-1,.55,.68),(1,.92,1.02)],'tucson':[(-1,.73,.85),(1,1.04,1.14)],'hrv':[(-1,.74,.86)],'fortuner':[(-1,.86,1.045),(1,1.18,1.33)],'ek':[(-1,.73,.82),(1,.9,.99)]}
for k,bx in BOX.items():
    m=h['m'][k]
    for L,l in enumerate(m['lod']):
        A=lambda q,t: np.frombuffer(b,t,l[q][1],l[q][0]); v=A('pos',np.int16).reshape(-1,3)/32767*m['s']; tri=A('idx',np.uint16).reshape(-1,3).copy()
        _,inv=np.unique(np.round(v,3),axis=0,return_inverse=True); inv=inv.ravel(); par=list(range(inv.max()+1))
        def f(x):
            while par[x]!=x: par[x]=par[par[x]]; x=par[x]
            return x
        for t in tri:
            a,c,d=(f(inv[i]) for i in t); par[a]=c; par[f(d)]=f(c)
        r=np.array([f(inv[t[0]]) for t in tri]); drop=np.zeros(len(tri),bool)
        for c in np.unique(r):
            p=v[np.unique(tri[r==c])]; lo,hi=p.min(0),p.max(0)
            if max(-lo[0],hi[0])<.15 and any(s*(lo[2]+hi[2])>3.4 and lo[1]>=y0 and hi[1]<=y1 for s,y0,y1 in bx): drop|=r==c
        keep=tri[~drop]; o,n=l['idx']; b[o:o+keep.size*2]=keep.astype(np.uint16).tobytes(); l['idx'][1]=int(keep.size)
        if 'T' in l: l['T']=len(keep)
        print(k,L,'bỏ',int(drop.sum()),'tam giác')
json.dump(h,open(P+'bikes.json','w')); open(P+'bikes.bin','wb').write(b)
