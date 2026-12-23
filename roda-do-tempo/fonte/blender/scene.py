import bpy,sys,os,time,math,glob,numpy as np
from mathutils import Vector
W='/home/claude/w/'; S=W+'src/'
def arg(k,d=None):
    a=sys.argv
    return a[a.index('--'+k)+1] if '--'+k in a else d
STATE=arg('state','primavera'); RES=float(arg('res','1')); SPP=int(arg('spp','64')); OUT=arg('out',W+'out/'+STATE)
P=dict(
 #      ground tex mixes           grass:dens,scale,tint(rgb mix),sat,val
 broto=dict(g='burned_ground_01',g2='leafy_grass',gm=.45,grass=(.42,.62,(.30,.62,.06),.45,1.25),leaf=(.28,(.40,.62,.12),.5,1.05),fir=(.34,(.24,.46,.10),.3,.8),fern=(.30,.55,(.35,.7,.1),.4,1.3),flower=.05,char=.75,shrub=(.15,.5),sprout=1),
 primavera=dict(g='leafy_grass',g2='forrest_ground_01',gm=.35,grass=(1,.72,(.30,.56,.06),.45,1.5),leaf=(1,(.36,.62,.08),.35,1.15),fir=(1,(.2,.4,.1),.15,1.05),fern=(1,1,(.3,.6,.1),.25,1.15),flower=1,char=0,shrub=(1,1),sprout=.4),
 verao=dict(g='leafy_grass',g2='forrest_ground_01',gm=.3,grass=(1,1.15,(.22,.42,.05),.45,1.4),leaf=(1,(.18,.40,.05),.35,1.3),fir=(1,(.13,.32,.08),.2,1.25),fern=(1,1.2,(.15,.42,.06),.3,1.25),flower=.22,char=0,shrub=(1,1.15),sprout=.3),
 chuva=dict(g='leafy_grass',g2='forrest_ground_01',gm=.3,grass=(1,1.15,(.16,.38,.05),.45,1.05),leaf=(1,(.12,.34,.05),.35,1.),fir=(1,(.09,.26,.07),.2,1.),fern=(1,1.25,(.10,.34,.06),.3,.78),flower=.1,char=0,shrub=(1,1.15),sprout=.3,wet=1),
 outono=dict(g='forest_leaves_02',g2='leaves_forest_ground',gm=.5,grass=(.85,1.1,(.50,.36,.08),.6,.95),leaf=(.72,(.80,.30,.03),.85,1.25),fir=(1,(.2,.32,.1),.2,.9),fern=(.8,.9,(.55,.25,.05),.75,.85),flower=0,char=0,shrub=(.8,1),sprout=.1),
 neve=dict(g='forest_leaves_02',g2='leaves_forest_ground',gm=.5,grass=(.35,.95,(.48,.38,.2),.75,.8),leaf=(.035,(.4,.2,.08),.8,.7),fir=(1,(.14,.24,.12),.3,.75),fern=(.12,.6,(.4,.25,.1),.8,.6),flower=0,char=0,shrub=(.5,.9),sprout=0,snow=1),
 seca=dict(g='mud_cracked_dry_03',g2='forest_leaves_02',gm=.4,grass=(.8,1.05,(.72,.52,.22),.88,1.15),leaf=(.24,(.48,.26,.09),.85,.9),fir=(.75,(.42,.28,.10),.55,.85),fern=(.55,.8,(.5,.3,.12),.85,.8),flower=0,char=0,shrub=(.6,.9),sprout=0,dry=1),
 cinzas=dict(g='burned_ground_01',g2='burned_ground_01',gm=.5,grass=(.13,.5,(.03,.025,.02),.95,.35),leaf=(0,(.05,.04,.03),.9,.3),fir=(.05,(.10,.05,.03),.9,.35),fern=(0,1,(.05,.04,.03),.9,.3),flower=0,char=1,shrub=(0,1),sprout=0,low=1),
)[STATE]
SNOW=P.get('snow',0); WET=P.get('wet',0); CHAR=P['char']; DRY=P.get('dry',0)
t0=time.time()
def log(*a): print(f"[{time.time()-t0:.0f}s]",*a,flush=True)
bpy.ops.wm.open_mainfile(filepath=W+'lib.blend'); D=bpy.data; sc=bpy.context.scene
for o in D.objects:
    if o.type=='MESH':
        q=o.matrix_basis.to_3x3().to_4x4()
        if (q.to_scale()-Vector((1,1,1))).length>1e-3 or abs(q.to_quaternion().angle)>1e-3:
            if o.data.users>1: o.data=o.data.copy()
            print('aplica',o.name,[round(v,3) for v in q.to_scale()]) if '--v' in sys.argv else 0
            o.data.transform(q); l=o.location.copy(); o.matrix_basis.identity(); o.location=l
log('lib')
# ---------- noise
def _h(ix,iy,s):
    n=(ix.astype(np.int64)*374761393+iy.astype(np.int64)*668265263+s*1274126177)&0xffffffff
    n=((n^(n>>13))*1274126177)&0xffffffff
    return ((n^(n>>16))&0xffffff)/16777215.
def vn(x,y,s=0):
    x=np.asarray(x,float);y=np.asarray(y,float); ix=np.floor(x);iy=np.floor(y);fx=x-ix;fy=y-iy
    u=fx*fx*fx*(fx*(fx*6-15)+10);v=fy*fy*fy*(fy*(fy*6-15)+10)
    a=_h(ix,iy,s);b=_h(ix+1,iy,s);c=_h(ix,iy+1,s);d=_h(ix+1,iy+1,s)
    return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v
def fbm(x,y,o=5,s=0,g=.5):
    r=0;a=1;t=0
    for i in range(o): r=r+a*vn(x*2**i,y*2**i,s+i);t+=a;a*=g
    return r/t
def ridged(x,y,o=7,s=0):
    r=0;a=1;t=0;w=1
    for i in range(o):
        n=1-np.abs(2*vn(x*2.03**i,y*2.03**i,s+i)-1); n=n*n*w; w=np.clip(n*1.8,0,1); r=r+a*n;t+=a;a*=.5
    return r/t
