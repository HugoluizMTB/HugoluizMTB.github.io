# pontos de fogo no terreno
import re,json,numpy as np,math
s=open('/home/claude/w/scene.py').read(); a=s.index('# ---------- noise'); b=s.index('def grid(name'); 
WET=0;P={};ns=dict(np=np,WET=0,P={}); exec(s[a:b],ns); H,st=ns['height'],ns['stream']
r=np.random.default_rng(12); pts=[]
def add(x,y,h,k): pts.append([round(float(x),2),round(float(y),2),round(float(H(np.array([x]),np.array([y]))[0]),2),round(float(h),2),k])
n=0
while n<120:
    y=3.2+38*r.random()**1.35; x=(r.random()*2-1)*(y*.78+1)
    if st(np.array([x]),np.array([y]))[0]<1.5: continue
    add(x,y,(.55+.8*r.random())*(1+y*.022),0); n+=1
for x,y,h in ((7,14.5,3.4),(7.6,14.8,5.2),(6.5,14.2,2.4),(-11,20.5,5),(-10.3,20.2,3.2),(-14.5,15.5,4),(13.6,25.5,5.5),(-13.5,27,6),(-6.4,9.7,1.3),(-5.4,9.9,1.),(3.4,5.8,.75),(15.5,33,7)): add(x,y,h,1)
for i in range(46):
    y=34+70*r.random(); x=(r.random()*2-1)*(y*.7+4)
    if abs(x-3)<6: continue
    add(x,min(y,66),(3.5+6*r.random())*(y/min(y,66))**-.0,1); pts[-1][1]=round(float(y),2)
json.dump(pts,open('/home/claude/w/out/fire_pts.json','w')); print(len(pts))
