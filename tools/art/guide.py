# dựng ảnh mẫu trực giao từ lưới: python3 -I guide.py people|car ...
import json,sys,numpy as np
from PIL import Image
P='public/models/'; S=__import__('os').environ.get('ART_TMP','./art_tmp')+'/'
def raster(v,n,col,tri,W,H,sx,ox,oy,ax,ay,az,sgn):
    """chiếu theo trục az (nhìn từ phía sgn); trả màu có tô bóng + alpha"""
    X=(v[:,ax[0]]*ax[1]-ox)*sx; Y=H-(v[:,ay]-oy)*sx; Z=v[:,az]*sgn
    zb=np.full((H,W),-1e9); im=np.full((H,W,3),255.); idb=np.zeros((H,W),bool)
    L=np.array([.35,.75,.55]);
    for t in tri:
        x=X[t];y=Y[t];z=Z[t]; x0=max(int(x.min()),0);x1=min(int(x.max())+2,W);y0=max(int(y.min()),0);y1=min(int(y.max())+2,H)
        if x1<=x0 or y1<=y0: continue
        d=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0])
        if abs(d)<1e-9: continue
        gx,gy=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
        a=((x[1]-gx)*(y[2]-gy)-(x[2]-gx)*(y[1]-gy))/d; b=((x[2]-gx)*(y[0]-gy)-(x[0]-gx)*(y[2]-gy))/d; c=1-a-b
        m=(a>=-1e-3)&(b>=-1e-3)&(c>=-1e-3); zz=a*z[0]+b*z[1]+c*z[2]; sub=zb[y0:y1,x0:x1]; m&=zz>sub
        if not m.any(): continue
        sub[m]=zz[m]; cc=(a[...,None]*col[t[0]]+b[...,None]*col[t[1]]+c[...,None]*col[t[2]]); nn=a[...,None]*n[t[0]]+b[...,None]*n[t[1]]+c[...,None]*n[t[2]]
        nn=nn/(np.linalg.norm(nn,axis=-1,keepdims=True)+1e-9); nv=np.stack([nn[...,ax[0]]*ax[1],nn[...,ay],nn[...,az]*sgn],-1); sh=.42+.62*np.clip((nv*L).sum(-1),0,1)
        im[y0:y1,x0:x1][m]=np.clip(cc*sh[...,None],0,255)[m]; idb[y0:y1,x0:x1][m]=True
    return im.astype(np.uint8),idb
def people(ch,long=False):
    D=S+'pm/out/'; h=json.load(open(D+'people.json')); b=open(D+'people.bin','rb').read(); c=[q for q in h['ch'] if q['n']==ch][0]; l=c['lod'][0]
    A=lambda k,t: np.frombuffer(b,t,l[k][1],l[k][0]); v=A('rp',np.int16).reshape(-1,3)/32767*h['scale']; n=A('rn',np.int8).reshape(-1,3)/127.; col=A('col',np.uint8).reshape(-1,4); g=A('grp',np.uint8); tri=A('idx',np.uint16).reshape(-1,3)
    ok=np.isin(g,[0,1,8]+([6] if long else [])); tri=tri[ok[tri].all(1)]; cc=col[:,:3].astype(float).copy(); t=col[:,3]; cc[t==1]=[176,196,214]; cc[t==2]=[70,82,104]; v=v.copy(); v[t==2]-=n[t==2]*.004; v[(t==1)&(g==0)]+=n[(t==1)&(g==0)]*.004
    return v,n,cc,tri,c['h']
def sheet_people(q):
    ch=q.replace('_long',''); v,n,c,tri,H=people(ch,q!=ch); s=940/H; im=Image.new('RGB',(1536,1024),'white')
    for k,(sg,mir) in enumerate([(-1,-1),(1,1)]):   # trước (nhìn từ -z), sau
        a,_=raster(v,n,c,tri,768,1024,s,-384/s,-42/s,(0,mir),1,2,sg); im.paste(Image.fromarray(a),(k*768,0))
    im.save(S+f'gd/g_{q}.png')
def car(k):
    h=json.load(open(P+'bikes.json'))['m'][k]; b=open(P+'bikes.bin','rb').read(); l=h['lod'][0]; A=lambda q,t: np.frombuffer(b,t,l[q][1],l[q][0])
    v=A('pos',np.int16).reshape(-1,3)/32767*h['s']; n=A('nrm',np.int8).reshape(-1,3)/127.; uv=A('uv',np.uint16).reshape(-1,2)/65535; tri=A('idx',np.uint16).reshape(-1,3)
    T=np.asarray(Image.open(P+k+'.webp').convert('RGB')); M=np.asarray(Image.open(P+k+'_m.webp').convert('L'))
    px=lambda I: I[np.clip((uv[:,1]*I.shape[0]).astype(int),0,I.shape[0]-1),np.clip((uv[:,0]*I.shape[1]).astype(int),0,I.shape[1]-1)]
    c=px(T).astype(float); m=px(M)/255.; c=c*(1-m[:,None])+np.array([205,208,212.])*m[:,None]; return v,n,c,tri
def sheet_car(k):
    v,n,c,tri=car(k); L=v[:,2].max()-v[:,2].min(); H=v[:,1].max(); W=np.abs(v[:,0]).max()*2; s=min(1440/L,470/H,700/W); im=Image.new('RGB',(1536,1024),'white'); zc=(v[:,2].max()+v[:,2].min())/2
    # bên trái xe (nhìn từ -x, đầu xe -z ở bên trái ảnh)
    a,_=raster(v,n,c,tri,1536,512,s,zc-768/s,-22/s,(2,1),1,0,-1); im.paste(Image.fromarray(a),(0,0))
    for q,(sg,mir) in enumerate([(-1,-1),(1,1)]): a,_=raster(v,n,c,tri,768,512,s,-384/s,-22/s,(0,mir),1,2,sg); im.paste(Image.fromarray(a),(q*768,512))
    im.save(S+f'gd/g_{k}.png'); print(k,'scale',s,'zc',zc,L,W,H); return dict(s=float(s),zc=float(zc))
if __name__=='__main__':
    R={}
    for q in sys.argv[1:]:
        if q.replace('_long','') in('man','woman','old','kid'): sheet_people(q)
        else: R[q]=sheet_car(q)
    if R: json.dump(R,open(S+'gd/'+'_'.join(R)[:40]+'.json','w'))