# ---------- terreno
SY=np.array([-4,0,4,8,13,18,26,36,50,70.]);SX=np.array([-4.6,-3.9,-2.7,-1.5,.2,-.9,-3.6,-2.2,2,5.]);SW=np.array([1.3,1.7,2.3,2.7,2.0,1.5,1.3,1.1,1,.8])
yy=np.linspace(-4,70,400); ker=np.hanning(41);ker/=ker.sum()
def sm(v): 
    z=np.interp(yy,SY,v); return np.convolve(np.pad(z,20,'edge'),ker,'valid')
SXs,SWs=sm(SX),sm(SW)
def stream(x,y):
    w=np.interp(y,yy,SWs)*(1+.35*(fbm(x*.7,y*.7,3,50)-.5)*2); return (np.abs(x-np.interp(y,yy,SXs))/w)
WL=-.42+(.07 if WET else 0)-(.16 if P.get('low') else 0)
def height(x,y):
    d=stream(x,y)
    base=.55*(fbm(x*.13,y*.13,4,3)-.5)*2+.10*(fbm(x*.9,y*.9,3,9)-.5)*2
    side=.018*np.clip(np.abs(x+1)-5,0,40)**1.55
    far=.0085*np.clip(y-30,0,1000)**1.42
    z=base+side*np.clip((y+5)/25,.3,1)+far+.12
    bank=np.clip((d-.85)/1.5,0,1); bank=bank*bank*(3-2*bank)
    bed=-.78-.16*np.clip(1-d,0,1)+.10*(fbm(x*1.7,y*1.7,3,21)-.5)
    lip=.05*np.exp(-((d-2.2)/.7)**2)
    fade=np.clip((62-y)/12,0,1); bank=1-(1-bank)*fade
    return bed*(1-bank)+z*bank+lip*fade
def snowz(x,y): 
    d=stream(x,y); return .15*np.clip((d-.95)/.5,0,1)*(.75+.5*fbm(x*.8,y*.8,3,77))
def grid(name,xs,ys,zf,attrs=None):
    X,Y=np.meshgrid(xs,ys); Z=zf(X,Y); n,m=X.shape
    v=np.stack([X,Y,Z],-1).reshape(-1,3).astype(np.float32); i=np.arange(n*m).reshape(n,m)
    f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
    me=D.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel().astype(np.int32))
    me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,4,dtype=np.int32)); me.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
    for k,fn in (attrs or {}).items():
        a=me.attributes.new(k,'FLOAT','POINT'); a.data.foreach_set('value',np.asarray(fn(X,Y),np.float32).ravel())
    me.update(); o=D.objects.new(name,me); sc.collection.objects.link(o); return o
def loadimg(p,nc=False):
    im=D.images.load(p,check_existing=True)
    if nc: im.colorspace_settings.name='Non-Color'
    return im
def texpath(t,k):
    import glob
    r=glob.glob(f"{S}polyhaven-textures-ground-and-terrain*/{t}/2k/{t}_{k}*_2k.jpg"); return sorted(r)[0]
dispcache={}
def dispmap(t):
    if t not in dispcache:
        import cv2; dispcache[t]=cv2.imread(texpath(t,'disp'),0).astype(np.float32)/255
    return dispcache[t]
def samp(t,x,y,tile):
    im=dispmap(t);h,w=im.shape; u=(np.asarray(x)/tile)%1*w; v=(1-(np.asarray(y)/tile)%1)*h
    return im[np.clip(v.astype(int),0,h-1),np.clip(u.astype(int),0,w-1)]
def ground(x,y):
    z=height(x,y); near=np.clip(1-(y-6)/14,0,1); d=stream(x,y)
    bed=np.clip(1.25-d,0,.4)/.4
    z=z+near*( (samp(P['g'],x,y,2.)-.5)*.06*(1-bed) + (samp('mud_cracked_dry_03' if DRY else 'ganges_river_pebbles',x,y,1.6)-.5)*(.05 if DRY else .09)*bed )
    if SNOW: z=z*1+snowz(x,y)
    return z
# espaçamento denso perto da câmera
def spaced(a,b,d0,g):
    r=[a];d=d0
    while r[-1]<b: r.append(r[-1]+d); d*=g
    return np.array(r)
ys=spaced(.6,75,.022,1.0065); hx=spaced(0,60,.03,1.013); xs=np.concatenate([-hx[:0:-1],hx])-1
log('terreno',len(xs),len(ys))
ter=grid('terreno',xs,ys,ground,dict(bed=lambda x,y:np.clip((1.5-stream(x,y))/.6,0,1),mix=lambda x,y:np.clip((fbm(x*.35,y*.35,4,33)-.5)*4+P['gm'],0,1)))
# ---------- materiais
def nodes(m): m.use_nodes=True; return m.node_tree.nodes,m.node_tree.links
def mixc(N,L,f,a,b,bt='MIX'):
    n=N.new('ShaderNodeMix'); n.data_type='RGBA'; n.blend_type=bt
    for s,v in ((n.inputs[0],f),(n.inputs[6],a),(n.inputs[7],b)):
        if hasattr(v,'links') or hasattr(v,'node'): L.new(v,s)
        else: s.default_value=(*v,1) if isinstance(v,tuple) else v
    return n.outputs[2]
def mth(N,L,op,a,b=None,c=None,clamp=False):
    n=N.new('ShaderNodeMath'); n.operation=op; n.use_clamp=clamp
    for i,v in enumerate((a,b,c)):
        if v is None: continue
        if hasattr(v,'node'): L.new(v,n.inputs[i])
        else: n.inputs[i].default_value=v
    return n.outputs[0]
def noise(N,L,scale,det=4,vec=None):
    n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=det
    if vec is None:
        g=N.new('ShaderNodeNewGeometry'); vec=g.outputs['Position']
    L.new(vec,n.inputs['Vector']); return n.outputs[0]
def snowmix(N,L,sh,lo,hi,veg=False):
    g=N.new('ShaderNodeNewGeometry'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['True Normal' if veg else 'Normal'],sp.inputs[0])
    z=sp.outputs[2]
    if veg: z=mth(N,L,'ABSOLUTE',z)
    z=mth(N,L,'ADD',z,mth(N,L,'MULTIPLY',mth(N,L,'SUBTRACT',noise(N,L,3.5 if veg else 5),.5),.9))
    f=mth(N,L,'DIVIDE',mth(N,L,'SUBTRACT',z,lo),hi-lo,clamp=True)
    s=N.new('ShaderNodeBsdfPrincipled'); s.inputs['Base Color'].default_value=(.86,.89,.93,1); s.inputs['Roughness'].default_value=.55
    m=N.new('ShaderNodeMixShader'); L.new(f,m.inputs[0]); L.new(sh,m.inputs[1]); L.new(s.outputs[0],m.inputs[2]); return m.outputs[0]
