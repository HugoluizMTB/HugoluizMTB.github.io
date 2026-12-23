import sys,os,json,glob,cv2,numpy as np
from PIL import Image
sys.path.insert(0,'/home/claude/w'); import dn
O=os.environ.get('PK','/home/claude/w/pkf/'); os.makedirs(O,exist_ok=True)
oetf=lambda x:np.where(x<=.0031308,12.92*x,1.055*np.maximum(x,1e-9)**(1/2.4)-.055)
def u8(x,sc): return (np.clip(oetf(np.clip(x/sc,0,1)),0,1)*255+.5).astype(np.uint8)
def u8r(x,sc): v=x/sc; return (np.clip(oetf(np.minimum(v/(1+v),.985)),0,1)*255+.5).astype(np.uint8)
def save(n,a,q,ss='4:2:0',sp=6): Image.fromarray(a).save(O+n+'.avif',quality=q,subsampling=ss,speed=sp)
def state(s,src,W=1600,H=900):
    L,ch,g=dn.layers(src+s+'.exr'); A=np.clip(ch['ViewLayer.Combined.A'].pixels.astype(np.float32),0,1); meta={'sc':[]}
    names=['s0','s1','s2','s3','s4','s5','dome']+(['fogo'] if 'fogo' in L else [])
    A2=cv2.resize(A,(W,H))
    for i,k in enumerate(names):
        im=np.maximum(L[k],0); 
        if im.shape[1]!=W: im=cv2.resize(im,(W,H),interpolation=cv2.INTER_CUBIC)
        im=np.maximum(im,0); M=im.max(2)[A2>.5]; sc=max(float(np.percentile(M,90)),.03); e=u8r(im,sc)
        if k=='fogo' and s in('seca','cinzas'):
            hot=(im.max(2)>max(18*sc,6)).astype(np.uint8); print('  lâmpada px',int(hot.sum()))
            if hot.sum(): e=cv2.inpaint(e,cv2.dilate(hot,np.ones((9,9))),7,cv2.INPAINT_TELEA)
        meta['sc'].append(round(sc,4))
        save(f'{s}_{i}',e,{'dome':64}.get(k,58)); save(f'{s}_{i}l',cv2.resize(e,(400,225),interpolation=cv2.INTER_AREA),52)
    mi=ch['ViewLayer.Material Index.X'].pixels.astype(np.float32); Z=ch['ViewLayer.Depth.Z'].pixels.astype(np.float32)
    Z=np.where(A<.35,1e5,np.clip(Z,1.5,1200)); 
    rs=lambda m,i=cv2.INTER_LINEAR: cv2.resize(m,(W,H),interpolation=i)
    veg=cv2.GaussianBlur(rs((mi==1).astype(np.float32)),(0,0),2.2); wat=cv2.GaussianBlur(cv2.erode(rs((mi==2).astype(np.float32)),np.ones((3,3))),(0,0),1.2)
    G=.5+.5*np.clip(veg*1.2,0,1)*(1-wat)-.5*wat; Z=rs(Z,cv2.INTER_NEAREST); Z=cv2.medianBlur(Z.astype(np.float32),3)
    R=np.clip(np.log(np.clip(Z,1.5,1200)/1.5)/np.log(800),0,1)
    aux=(np.stack([R,G,rs(A)],-1)*255+.5).astype(np.uint8); save(f'{s}_8',aux,78,'4:4:4'); save(f'{s}_8l',cv2.resize(aux,(400,225),interpolation=cv2.INTER_AREA),70,'4:4:4')
    json.dump(meta,open(O+s+'.json','w')); print(s,meta,sum(os.path.getsize(f) for f in glob.glob(O+s+'_*'))//1024,'KB',flush=True)
def skies():
    import sky; m={}
    for k,(n,a) in dict(dia=('sunflowers',120),aurora=('citrus_orchard_road',None),ocaso=('kloppenheim_06',None),nublado=('overcast_soil',0)).items():
        r,_=sky.view(n,a); r=np.maximum(r,0); r/=np.median(r.mean(2)); r=r[:,:,::-1]; sc=float(np.percentile(r.max(2),99.7)); sc=min(sc,9)
        r=np.minimum(r,sc); d=cv2.GaussianBlur(r,(0,0),2.2); r=np.maximum(r+.5*(r-d),0); m[k]=round(sc,3); save('sky_'+k,u8(r,sc),72); 
    json.dump(m,open(O+'sky.json','w')); print(m)
def deer():
    F=sorted(glob.glob('/home/claude/w/out/deer/*.exr')); cw,chh=208,216; n=len(F); cols=6; rows=(n+cols-1)//cols; at=[np.zeros((rows*chh,cols*cw,3),np.float32) for _ in range(7)]; al=np.zeros((rows*chh,cols*cw,3),np.uint8)
    for i,p in enumerate(F):
        L,ch,g=dn.layers(p); A=ch['ViewLayer.Combined.A'].pixels.astype(np.float32); y,x=(i//cols)*chh,(i%cols)*cw
        for j,k in enumerate(['s0','s1','s2','s3','s4','s5','dome']): at[j][y:y+chh,x:x+cw]=cv2.resize(L[k],(cw,chh),interpolation=cv2.INTER_AREA)
        al[y:y+chh,x:x+cw]=(cv2.resize(A,(cw,chh),interpolation=cv2.INTER_AREA)[...,None]*255).astype(np.uint8)
    sc=[]
    for j in range(7): s=float(np.percentile(at[j].max(2)[al[...,0]>50],99.5)); sc.append(round(s,3)); save(f'deer_{j}',u8(at[j],s),60)
    save('deer_7',al,75); json.dump(dict(sc=sc,n=n,cols=cols,rows=rows,w=cols*cw,h=rows*chh,rect=[float(v) for v in open('/home/claude/w/out/deer_rect.txt').read().split(',')]),open(O+'deer.json','w')); print('deer',n,sc)
def fire():
    a=np.fromfile('/home/claude/w/fire.raw',np.float32).reshape(-1,192,128)[:,50:182]; n=64; b=a[:n].copy()
    for i in range(16): t=i/16; b[i]=a[i]*t+a[n+i]*(1-t)
    yy=np.linspace(0,1,132)[:,None]; q=np.clip((1-yy)/.20,0,1); b*=(q*q*(3-2*q))**.8; xx=np.abs(np.linspace(-1,1,128))[None]; b*=np.clip((1-xx)/.18,0,1)
    b=np.clip(b/2.4,0,1)**.5; at=np.zeros((8*132,8*128),np.uint8)
    for i in range(n): at[(i//8)*132:(i//8+1)*132,(i%8)*128:(i%8+1)*128]=(b[i]*255).astype(np.uint8)
    save('fire',np.repeat(at[...,None],3,-1),62)
if __name__=='__main__':
    if sys.argv[1]=='st': 
        for s in sys.argv[3:]: state(s,sys.argv[2])
    else: globals()[sys.argv[1]]()
