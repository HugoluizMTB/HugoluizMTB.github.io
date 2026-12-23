import cv2,numpy as np,math
F=25/36*1600
def view(name,azsun,exp=1,W=2000,H=560,want=5,up=1):
    im=cv2.imread(f'/home/claude/w/src/polyhaven-hdris-pure-skies/{name}_puresky/{name}_puresky_2k.hdr',-1).astype(np.float32); h,w=im.shape[:2]
    L=im.sum(2); L[h//2:]=0; b=cv2.GaussianBlur(L,(0,0),6); sy,sx=np.unravel_index(b.argmax(),b.shape); saz=(sx/w-.5)*360; sel=90-sy/h*180
    # projeção: mesma da câmera, mais larga; topo = linha 0
    px=(np.arange(W)-W/2); py=(np.arange(H)); X,Y=np.meshgrid(px/F,(450-(py-60))/F)
    p=math.radians(1.6); d=np.stack([X,np.cos(p)-Y*np.sin(p),np.sin(p)+Y*np.cos(p)],-1); d/=np.linalg.norm(d,axis=-1,keepdims=True)
    az=np.degrees(np.arctan2(d[...,0],d[...,1])); el=np.degrees(np.arcsin(d[...,2]))
    u=((az-want+ (saz if azsun is None else saz+azsun))/360+.5)%1*w; v=(90-np.maximum(el,.6))/180*h
    r=cv2.remap(np.hstack([im,im[:,:8]]),u.astype(np.float32),v.astype(np.float32)-.5,cv2.INTER_CUBIC); return np.maximum(r,0),(saz,sel)
if __name__=='__main__':
    o=[]
    for n,a in (('kloofendal_48d_partly_cloudy',150),('sunflowers',120),('table_mountain_2',140),('wasteland_clouds',None),('belfast_sunset',None),('qwantani_sunset',None),('rosendal_park_sunset',None),('evening_road_01',None),('citrus_orchard_road',None),('overcast_soil',0),('mud_road',90),('kloppenheim_06',None)):
        r,s=view(n,a); r=r*.35/np.median(r); r=1-np.exp(-r*1.3); t=(r**(1/2.2)*255).astype(np.uint8); t=cv2.resize(t,(660,185),interpolation=cv2.INTER_AREA); cv2.putText(t,n+' %.0f %.0f'%s,(5,15),0,.45,(255,255,255),1); o.append(t)
    cv2.imwrite('/home/claude/w/t/sky.png',np.vstack([np.hstack(o[i:i+3]) for i in range(0,12,3)]))