done=set(); AL=set()
def regrade(mat,kind,tint=(.5,.5,.5),amt=0,val=1.,sat=1.,char=0,snow=0):
    if mat.name in done: return
    done.add(mat.name); N,L=nodes(mat)
    p=[n for n in N if n.type=='BSDF_PRINCIPLED'][0]; out=[n for n in N if n.type=='OUTPUT_MATERIAL'][0]
    bc=p.inputs['Base Color']; src=bc.links[0].from_socket if bc.links else None
    if src is None:
        r=N.new('ShaderNodeRGB'); r.outputs[0].default_value=bc.default_value; src=r.outputs[0]
    h=N.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=sat*(1-char*.9); h.inputs['Value'].default_value=val*(1-char*.88); L.new(src,h.inputs['Color']); c=h.outputs[0]
    veg=kind=='veg'
    if veg:
        # variação por instância e por luminância da textura
        bw=N.new('ShaderNodeRGBToBW'); L.new(src,bw.inputs[0]); lum=mth(N,L,'MULTIPLY',bw.outputs[0],4.4*val)
        oi=N.new('ShaderNodeObjectInfo'); lum=mth(N,L,'MULTIPLY',lum,mth(N,L,'ADD',.72,mth(N,L,'MULTIPLY',oi.outputs['Random'],.56)))
        nz=noise(N,L,.45,3); lum=mth(N,L,'MULTIPLY',lum,mth(N,L,'ADD',.55,mth(N,L,'MULTIPLY',nz,.9)))
        cmb=N.new('ShaderNodeVectorMath'); cmb.operation='SCALE'; cmb.inputs[0].default_value=tint; L.new(lum,cmb.inputs['Scale'])
        c=mixc(N,L,amt,c,cmb.outputs[0])
    if WET: p.inputs['Roughness'].default_value=.25
    for l in list(p.inputs['Roughness'].links):
        s=l.from_socket; L.remove(l); L.new(mth(N,L,'MULTIPLY',s,.45 if WET else 1.),p.inputs['Roughness'])
    if WET and not veg:
        c=mixc(N,L,1.,c,(.55,.55,.55),'MULTIPLY')
    for l in list(bc.links): L.remove(l)
    L.new(c,bc); sh=p.outputs[0]; al=p.inputs['Alpha']; asrc=al.links[0].from_socket if al.links else None
    af=W+'alpha/'+mat.name.split('.')[0]+'.png'
    if os.path.exists(af):
        ai=N.new('ShaderNodeTexImage'); ai.image=loadimg(af,True); asrc=ai.outputs[0]; AL.add(mat.name)
    if 0 and asrc is not None and any(q in mat.name for q in ('leaves','twig','branches')): L.remove(al.links[0]); al.default_value=1; asrc=None
    for l in list(al.links): L.remove(l)
    al.default_value=1
    if veg:
        t=N.new('ShaderNodeBsdfTranslucent'); tc=N.new('ShaderNodeHueSaturation'); tc.inputs['Saturation'].default_value=1.15; tc.inputs['Value'].default_value=1.5; L.new(c,tc.inputs['Color']); L.new(tc.outputs[0],t.inputs[0])
        m=N.new('ShaderNodeMixShader'); m.inputs[0].default_value=.38*(1-char); L.new(sh,m.inputs[1]); L.new(t.outputs[0],m.inputs[2]); sh=m.outputs[0]
    if snow: sh=snowmix(N,L,sh,.45 if veg else .30,.80 if veg else .62,veg)
    if asrc is not None:
        tr=N.new('ShaderNodeBsdfTransparent'); m=N.new('ShaderNodeMixShader'); L.new(asrc,m.inputs[0]); L.new(tr.outputs[0],m.inputs[1]); L.new(sh,m.inputs[2]); sh=m.outputs[0]
    L.new(sh,out.inputs['Surface']); mat.displacement_method='BUMP'
def matground():
    m=D.materials.new('chao'); N,L=nodes(m); N.clear(); out=N.new('ShaderNodeOutputMaterial'); p=N.new('ShaderNodeBsdfPrincipled')
    g=N.new('ShaderNodeNewGeometry')
    def tex(t,tile,k='diff',nc=False,rot=0):
        mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/tile,)*3; mp.inputs['Rotation'].default_value[2]=rot; L.new(g.outputs['Position'],mp.inputs[0])
        i=N.new('ShaderNodeTexImage'); i.image=loadimg(texpath(t,k),nc); L.new(mp.outputs[0],i.inputs[0]); return i.outputs[0]
    at=lambda n:(lambda a:(setattr(a,'attribute_name',n),a.outputs['Fac'])[1])(N.new('ShaderNodeAttribute'))
    mx=at('mix'); bd=at('bed'); bt='mud_cracked_dry_03' if DRY else 'ganges_river_pebbles'
    c=mixc(N,L,mx,tex(P['g'],2.),tex(P['g2'],2.3,rot=.7)); r=mixc(N,L,mx,tex(P['g'],2.,'rough',True),tex(P['g2'],2.3,'rough',True,.7))
    tn=dict(broto=((.20,.24,.07),.25),primavera=((.12,.22,.04),.45),verao=((.08,.17,.03),.45),chuva=((.05,.11,.025),.5),outono=((.30,.17,.05),.25),neve=((.3,.3,.3),0),seca=((.42,.31,.16),.45),cinzas=((.05,.045,.04),.35))[STATE]
    c=mixc(N,L,mth(N,L,'MULTIPLY',noise(N,L,.6,4),tn[1]*2,clamp=True),c,tn[0])
    pz=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],pz.inputs[0]); c=mixc(N,L,mth(N,L,'MULTIPLY',mth(N,L,'SUBTRACT',pz.outputs[1],28),.03 if not SNOW else 0,clamp=True),c,tuple(v*.75 for v in tn[0]))
    mud=tex('brown_mud_leaves_01',1.8); c=mixc(N,L,mth(N,L,'MULTIPLY',bd,1.6,clamp=True),c,mud) if not CHAR==1 else c
    gk=dict(cinzas=.30,broto=.42,seca=.75).get(STATE,1.)
    if gk<1: c=mixc(N,L,1.,c,(gk,gk*.97,gk*.93) if STATE!='cinzas' else (.23,.25,.28),'MULTIPLY')
    f2=mth(N,L,'MULTIPLY',mth(N,L,'SUBTRACT',bd,.45),2.6,clamp=True)
    c=mixc(N,L,f2,c,mixc(N,L,1.,tex(bt,1.6),(.62,.58,.54) if DRY else (1.,1.,1.),'MULTIPLY')); nr=mixc(N,L,f2,tex(P['g'],2.,'nor_gl',True),tex(bt,1.6,'nor_gl',True))
    wetk=mth(N,L,'MULTIPLY',bd,0 if DRY else .5); 
    if WET: wetk=.45
    c=mixc(N,L,wetk,c,mixc(N,L,1.,c,(.35,.33,.3),'MULTIPLY'))
    L.new(c,p.inputs['Base Color'])
    bw=N.new('ShaderNodeRGBToBW'); L.new(r,bw.inputs[0]); rr=mth(N,L,'MULTIPLY',bw.outputs[0],.45) if WET else mth(N,L,'MAXIMUM',bw.outputs[0],.8); L.new(rr,p.inputs['Roughness']); p.inputs['Specular IOR Level'].default_value=.4 if WET else .12
    nm=N.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=1.; L.new(nr,nm.inputs['Color'])
    # tangente: usa bump a partir da altura p/ evitar UV
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.9; b.inputs['Distance'].default_value=.05
    hh=mixc(N,L,f2,tex(P['g'],2.,'disp',True),tex(bt,1.6,'disp',True)); bh=N.new('ShaderNodeRGBToBW'); L.new(hh,bh.inputs[0]); L.new(bh.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal'])
    sh=p.outputs[0]
    if SNOW:
        s=N.new('ShaderNodeBsdfPrincipled'); s.inputs['Base Color'].default_value=(.86,.89,.94,1); s.inputs['Roughness'].default_value=.5; s.inputs['Subsurface Weight'].default_value=0
        b2=N.new('ShaderNodeBump'); b2.inputs['Strength'].default_value=.35; b2.inputs['Distance'].default_value=.03; L.new(noise(N,L,14,8),b2.inputs['Height']); L.new(b2.outputs[0],s.inputs['Normal'])
        f=mth(N,L,'SUBTRACT',1.15,mth(N,L,'MULTIPLY',mth(N,L,'ADD',bd,mth(N,L,'MULTIPLY',mth(N,L,'SUBTRACT',noise(N,L,2.2,5),.5),.8)),1.6),clamp=True)
        q=N.new('ShaderNodeMixShader'); L.new(f,q.inputs[0]); L.new(sh,q.inputs[1]); L.new(s.outputs[0],q.inputs[2]); sh=q.outputs[0]
    L.new(sh,out.inputs[0]); return m
ter.data.materials.append(matground())
# água
if not DRY:
    wa=grid('agua',np.linspace(-14,10,60),np.linspace(-2,62,120),lambda x,y:x*0+WL)
    m=D.materials.new('agua'); N,L=nodes(m); N.clear(); out=N.new('ShaderNodeOutputMaterial'); gl=N.new('ShaderNodeBsdfGlossy'); tr=N.new('ShaderNodeBsdfTransparent'); fr=N.new('ShaderNodeFresnel'); fr.inputs[0].default_value=1.45
    gl.inputs['Roughness'].default_value=.035; tr.inputs[0].default_value=dict(cinzas=(.35,.33,.30,1),chuva=(.42,.44,.34,1)).get(STATE,(.40,.50,.42,1))
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.35 if not WET else .6; b.inputs['Distance'].default_value=.02
    g=N.new('ShaderNodeNewGeometry'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(3.2,1.1,1); L.new(g.outputs['Position'],mp.inputs[0])
    L.new(noise(N,L,1.6 if not WET else 4,3,mp.outputs[0]),b.inputs['Height'])
    if SNOW:
        gl2=N.new('ShaderNodeBsdfPrincipled'); gl2.inputs['Base Color'].default_value=(.13,.22,.27,1); gl2.inputs['Roughness'].default_value=.22; b.inputs['Strength'].default_value=.12; L.new(b.outputs[0],gl2.inputs['Normal'])
        sn=N.new('ShaderNodeBsdfDiffuse'); sn.inputs[0].default_value=(.84,.88,.93,1); mm=N.new('ShaderNodeMixShader')
        L.new(mth(N,L,'MULTIPLY',mth(N,L,'SUBTRACT',noise(N,L,.7,7),.52),9,clamp=True),mm.inputs[0]); L.new(gl2.outputs[0],mm.inputs[1]); L.new(sn.outputs[0],mm.inputs[2]); mt=N.new('ShaderNodeMixShader'); mt.inputs[0].default_value=.82; L.new(tr.outputs[0],mt.inputs[1]); L.new(mm.outputs[0],mt.inputs[2]); L.new(mt.outputs[0],out.inputs[0])
    else:
        L.new(b.outputs[0],gl.inputs['Normal']); L.new(b.outputs[0],fr.inputs['Normal']); mm=N.new('ShaderNodeMixShader'); L.new(fr.outputs[0],mm.inputs[0]); L.new(tr.outputs[0],mm.inputs[1]); L.new(gl.outputs[0],mm.inputs[2]); L.new(mm.outputs[0],out.inputs[0])
    wa.data.materials.append(m)
log('chao+agua')
# ---------- montanhas
def mont(x,y):
    r=np.clip((y-150)/550,0,1); v=np.exp(-((x-y*.10)/(26+y*.13))**2)   # vale à direita p/ o pôr do sol
    big=ridged(x*.0021+3.3,y*.0026,9,5)*330*(r**.75)*(1-.90*v)
    hill=fbm(x*.008,y*.008,5,60)*58*np.clip((y-60)/140,0,1)*(1-.80*v)
    return -4+hill+big+.0085*np.clip(np.minimum(y,190)-30,0,1000)**1.42*(1-.5*v*np.clip((y-70)/60,0,1))
mo=grid('montanha',np.linspace(-900,900,900),spaced(68,1150,1.1,1.0028),mont)
m=D.materials.new('montanha'); N,L=nodes(m); N.clear(); out=N.new('ShaderNodeOutputMaterial'); p=N.new('ShaderNodeBsdfPrincipled'); p.inputs['Roughness'].default_value=.9
g=N.new('ShaderNodeNewGeometry'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'],sp.inputs[0]); ps=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],ps.inputs[0])
fc=dict(broto=(.07,.075,.035),primavera=(.05,.085,.025),verao=(.03,.06,.018),chuva=(.02,.045,.018),outono=(.17,.085,.02),neve=(.05,.06,.05),seca=(.16,.115,.05),cinzas=(.028,.025,.022))[STATE]
nz=noise(N,L,.09,9); forest=mixc(N,L,mth(N,L,'MULTIPLY',mth(N,L,'SUBTRACT',nz,.35),2.6,clamp=True),tuple(v*.45 for v in fc),tuple(v*1.35 for v in fc))
if STATE=='outono': forest=mixc(N,L,mth(N,L,'MULTIPLY',mth(N,L,'SUBTRACT',noise(N,L,.05,6),.5),6,clamp=True),forest,(.03,.05,.02))
def rk(t,k='diff'):
    cx=N.new('ShaderNodeCombineXYZ'); L.new(mth(N,L,'DIVIDE',mth(N,L,'ADD',ps.outputs[0],mth(N,L,'MULTIPLY',ps.outputs[1],.6)),t),cx.inputs[0]); L.new(mth(N,L,'DIVIDE',ps.outputs[2],t),cx.inputs[1])
    i=N.new('ShaderNodeTexImage'); i.image=loadimg(glob.glob(S+'polyhaven-models-nature-3/mountainside/2k/textures/*'+k+'*')[0]); L.new(cx.outputs[0],i.inputs[0]); hs=N.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=.38; hs.inputs['Value'].default_value=1.35; L.new(i.outputs[0],hs.inputs['Color']); return hs.outputs[0]
rock=mixc(N,L,.45,rk(150),rk(61)); rock=mixc(N,L,mth(N,L,'MULTIPLY',noise(N,L,.012,6),.7),rock,(.09,.09,.10))
f=mth(N,L,'ADD',mth(N,L,'MULTIPLY',mth(N,L,'SUBTRACT',.80,sp.outputs[2]),4),mth(N,L,'ADD',mth(N,L,'MULTIPLY',mth(N,L,'SUBTRACT',ps.outputs[2],150),.016),mth(N,L,'MULTIPLY',mth(N,L,'SUBTRACT',nz,.5),2)),clamp=True)
c=mixc(N,L,f,forest,rock)
line={'neve':-60,'outono':235,'chuva':250,'primavera':190,'broto':175}.get(STATE,275)
sf=mth(N,L,'ADD',mth(N,L,'MULTIPLY',mth(N,L,'SUBTRACT',ps.outputs[2],line),.03),mth(N,L,'ADD',mth(N,L,'MULTIPLY',mth(N,L,'SUBTRACT',sp.outputs[2],.68),5),mth(N,L,'MULTIPLY',mth(N,L,'SUBTRACT',nz,.5),2.5)),clamp=True)
if SNOW: sf=mth(N,L,'ADD',mth(N,L,'MULTIPLY',mth(N,L,'SUBTRACT',sp.outputs[2],.58),5.),mth(N,L,'MULTIPLY',mth(N,L,'SUBTRACT',nz,.40),4.),clamp=True)
c=mixc(N,L,sf,c,(.82,.86,.92)); L.new(c,p.inputs['Base Color'])
b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=1; b.inputs['Distance'].default_value=5; L.new(noise(N,L,.12,10),b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); L.new(p.outputs[0],out.inputs[0]); mo.data.materials.append(m)
log('montanhas')
# ---------- folhas: rarefação por ilhas
def thin(o,leafnames,keep,seed=1):
    me=o.data; 
    idx=[i for i,s in enumerate(o.material_slots) if any(l in s.material.name for l in leafnames)]
    if not idx: return
    ca=[a.name for a in me.color_attributes]; nf=len(me.polygons); mi=np.empty(nf,np.int32); me.polygons.foreach_get('material_index',mi); nl=len(me.loops); lv=np.empty(nl,np.int32); me.loops.foreach_get('vertex_index',lv)
    F=lv.reshape(-1,3); leaf=np.isin(mi,idx); 
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    E=F[leaf]; g=coo_matrix((np.ones(len(E)*2,np.int8),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,2]])),shape=(len(co),)*2); nc,lab=connected_components(g,False)
    r=np.random.default_rng(seed).random(nc); fl=lab[F[:,0]]; k=~leaf|(r[fl]<keep); log('  thin',o.name,'ilhas',nc,'faces',nf,'->',k.sum())
    uv=np.empty(nl*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,3,2)[k]; F2=F[k]; used,inv=np.unique(F2,return_inverse=True)
    n=D.meshes.new(me.name+'_t'); n.vertices.add(len(used)); n.vertices.foreach_set('co',co[used].ravel()); n.loops.add(F2.size); n.loops.foreach_set('vertex_index',inv.ravel().astype(np.int32)); n.polygons.add(len(F2)); n.polygons.foreach_set('loop_start',np.arange(0,F2.size,3,dtype=np.int32)); n.polygons.foreach_set('use_smooth',np.ones(len(F2),bool))
    for s in o.material_slots: n.materials.append(s.material)
    for a in ca:
        q=n.color_attributes.new(a,'FLOAT_COLOR','POINT'); q.data.foreach_set('color',np.ones(len(used)*4,np.float32))
    n.polygons.foreach_set('material_index',mi[k]); n.uv_layers.new(name='UVMap').data.foreach_set('uv',uv.ravel()); n.update(); o.data=n; D.meshes.remove(me)
LEAF=('leaves','twig','_01_twig')
def objs(c): return sorted(D.collections[c].objects,key=lambda o:o.name)
k,lt,la,lv=P['leaf']
for t in ('island_tree_01','island_tree_02','tree_small_02'):
    for i,o in enumerate(objs(t)): thin(o,('leaves',),k*.8 if t!='tree_small_02' else min(1,k*1.2)*.6,3)
k2,ft,fa,fv=P['fir']
for t in ('fir_tree_01','fir_sapling_medium'):
    for i,o in enumerate(objs(t)): k2<1 and thin(o,('twig',),k2,4)
def mats(c): return {s.material for o in D.collections[c].objects for s in o.material_slots if s.material}
for t in ('island_tree_01','island_tree_02','tree_small_02'):
    for m in mats(t):
        if 'leaves' in m.name:
            tt=lt
            if STATE=='outono': tt={'island_tree_01':(.85,.34,.03),'island_tree_02':(.80,.50,.05),'tree_small_02':(.88,.58,.06)}[t]
            regrade(m,'veg',tt,la,lv,snow=0)
        else: regrade(m,'solid',char=CHAR*.95,snow=SNOW)
for t in ('fir_tree_01','fir_sapling_medium'):
    for m in mats(t): regrade(m,'veg' if 'twig' in m.name else 'solid',ft,fa,fv,char=0 if 'twig' in m.name else CHAR*.95,snow=SNOW)
gd,gs,gt,ga,gv=P['grass']
for t in ('grass_medium_01','grass_medium_02'):
    for m in mats(t): regrade(m,'veg',gt,ga,gv,snow=SNOW)
for m in mats('fern_02'): regrade(m,'veg',P['fern'][2],P['fern'][3],P['fern'][4],snow=SNOW)
for t in ('shrub_02','nettle_plant','weed_plant_02','celandine_01'):
    for m in mats(t): regrade(m,'veg',lt if STATE not in('primavera','verao','chuva') else (.2,.42,.07),la*.8,lv,snow=SNOW)
for t in ('flower_heliophila','flower_gazania','flower_empodium','periwinkle_plant','dandelion_01'):
    for m in mats(t): regrade(m,'veg',amt=0,val=1.15)
for m in []: regrade(m,'veg',(.26,.55,.08),.45,1.15,snow=SNOW)
for t in ('rock_moss_set_01','rock_moss_set_02','boulder_01','namaqualand_boulder_02','namaqualand_stones_01','dead_tree_trunk','dead_tree_trunk_02','tree_stump_01','dry_branches_medium_01','bark_debris_01'):
    rock='rock' in t or 'boulder' in t or 'stones' in t
    for m in mats(t): regrade(m,'solid',val=(.6 if 'stones' in t else .95) if rock else .9,sat=(.45 if 'boulder' in t or 'stones' in t else 1)*(.55 if DRY and rock else 1),char=CHAR*(.5 if rock else .93),snow=SNOW)

for c in ('deer','shrub_04','pine_roots','shrub_03','fir_sapling'):
    if c in D.collections:
        for o in list(D.collections[c].objects): D.objects.remove(o)
D.orphans_purge(do_recursive=True)
log('materiais; alfa em',sorted(AL))
# ---------- distribuição
def scatter(name,coll,pts,rotz,scl,idx,tilt=.12,sink=0.,seed=0,zfn=None):
    n=len(pts)
    if n==0: return
    r=np.random.default_rng(seed+99); z=(zfn or height)(pts[:,0],pts[:,1])-sink
    if SNOW and coll.startswith('rock'): pass
    me=D.meshes.new(name); me.vertices.add(n); me.vertices.foreach_set('co',np.c_[pts,z].astype(np.float32).ravel())
    a=me.attributes.new('rot','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',np.c_[(r.random(n)-.5)*2*tilt,(r.random(n)-.5)*2*tilt,rotz].astype(np.float32).ravel())
    a=me.attributes.new('scl','FLOAT','POINT'); a.data.foreach_set('value',scl.astype(np.float32)); a=me.attributes.new('idx','INT','POINT'); a.data.foreach_set('value',idx.astype(np.int32)); me.update()
    o=D.objects.new(name,me); sc.collection.objects.link(o)
    ng=D.node_groups.new('gn_'+name,'GeometryNodeTree'); ng.interface.new_socket('Geometry',in_out='INPUT',socket_type='NodeSocketGeometry'); ng.interface.new_socket('Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    N,L=ng.nodes,ng.links; gi=N.new('NodeGroupInput'); go=N.new('NodeGroupOutput'); iop=N.new('GeometryNodeInstanceOnPoints'); ci=N.new('GeometryNodeCollectionInfo'); ci.inputs[0].default_value=D.collections[coll]; ci.inputs['Separate Children'].default_value=True; ci.inputs['Reset Children'].default_value=True
    def at(nm,ty): 
        q=N.new('GeometryNodeInputNamedAttribute'); q.data_type=ty; q.inputs['Name'].default_value=nm; return q.outputs['Attribute']
    e=N.new('FunctionNodeEulerToRotation'); L.new(at('rot','FLOAT_VECTOR'),e.inputs[0]); L.new(gi.outputs[0],iop.inputs['Points']); L.new(ci.outputs[0],iop.inputs['Instance']); iop.inputs['Pick Instance'].default_value=True
    L.new(at('idx','INT'),iop.inputs['Instance Index']); L.new(e.outputs[0],iop.inputs['Rotation']); L.new(at('scl','FLOAT'),iop.inputs['Scale']); L.new(iop.outputs[0],go.inputs[0])
    md=o.modifiers.new('gn','NODES'); md.node_group=ng; return o
def field(n,seed,y0,y1,pw=1.,xpad=3,dmin=1.35):
    r=np.random.default_rng(seed); y=y0+(y1-y0)*r.random(n)**pw; hw=(y*.80+xpad); x=(r.random(n)*2-1)*hw; return np.c_[x,y],r
def pick(r,n,w): return r.choice(len(w),n,p=np.array(w,float)/np.sum(w))
HERO=[(5.6,14.5),(-9.2,19.),(-5.2,25.5),(10.5,24.)]
# grama
def grass(name,coll,n,seed,y0,y1,w,smin,smax,pw,share=1):
    p,r=field(n,seed,y0,y1,pw); d=stream(p[:,0],p[:,1]); nn=fbm(p[:,0]*.45,p[:,1]*.45,4,70)
    dens=gd*np.clip((d-1.25)/.5,0,1)*np.clip(.35+(nn-.38)*3.4,.10,1)
    if DRY: dens=np.maximum(dens,0)
    k=r.random(n)<dens; rz=r.random(n)*6.283; s=(smin+(smax-smin)*r.random(n))*gs*(.7+.7*nn); ix=pick(r,n,w)
    scatter(name,coll,p[k],rz[k],s[k],ix[k],.18,.01,seed)
    return k.sum()
q=0
q+=grass('g1','grass_medium_01',30000,1,1.6,14,[3,3,3,3,3,2,2,1,3,3,3,1,.4,.4],1.1,2.0,1.35)
q+=grass('g2','grass_medium_02',16000,2,1.8,20,[1,2,3,3,2],.9,1.6,1.3)
q+=grass('g3','grass_medium_01',42000,3,13,60,[4,4,4,3,2,1,1,0,2,2,1,0,0,0],2.2,3.8,1.4)
log('grama',q)
def plants(name,coll,n,seed,y0,y1,dens,smin,smax,w,pw=1.4,dl=1.5,dh=99,clump=0,tilt=.15):
    p,r=field(n,seed,y0,y1,pw); d=stream(p[:,0],p[:,1]); k=(d>dl)&(d<dh)&(r.random(n)<dens)
    if clump: k&=fbm(p[:,0]*clump,p[:,1]*clump,3,seed+200)>.53
    scatter(name,coll,p[k],(r.random(n)*6.283)[k],(smin+(smax-smin)*r.random(n))[k],pick(r,n,w)[k],tilt,.015,seed); return k.sum()
fd,fs=P['fern'][:2]; plants('fern','fern_02',650,11,2.6,30,fd,1.0*fs,1.9*fs,[1,2,2,1],1.2,1.35,99,.35)
fl=P['flower']
plants('f1','flower_heliophila',1300,12,2.2,26,fl*.75,.9,1.5,[1,2,3],1.3,1.6,99,.4); plants('f2','flower_empodium',3200,13,2,24,fl*.85,1.7,2.6,[1]*5,1.3,1.5,99,.5)
plants('f3','flower_gazania',3000,14,2,24,fl*.8,1.9,2.9,[.3,.5,1,1,1,2,2,2],1.3,1.6,99,.6); plants('f4','dandelion_01',900,15,2,14,min(1,fl+P['sprout']*.3),1.,1.7,[2,2,1,1,1],1.3,1.6)
plants('f5','celandine_01',1500,16,2,16,min(1,fl*.8+P['sprout']*.4),1.,1.9,[1]*5,1.3,1.3,3.2); 
sp=P['sprout']; plants('n1','nettle_plant',1500,17,1.8,14,sp*.7,1.1,2.4,[1,1,1,1,2,2],1.4,1.4); plants('n2','weed_plant_02',1300,18,1.8,12,sp*.7,1.,1.8,[1]*5,1.4,1.4); plants('n3','fir_sapling_medium',110,19,4.5,34,sp*.7,.06,.22,[1,1],1,1.8)
sd,ss=P['shrub']; plants('s1','shrub_02',90,20,9,45,sd,.7*ss,1.3*ss,[1,1,1,1],1,2.4,99,0,.05)
# pedras
def at_(name,coll,L_):
    a=np.array(L_,float); scatter(name,coll,a[:,:2],a[:,2],a[:,3],a[:,4],.06,0,7,lambda x,y:height(x,y)-a[:,5])
at_('r1','rock_moss_set_01',[(-4.6,6.3,.6,.62,0,.16),(1.7,8.6,2.1,.60,3,.18),(-5.6,11.6,1.2,.95,1,.25),(3.0,12.2,4.,.62,4,.15),(-2.8,15.5,.3,.75,2,.2),(2.4,19.5,2.,.8,5,.2),(-9.5,9.5,5.,1.1,3,.3),(8.8,10.5,3.3,.9,0,.2),(-6.8,28,1,1.2,1,.3),(1.2,30,2,1.1,4,.2)])
at_('r2','rock_moss_set_02',[(1.35,4.4,.3,.50,4,.10),(-1.2,3.55,2.6,.36,2,.05),(.95,6.2,1.1,.42,1,.04),(-3.9,8.9,.2,.62,3,.05),(-.9,10.9,2.2,.62,6,.05),(2.3,10.2,3.4,.7,0,.05),(-1.9,13.0,1.5,.55,5,.0),(1.9,15.2,.4,.6,2,.02),(-3.1,18.6,2,.7,4,.1),(-4.9,4.3,2.2,.48,0,.05),(4.3,7.2,1.2,.45,3,.05),(-6.5,14.5,1,.7,6,.1)])
at_('r3','boulder_01',[(-7.6,13.2,2,1.0,0,.2),(7.4,18.5,1,1.2,0,.25)])
p,r=field(2600,31,2,26,1.3); d=stream(p[:,0],p[:,1]); k=(d<1.75)&(d>.5); scatter('st','namaqualand_stones_01',p[k],(r.random(2600)*6.28)[k],(.45+r.random(2600)**4*1.9)[k],pick(r,2600,[1,2,2,2,2])[k],.25,.0,31)
at_('t1','dead_tree_trunk_02',[(-6.6,9.6,.5,1.05,0,.05)]); at_('t2','dead_tree_trunk',[(3.3,5.9,2.55,.95,0,-.03)]); at_('t3','tree_stump_01',[(-6.3,17.5,1,.8,0,.05),(6.9,9.2,2,.7,0,.05)])
plants('db','dry_branches_medium_01',160,41,2.5,20,.8 if STATE!='primavera' else .4,.7,1.3,[1,1,1],1.2,1.3,99,0,.3); plants('bk','bark_debris_01',140,42,2.5,14,.7,.6,1.1,[1]*4,1.2,1.4)
# árvores
at_('h1','island_tree_01',[(7.0,14.5,.9,1.75,0,.05),(15.5,33,2.6,2.0,0,.05),(-17.5,33,4,1.9,0,.05)])
at_('h2','island_tree_02',[(-11.0,20.5,.4,1.9,0,.05),(18.5,21,3.6,1.8,0,.05)])
at_('h3','tree_small_02',[(-13.5,27,.2,1.75,0,.05),(13.6,25.5,1.9,1.9,0,.05),(-14.5,15.5,2.2,1.6,0,.05)])
r=np.random.default_rng(5); n=5200; y=30+r.random(n)**1.2*240; x=(r.random(n)*2-1)*(y*.85+8); d=np.abs(x-np.interp(np.minimum(y,70),yy,SXs))
gap=7+np.clip(110-y,0,80)*.07+np.clip(y-60,0,60)*.12; dens=np.where(d<gap,np.where((y>85)&(fbm(x*.05,y*.05,3,91)>.52),.5,0),1)*np.where(y<65,.30,np.clip(1.05-(y-65)/420,.3,1)); k=(r.random(n)<dens)
zz=lambda x,y:np.where(y<69,height(x,y),mont(x,y)); s=.75+.55*r.random(n); near=y<48; ix=r.integers(0,1,n)
scatter('fA','fir_tree_01',np.c_[x,y][k&~near],(r.random(n)*6.28)[k&~near],s[k&~near],ix[k&~near],.04,.1,5,zz)
kk=k&near; scatter('fB','fir_sapling_medium',np.c_[x,y][kk],(r.random(n)*6.28)[kk],(s*1.15)[kk],r.integers(0,2,n)[kk],.04,.1,6,zz)
at_('fC','fir_tree_01',[(-17,30,1,1.05,0,.1),(-21,36,2,1.1,0,.1),(-13,39,.5,.95,0,.1),(20,32,1.5,1.0,0,.1),(25,40,2.2,1.1,0,.1),(16.5,43,3,.95,0,.1)])
log('arvores',k.sum())
# ---------- câmera e luz
cam=D.cameras.new('cam'); co=D.objects.new('cam',cam); sc.collection.objects.link(co); sc.camera=co; cam.lens=25; cam.clip_end=3000
CAMZ=1.75; co.location=(0,0,CAMZ); co.rotation_euler=(math.radians(90+1.6),0,math.radians(1.5))
SUNS=[(-122,15),(-88,36),(-45,54),(-8,50),(3,30),(5,11)]
vl=sc.view_layers[0]
def lg(n): vl.lightgroups.add(name=n); return n
for i,(az,el) in enumerate(SUNS):
    l=D.lights.new(f's{i}','SUN'); l.energy=3; l.angle=math.radians(1.6); o=D.objects.new(f's{i}',l); sc.collection.objects.link(o); a,e=math.radians(az),math.radians(el)
    dr=Vector((math.sin(a)*math.cos(e),math.cos(a)*math.cos(e),math.sin(e))); o.rotation_euler=dr.to_track_quat('Z','Y').to_euler(); o.lightgroup=lg(f's{i}')
w=D.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=1; w.lightgroup=lg('dome')
if STATE in ('seca','cinzas','chuva'):
    lg('fogo'); r=np.random.default_rng(8)
    if STATE=='chuva':   # relâmpago: luz lateral dura
        l=D.lights.new('raio','SUN'); l.energy=3; l.angle=.02; o=D.objects.new('raio',l); sc.collection.objects.link(o); o.rotation_euler=Vector((-.8,.55,.5)).to_track_quat('Z','Y').to_euler(); o.lightgroup='fogo'
    else:
        for i,(x,y,h,e) in enumerate([(-5.5,9,.7,260),(2.6,9.5,.6,220),(6.4,13,1.4,600),(-9,17,1.5,700),(-1,22,1.2,600),(9,22,1.6,900),(-15,30,2.5,2200),(4,33,2,1800),(18,34,2.5,2400),(3.4,4.6,.4,90),(-6.2,5.2,.5,140)]):
            l=D.lights.new(f'fg{i}','POINT'); l.energy=e*(.5 if STATE=='cinzas' else 1); l.shadow_soft_size=.35; o=D.objects.new(f'fg{i}',l); o.location=(x,y,height(np.array([x]),np.array([y]))[0]+h); sc.collection.objects.link(o); o.lightgroup='fogo'
# esconder biblioteca
used=set()
for c in sc.collection.children: vl.layer_collection.children[c.name].exclude=True
R=sc.render; R.engine='CYCLES'; R.resolution_x=1920; R.resolution_y=1080; R.resolution_percentage=int(100*RES); R.film_transparent=True
C=sc.cycles; C.device='CPU'; C.samples=SPP; C.use_adaptive_sampling=False; C.use_denoising=False; C.max_bounces=int(arg('mb','4')); C.diffuse_bounces=2; C.glossy_bounces=2; C.transmission_bounces=3; C.transparent_max_bounces=12; C.sample_clamp_indirect=3; C.sample_clamp_direct=0; C.caustics_reflective=False; C.caustics_refractive=False; C.use_light_tree=bool(arg('lt'))
C.debug_use_spatial_splits=False
try: R.use_simplify=True; C.texture_limit_render='1024'
except Exception: pass
vl.cycles.denoising_store_passes=True; vl.use_pass_z=True; vl.use_pass_position=True; vl.use_pass_normal=False; vl.use_pass_object_index=False; vl.use_pass_material_index=True
for m in D.materials:
    m.pass_index=1 if any(q in m.name for q in ('leaves','twig','grass','fern','flower','shrub','plant','dandelion','celandine','sapling')) else (2 if m.name=='agua' else 3)
im=R.image_settings
try: im.media_type='MULTI_LAYER_IMAGE'
except Exception: pass
im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='16'; im.exr_codec='ZIP'; R.filepath=OUT; os.makedirs(os.path.dirname(OUT),exist_ok=True)
b=arg('border')
if b:
    R.use_border=True; R.use_crop_to_border=True; R.border_min_x,R.border_max_x,R.border_min_y,R.border_max_y=map(float,b.split(','))
if arg('blend'): bpy.ops.wm.save_as_mainfile(filepath=arg('blend'),compress=True); log('salvo')
if arg('ovr'):
    m=D.materials.new('ov'); m.use_nodes=True; vl.material_override=m
if arg('nopass'): vl.cycles.denoising_store_passes=False; vl.use_pass_position=False; vl.use_pass_material_index=False
if arg('onelight'):
    for o in list(D.objects):
        if o.type=='LIGHT' and o.name!='s3': D.objects.remove(o)
if SPP>0: log('render'); bpy.ops.render.render(write_still=True); log('fim')
