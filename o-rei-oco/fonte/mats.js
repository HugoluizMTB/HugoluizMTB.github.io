// One shader for each kind of thing in the world. SHADE: the version that only casts shade.
import {COMMON} from './glsl.js';
const V=/*glsl*/`${COMMON}
uniform mat4 VP;in vec3 position;in vec3 normal;
#ifdef SHADE
#define OUT(p) gl_Position=VP*vec4(p,1.)
#else
#define OUT(p) gl_Position=VP*vec4(p,1.);vP=p
#endif
out vec3 vP;out vec3 vN;out vec4 vA;out vec2 vU;
vec2 gust(vec2 p){float g=smoothstep(.42,.80,vn(p*vec2(.045,.07)-T*vec2(.42,.30)*wind)*.7+vn(p*.21-T*vec2(1.1,.7))*.3);return normalize(vec2(.8,.6))*(g*(.75+.12*sin(T*7.+p.x+p.y))+.10*sin(T*2.1+p.x*.7+p.y*.5))*wind;}
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
`;
const F=/*glsl*/`${COMMON}
in vec3 vP;in vec3 vN;in vec4 vA;in vec2 vU;layout(location=0) out vec4 O;
#ifdef SHADE
#define SH return;
#endif
vec3 bumpT(sampler2D t,vec2 u,vec3 N,vec3 P,float k){vec3 m=texture(t,u).xyz*2.-1.;m.xy*=k;vec3 a=dFdx(P),b=dFdy(P);vec2 x=dFdx(u),y=dFdy(u);vec3 p=cross(b,N),q=cross(N,a);vec3 X=p*x.x+q*y.x,Y=p*x.y+q*y.y;float s=inversesqrt(max(max(dot(X,X),dot(Y,Y)),1e-20));return normalize(X*s*m.x+Y*s*m.y+N*max(m.z,.2));}
`;
const TRI=/*glsl*/`uniform sampler2D rC,rN,gC,gN,dC,dN;
vec3 triC(sampler2D t,vec3 q,vec3 w){return texture(t,q.zy).rgb*w.x+texture(t,q.xz).rgb*w.y+texture(t,q.xy).rgb*w.z;}
vec3 triN(sampler2D t,vec3 q,vec3 w,vec3 N,float k){vec3 a=texture(t,q.zy).xyz*2.-1.,b=texture(t,q.xz).xyz*2.-1.,c=texture(t,q.xy).xyz*2.-1.;vec3 h=w.x*vec3(0.,a.y,a.x)+w.y*vec3(b.x,0.,b.y)+w.z*vec3(c.x,c.y,0.);return normalize(N+(h-N*dot(h,N))*k);}
vec3 wT(vec3 N){vec3 w=pow(abs(N),vec3(5.));return w/(w.x+w.y+w.z);}
`;
export const SH={};
// ---------- the ground
SH.land={v:V+`in vec4 o;void main(){vec2 p=o.xy+position.xz*o.z;float h=H(p);OUT(vec3(p.x,h-position.y*o.z*.06,p.y));vN=normal;vA=o;vU=p;}`,
f:F+TRI+`void main(){vec3 P=vP,V=normalize(camP-P);float d=distance(camP,P),j=ign(gl_FragCoord.xy);vec2 p=P.xz;vec3 G=landN(p),N=G;vec4 I=texture(infT,wuv(p)),C=texture(covT,wuv(p));
 float n1=fb(p*.35),n2=fb(p*1.7+9.),n3=vn(p*.05);float steep=1.-G.y;float near=1.-smoothstep(12.,60.,d);
 float rk=smoothstep(.20,.34,steep+(n1-.45)*.22+(n2-.45)*.07);rk=max(rk,smoothstep(215.,265.,P.y+60.*(n1-.5))*.65);
 float path=smoothstep(.30,.72,I.a+(n2-.45)*.75);float shore=smoothstep(2.1,.5,P.y+(n1-.5)*1.4);float dirt=max(path,shore)*(1.-rk);
 // grass country: the scan gives it light and dark, the colour is that of the blades that stand here
 vec3 gt=texture(gC,p/2.6).rgb*.55+texture(gC,mat2(.8,.6,-.6,.8)*p/7.3).rgb*.45;vec3 gc=grassC(p,.45);float far=smoothstep(25.,120.,d);
 vec3 alb=mix(mix(gt*vec3(.95,.86,.70),gc,.45),gc,far)*mix(1.,lum(gt)/.17,.55*(1.-far*.4));
 // under trees: brown litter
 alb=mix(alb,vec3(.115,.072,.036)*(.6+lum(gt)*3.),smoothstep(.25,.75,C.r+(n2-.5)*.5)*.80*(1.-rk));
 vec3 dt=texture(dC,p/2.1).rgb;alb=mix(alb,dt*mix(vec3(.62,.50,.38),vec3(.80,.68,.54),n1)*mix(1.,.42,shore*smoothstep(.55,.05,P.y)),dirt);
 vec3 w=wT(G);if(rk>.01){vec3 q=P/5.3;vec3 rc=triC(rC,q,w)*.55+triC(rC,q*.23+.3,w)*.55;float st=vn(vec2(dot(p,vec2(.05,.03)),P.y*.35));rc*=mix(vec3(1.),mix(vec3(1.10,.96,.80),vec3(.74,.73,.76),n3),.7)*(.72+.5*st);rc=mix(rc,vec3(.17,.155,.07)*(.6+n2),smoothstep(.60,.80,G.y+(n2-.5)*.4)*.55);alb=mix(alb,rc,rk);N=normalize(mix(N,triN(rN,q,w,G,1.15),rk));N=normalize(mix(N,triN(rN,q*.23+.3,w,N,.8),rk));}
 if(d<90.){vec3 a=texture(gN,p/2.6).xyz*2.-1.,b=texture(dN,p/2.1).xyz*2.-1.;vec2 k=mix(a.xy*.8,b.xy*1.15,dirt)*(1.-rk)*(1.-smoothstep(40.,90.,d));N=normalize(N+vec3(k.x,0.,k.y));}
 float v=sunVis(P,G,j);float body=1.;vec2 wh=P.xz-who.xz;body=1.-.55*exp(-dot(wh,wh)/.10)*smoothstep(.6,.0,abs(P.y-who.y));
 float ao=I.b*mix(1.,.55,C.g*near)*body;vec3 am=alb*ambient(N,ao);float wet=shore*smoothstep(.6,.0,P.y);float ro=mix(.92,.35,wet);
 vec3 c=alb/PI*sunC*sat(dot(N,sunD))*v+spec(N,V,sunD,ro,vec3(.03))*sunC*v*.6+alb*fireL(P,N)+am;c+=envS(N,V,ro,vec3(.03))*wet*ao;O=done(c,am,P);}`};
// ---------- grass: tiles of blades that follow the camera. each blade asks the land what may stand here
SH.grass={v:V+`in vec4 o;in vec4 b;in vec2 s;void main(){vec2 c=o.xy+b.xy*o.z;float r=h21(floor(c*13.)+b.z*7.);vec2 uv=wuv(c);vec4 C=texture(covT,uv);float d=distance(camP.xz,c);
 float dens=C.g*smoothstep(o.w*1.0,o.w*.72,d);float k=step(b.z,dens*1.15);if(k<.5){gl_Position=vec4(2.,2.,2.,1.);return;}
 float y=H(c);float cl=vn(c*.55);float tall=mix(.30,.92,cl*cl+.25*b.w)*(.65+.6*b.w)*(.55+.45*C.g);tall*=smoothstep(o.w,o.w*.6,d)*.5+.5;
 float t=s.y;float a=b.w*6.283+cl*2.;vec2 f=vec2(cos(a),sin(a));vec2 g=gust(c);vec2 away=c-who.xz;float da=length(away);float push=(1.-smoothstep(.15,.75,da))*smoothstep(1.2,.2,abs(y-who.y));
 vec2 bend=f*(.16+.30*b.z)+g*.55+normalize(away+1e-3)*push*1.7;float bl=length(bend);float hh=tall*t*(1.-.32*min(bl*bl,1.8)*t);vec3 P=vec3(c.x,y-.02,c.y)+vec3(bend.x,0.,bend.y)*tall*t*t;P.y+=max(hh,.02);
 vec3 E=normalize(camP-P);vec3 sd=normalize(cross(vec3(0.,1.,0.),E));vec2 w0=vec2(-f.y,f.x);vec3 side=normalize(mix(vec3(w0.x,0.,w0.y),sd*sign(dot(sd.xz,w0)+1e-4),.65));
 float wd=(.0065+.0055*b.w)*(1.+.045*d)*(1.-t*t*.92);P+=side*s.x*wd;OUT(P);
 vec3 nn=normalize(vec3(-bend.x,.9,-bend.y)+side*s.x*.55);vN=normalize(mix(nn,landN(c),smoothstep(10.,60.,d)*.7+.15));
 // one look at each shade map a blade is enough
 vec4 I=texture(infT,uv);float v=smoothstep(.12,.82,I.r);vec4 q=shM1*vec4(P+sunD*.4,1.);vec3 u=q.xyz*.5+.5;float m=max(abs(q.x),abs(q.y)),z=m<.97?step(u.z-.0008,textureLod(sh1,u.xy+(vec2(h21(c),h21(c+3.))-.5)*.004,0.).r):I.g;q=shM0*vec4(P+sunD*.05,1.);u=q.xyz*.5+.5;m=max(abs(q.x),abs(q.y));if(m<.97)z*=step(u.z-.001,textureLod(sh0,u.xy+(vec2(h21(c+1.),h21(c+5.))-.5)*.004,0.).r);
 vA=vec4(t,b.w,v*z,I.b);vU=vec2(cl,C.r);}`,
f:F+`void main(){vec3 V=normalize(camP-vP);vec3 N=normalize(vN);float t=vA.x;vec3 alb=grassC(vP.xz,vA.y);alb=mix(alb*vec3(.52,.50,.42),alb*1.12,smoothstep(0.,.8,t));alb=mix(alb,vec3(.40,.32,.16),step(.86,vA.y)*smoothstep(.4,1.,t)*.7);
 float ao=mix(.30,1.,smoothstep(0.,.75,t))*vA.w;float v=vA.z;float nl=dot(N,sunD);float bk=pow(sat(dot(-V,sunD)),4.);
 vec3 tr=alb*vec3(1.15,1.08,.45);vec3 am=alb*ambient(N,ao);vec3 c=(alb*sat(nl*.75+.25)+tr*(sat(-nl)*.5+bk*1.5)*smoothstep(0.,.5,t))/PI*sunC*v*mix(.45,1.,t)+am+alb*fireL(vP,N);c+=spec(N,V,sunD,.45,vec3(.03))*sunC*v*.12*t;O=done(c,am,vP);}`};
// ---------- trees. t: how loose this point hangs, k 0 bark, 1 leaves
const TREE_V=V+`in vec2 uv;in vec4 i0;in vec4 i1;in vec4 a;void main(){vec3 q=position*i0.w;mat2 R=ro(i1.x);vec2 g=gust(i0.xz);float h=max(q.y,0.);q.xz=R*q.xz;q.xz+=(g*.0011*h*h+vec2(i1.z)*h);
 float f=a.x;q+=f*vec3(sin(T*2.7+q.x*1.3+i0.x),sin(T*3.3+q.z*1.7+i0.z)*.7,cos(T*2.3+q.y*1.1))*(.018+.05*length(g));
 vec3 P=q+i0.xyz;OUT(P);vec3 n=normal;n.xz=R*n.xz;vN=n;vA=vec4(a.y,a.z,i1.y,i1.w);vU=uv;}`;
SH.bark={v:TREE_V,f:F+`uniform sampler2D bC,bN;void main(){
#ifdef SHADE
O=vec4(0.);return;
#else
 float j=ign(gl_FragCoord.xy);if(vA.w<j)discard;vec3 V=normalize(camP-vP);vec3 G=normalize(vN);vec3 N=bumpT(bN,vU,G,vP,1.3);float asp=step(1.5,vA.x)*step(vA.x,2.5);vec3 alb=texture(bC,vU).rgb;alb=mix(alb*vec3(.80,.76,.70),vec3(.52,.50,.45)*(.35+lum(alb)*2.6),asp);
 float moss=smoothstep(.45,.8,fb(vP.xy*3.+vP.z*2.)+.25*sat(-dot(G,sunD))-.12*(vP.y-H(vP.xz)))*.7;alb=mix(alb,vec3(.075,.090,.022),moss);float v=sunVis(vP,G,j);float ao=skyVis(vP.xz)*.5+.35;vec3 am=alb*ambient(N,ao);O=done(alb/PI*sunC*sat(dot(N,sunD))*v+am+alb*fireL(vP,N),am,vP);
#endif
}`};
SH.leaf={v:TREE_V,f:F+`uniform sampler2D lC,lA;void main(){vec2 q=vec2(mod(vA.x,2.),floor(vA.x*.5));vec2 u=(clamp(vU,.004,.996)+vec2(q.x,1.-q.y))*.5;vec2 gx=dFdx(vU)*.5,gy=dFdy(vU)*.5;float a=textureGrad(lA,u,gx*.6,gy*.6).r;
#ifdef SHADE
 if(a<.35)discard;O=vec4(0.);return;
#else
 float j=ign(gl_FragCoord.xy);float mip=sat(.5*log2(max(dot(gx,gx),dot(gy,gy))*1048576.)*.35);if(a*(1.+.35*mip)<mix(.42,.25+.4*j,mip)||vA.w<j)discard;
 vec3 V=normalize(camP-vP);vec3 N=normalize(vN);vec3 cn=normalize(cross(dFdx(vP),dFdy(vP)));cn*=sign(dot(cn,V));N=normalize(N+cn*.45);vec3 alb=textureGrad(lC,u,gx,gy).rgb;float l=lum(alb);alb=mix(alb,vec3(l),.22);
 float tt=vA.z;vec3 tint=vA.x>2.5?mix(vec3(.62,.72,.55),vec3(.86,.86,.58),tt):vA.x>1.5?mix(vec3(1.05,.88,.62),vec3(1.05,.70,.42),tt):mix(vec3(.80,.84,.55),vec3(1.30,.95,.42),tt*tt);alb*=tint*.85;
 float dep=vA.y;float ao=mix(.28,1.,dep)*(.45+.55*skyVis(vP.xz));float v=sunVis(vP,N,j);float nl=dot(N,sunD),bk=pow(sat(dot(-V,sunD)),3.);vec3 am=alb*ambient(N,ao);
 vec3 c=(alb*sat(nl*.8+.2)+alb*vec3(1.35,1.18,.40)*(sat(-nl*.7+.3)*.45+bk*1.25))/PI*sunC*v*mix(.45,1.,dep)+am+alb*fireL(vP,N)*.6;c+=spec(N,V,sunD,.5,vec3(.04))*sunC*v*.10;O=done(c,am,vP);
#endif
}`};
// what a tree looks like from eight sides, kept as pictures
SH.bake={v:`precision highp float;in vec3 position;in vec3 normal;in vec2 uv;in vec4 a;uniform mat4 M;uniform float leaf;out vec3 vN;out vec4 vA;out vec2 vU;void main(){gl_Position=M*vec4(position,1.);vN=normal;vA=a;vU=uv;}`,
f:`precision highp float;in vec3 vN;in vec4 vA;in vec2 vU;uniform sampler2D lC,lA,bC;uniform float leaf;layout(location=0) out vec4 O;layout(location=1) out vec4 O2;void main(){vec3 c;if(leaf>.5){vec2 q=vec2(mod(vA.y,2.),floor(vA.y*.5));vec2 u=(clamp(vU,.004,.996)+vec2(q.x,1.-q.y))*.5;if(textureLod(lA,u,1.).r<.35)discard;c=textureLod(lC,u,1.).rgb;}else c=texture(bC,vU).rgb*(vA.y>1.5&&vA.y<2.5?1.8:.8);O=vec4(sqrt(c),1.);O2=vec4(normalize(vN)*.5+.5,leaf>.5?vA.z:.25);}`};
SH.far={v:V+`in vec4 i0;in vec4 i1;uniform vec4 size[8];uniform float cut;flat out vec2 cel;void main(){int k=int(i1.w+.5);vec4 z=size[k];vec3 c=i0.xyz;vec2 e=camP.xz-c.xz;float d=length(e);if(d<cut-8.){gl_Position=vec4(2.,2.,2.,1.);return;}e/=d;vec2 s=vec2(e.y,-e.x);float a=atan(e.x,e.y)+i1.x;float n=a/6.2831853*8.+(h21(i0.xz)-.5)*.6;cel=vec2(mod(floor(n+.5)+16.,8.),float(k));
 vec3 P=c+vec3(s.x,0.,s.y)*position.x*z.x*i0.w+vec3(0.,(position.y*z.y+z.z)*i0.w,0.);P.xz+=i1.z*position.y*z.y*i0.w*.8;OUT(P);vN=vec3(e.x,0.,e.y);vA=vec4(position.y,i1.x,i1.y,float(k));vU=position.xy*vec2(.5,1.)+vec2(.5,0.);}`,
f:F+`uniform sampler2D iC,iN;uniform float cut;flat in vec2 cel;void main(){float j=ign(gl_FragCoord.xy);float d=distance(camP,vP);if(smoothstep(cut-8.,cut,distance(camP.xz,vP.xz))<=j)discard;vec2 u=(cel+clamp(vU,.004,.996))/8.;vec2 gx=dFdx(vU)/8.,gy=dFdy(vU)/8.;vec4 t=textureGrad(iC,u,gx,gy);float mip=max(0.,.5*log2(max(dot(gx,gx),dot(gy,gy))*4194304.));if(min(t.a*(1.+.35*mip),1.)<.18+.55*j)discard;
 vec4 m=textureGrad(iN,u,gx,gy);vec3 c0=t.rgb/max(t.a,.05);vec3 alb=c0*c0;float l=lum(alb);alb=mix(alb,vec3(l),.22);vec3 n=normalize(m.rgb/max(t.a,.05)*2.-1.);float c_=cos(vA.y),s_=sin(vA.y);n.xz=mat2(c_,-s_,s_,c_)*n.xz;vec3 V=normalize(camP-vP);vec3 N=normalize(n+V*.15);
 float tt=vA.z,sp=floor(vA.w*.5);vec3 tint=sp>2.5?mix(vec3(.62,.72,.55),vec3(.86,.86,.58),tt):sp>1.5?mix(vec3(1.05,.88,.62),vec3(1.05,.70,.42),tt):mix(vec3(.80,.84,.55),vec3(1.30,.95,.42),tt*tt);alb*=tint*.85;
 float dep=m.a/max(t.a,.05);vec4 I=texture(infT,wuv(vP.xz));float v=smoothstep(.12,.82,I.r+sat((vP.y-H(vP.xz))*.02))*mix(min(I.g*1.6,1.),1.,smoothstep(.15,.7,vA.x));float nl=dot(N,sunD),bk=pow(sat(dot(-V,sunD)),3.);float ao=mix(.28,1.,dep)*(.4+.6*I.b)*mix(.5,1.,smoothstep(0.,.5,vA.x));vec3 am=alb*ambient(N,ao);
 vec3 c=(alb*sat(nl*.8+.2)+alb*vec3(1.35,1.18,.40)*(sat(-nl*.7+.3)*.35+bk*.55))/PI*sunC*v*mix(.45,1.,dep)+am;O=done(c,am,vP);}`};
// ---------- stones, and what hands once built of stone
SH.rock={v:V+`in vec4 i0;in vec4 i1;void main(){vec3 q=position*i0.w*vec3(1.,.72+.4*i1.y,1.);mat2 R=ro(i1.x);q.xz=R*q.xz;vec3 P=q+i0.xyz;OUT(P);vec3 n=normal;n.xz=R*n.xz;vN=n;vA=vec4(i1.y,i0.w,position.y,i1.w);vU=i1.xy;}`,
f:F+TRI+`void main(){
#ifdef SHADE
O=vec4(0.);return;
#else
 float j=ign(gl_FragCoord.xy);if(vA.w<j)discard;vec3 V=normalize(camP-vP),G=normalize(vN),w=wT(G);vec3 q=vP/2.4+vU.x;vec3 N=triN(rN,q,w,G,1.);vec3 alb=triC(rC,q,w)*mix(vec3(1.05,.95,.82),vec3(.80,.79,.80),vA.x);float n=fb(vP.xz*2.1+vP.y*1.3);float gy=vP.y-H(vP.xz);
 alb=mix(alb,vec3(.100,.105,.030)*(.6+n),smoothstep(.45,.80,G.y*.8+n*.55-.12)*.75);alb*=mix(.55,1.,smoothstep(0.,.35,gy));float v=sunVis(vP,G,j);float ao=skyVis(vP.xz)*mix(.4,1.,smoothstep(0.,.5,gy))*(.6+.4*sat(G.y+.6));vec3 am=alb*ambient(N,ao);O=done(alb/PI*sunC*sat(dot(N,sunD))*v+spec(N,V,sunD,.7,vec3(.035))*sunC*v+am+alb*fireL(vP,N),am,vP);
#endif
}`};
SH.ruin={v:V+`in vec4 a;void main(){OUT(position);vN=normal;vA=a;vU=position.xz;}`,
f:F+TRI+`void main(){
#ifdef SHADE
O=vec4(0.);return;
#else
 float j=ign(gl_FragCoord.xy);vec3 V=normalize(camP-vP),G=normalize(vN),w=wT(G);vec3 q=vP/3.1+vA.x*17.;vec3 N=triN(rN,q,w,G,.75);vec3 rc=triC(rC,q,w);vec3 alb=mix(vec3(lum(rc)),rc,.4)*mix(vec3(1.42,1.24,.98),vec3(1.02,.98,.92),vA.x)*(.78+.35*vA.y);float n=fb(vP.xz*1.7+vP.y*1.1);float gy=vP.y-H(vP.xz);
 float st=smoothstep(.52,.75,vn(vec2(dot(vP.xz,vec2(1.7,1.3)),vP.y*.4)));alb*=mix(1.,.55,st*(1.-abs(G.y)));alb=mix(alb,vec3(.120,.130,.040)*(.6+n),smoothstep(.62,.95,G.y*.38+n*.8+.25*smoothstep(1.2,0.,gy)-.10)*.85);alb*=mix(.5,1.,max(smoothstep(0.,.5,gy),smoothstep(.5,.9,G.y)));
 float v=sunVis(vP,G,j);float ao=skyVis(vP.xz)*.85*mix(.45,1.,max(smoothstep(0.,.7,gy),smoothstep(.5,.9,G.y)))*(.6+.4*sat(G.y+.6));vec3 am=alb*ambient(N,ao);O=done(alb/PI*sunC*sat(dot(N,sunD))*v+spec(N,V,sunD,.72,vec3(.035))*sunC*v+am+alb*fireL(vP,N),am,vP);
#endif
}`};
// ---------- bodies
const SK=`uniform vec4 bones[159];vec3 bp(int b,vec4 p){return vec3(dot(bones[b*3],p),dot(bones[b*3+1],p),dot(bones[b*3+2],p));}`;
SH.body={v:V+SK+`in vec2 uv;in vec4 si;in vec4 sw;void main(){vec3 p=vec3(0.),n=vec3(0.);for(int k=0;k<4;k++){float w=sw[k];if(w<=0.)continue;int b=int(si[k]+.5);p+=w*bp(b,vec4(position,1.));n+=w*bp(b,vec4(normal,0.));}OUT(p);vN=n;vA=vec4(position,0.);vU=vec2(uv.x,uv.y);}`,
f:F+`uniform sampler2D cC,cN;uniform vec4 look;uniform vec3 tint;uniform float flash,fade;void main(){
#ifdef SHADE
O=vec4(0.);return;
#else
 float j=ign(gl_FragCoord.xy);if(fade>j)discard;vec3 V=normalize(camP-vP),G=normalize(vN);if(!gl_FrontFacing)G=-G;vec3 N=bumpT(cN,vU,G,vP,1.15);vec3 alb=texture(cC,vU).rgb;bool head=look.x>.5;float cloth=1.;vec2 u=vec2(vU.x,1.-vU.y);bool skin=head||(u.y>.83&&(u.x<.235||u.x>.765));vec3 r=vA.xyz;
 if(!skin){alb*=tint;float wv=sin((r.x+r.z)*2400.)*sin(r.y*2400.)*smoothstep(3.5,1.2,distance(camP,vP));alb*=1.+.18*wv;alb*=.72+.55*fb(r.xy*vec2(9.,7.)+r.z*8.);alb=mix(alb,vec3(.16,.125,.085),smoothstep(.55,.0,r.y)*.55*fb(r.xz*31.+r.y*19.)*1.4);}
 else{if(head&&r.y<1.56&&lum(alb)>.30)alb=vec3(.10,.065,.04);alb=mix(alb,vec3(lum(alb))*vec3(1.25,.98,.80),.38)*1.35*look.y;}
 float lea=0.;if(!skin&&look.w>.5){float ax=abs(r.x);float cu=smoothstep(.215,.200,ax+.25*max(r.y-1.40,0.))*smoothstep(1.005,1.02,r.y)*smoothstep(1.475,1.455,r.y);float br=smoothstep(.435,.445,ax)*smoothstep(.560,.550,ax)*step(r.y,1.3)*step(1.,r.y);float y=r.y*15.5+(br>.5?ax*9.:0.);float f=fract(y),px=distance(camP,vP)*.012;float gr=smoothstep(.0,.10+px,f)*smoothstep(1.,.93-px,f);lea=max(cu,br);float g=fb(r.xy*vec2(23.,31.)+r.z*17.);vec3 L=vec3(.135,.070,.034)*(.55+.9*g)*mix(.35,1.,gr);float lace=smoothstep(.014,.010,abs(abs(r.x)-.026*sin(r.y*95.)))*step(.02,r.z)*cu;L=mix(L,vec3(.30,.22,.12),lace);float ri=length(vec2(fract(r.x*17.+.5)-.5,(f-.5)*1.1)*vec2(1.,1.));L=mix(L,vec3(.32,.26,.16),smoothstep(.13,.08,ri)*cu*step(.05,ax));alb=mix(alb,L*mix(vec3(1.),tint*1.2,.5),lea);N=normalize(N+vec3(0.,(1.-smoothstep(.0,.22,f))*.9-(smoothstep(.8,1.,f))*.5,0.)*lea);}
 float eye=0.;if(head&&look.z>0.){vec2 e=vec2(abs(r.x)-.032,r.y-1.686);eye=smoothstep(.013,.004,length(e))*step(.05,r.z);alb*=.10;}
 float v=sunVis(vP,G,j);float ag=pow(sat(dot(-V,sunD)*1.1),2.);float ao=mix(.55,1.,skyVis(vP.xz))*mix(.55,1.,smoothstep(.0,.9,r.y))*(head?.8:1.)*(1.35+1.5*ag);float nl=dot(N,sunD),nv=sat(dot(N,V));vec3 am=alb*ambient(N,ao);
 vec3 dif=skin?clamp((vec3(nl)+vec3(.22,.09,.05))/vec3(1.22,1.09,1.05),0.,1.):vec3(sat(nl*.92+.08));vec3 c=alb/PI*sunC*dif*v+spec(N,V,sunD,skin?.5:mix(.82,.46,lea),vec3(.03+.02*lea))*sunC*v*.8+am+alb*fireL(vP,N);
 // against the sun the nap of the cloth lights up along the outline
 float bk=pow(sat(.5-.5*dot(V,sunD)),2.);c+=(skin?vec3(.10,.05,.03):vec3(.075,.062,.044))*sunC*pow(1.-nv,3.)*sat(nl*.7+.35)*bk*v*1.6;c+=sky(N,6.)*pow(1.-nv,4.)*.05*ao;
 c+=eye*look.z*vec3(9.,2.0,.35);c=mix(c,vec3(2.6,.5,.2),flash*.5);O=done(c,am,vP);if(fade>j-.12)O.rgb+=vec3(3.,.9,.2)*step(.01,fade);
#endif
}`};
// things carried: metal, leather, wood. a: kind, wear
SH.gear={v:V+`uniform mat4 M;in vec4 a;void main(){vec4 p=M*vec4(position,1.);OUT(p.xyz);vN=mat3(M)*normal;vA=a;vU=position.xy;}`,
f:F+`uniform float flash,fade,hot;void main(){
#ifdef SHADE
O=vec4(0.);return;
#else
 float j=ign(gl_FragCoord.xy);if(fade>j)discard;vec3 V=normalize(camP-vP),N=normalize(vN);if(!gl_FrontFacing)N=-N;float n=fb(vU*vec2(31.,17.)),n2=vn(vU*vec2(260.,30.));vec3 alb,f0;float r;if(vA.x<.5){alb=vec3(.02);f0=mix(vec3(.40,.385,.36),vec3(.15,.09,.055),smoothstep(.52,.78,n+vA.y*.35-.12));r=.36+.30*n+.10*n2;}else if(vA.x<1.5){alb=vec3(.085,.046,.024)*(.6+n);f0=vec3(.04);r=.6;}else if(vA.x<2.5){alb=vec3(.02);f0=vec3(.62,.44,.17)*(.6+.5*n);r=.34+.2*n;}else{alb=vec3(.12,.075,.04)*(.6+n);f0=vec3(.035);r=.8;}
 N=normalize(N+(vec3(n,n2,vn(vU*90.))-.5)*.10);float v=sunVis(vP,N,j);float ao=mix(.5,1.,skyVis(vP.xz));vec3 am=alb*ambient(N,ao);vec3 c=alb/PI*sunC*sat(dot(N,sunD))*v+spec(N,V,sunD,r,f0)*sunC*v+am+mix(vec3(lum(envS(N,V,max(r,.62),f0))),envS(N,V,max(r,.62),f0),.35)*vec3(1.05,1.,.92)*ao*.8+(alb+f0*.5)*fireL(vP,N);c+=hot*vec3(.95,.20,.03)*(1.-vA.x)*step(vA.x,.5);c=mix(c,vec3(2.6,.5,.2),flash*.4);O=done(c,am,vP);
#endif
}`};
SH.cape={v:V+`in vec2 uv;void main(){OUT(position);vN=normal;vU=uv;vA=vec4(0.);}`,
f:F+`uniform vec3 tint;uniform float fade;void main(){
#ifdef SHADE
O=vec4(0.);return;
#else
 float j=ign(gl_FragCoord.xy);if(fade>j)discard;float hem=vU.y+.035*vn(vec2(vU.x*17.,3.))+.03*vn(vec2(vU.x*51.,7.));if(hem>1.)discard;vec3 V=normalize(camP-vP),N=normalize(vN);if(!gl_FrontFacing)N=-N;float px=distance(camP,vP);float wv=sin(vU.x*900.)*sin(vU.y*1300.)*smoothstep(4.,1.5,px);vec3 alb=tint*(.70+.6*fb(vU*vec2(9.,14.)))*(1.+.22*wv);alb=mix(alb,vec3(.15,.115,.08),smoothstep(.55,1.,vU.y+.3*(fb(vU*13.)-.5))*.6);alb*=1.-.4*smoothstep(.012,.0,abs(vU.y-.94));
 float v=sunVis(vP,N,j);float nl=dot(N,sunD),nv=sat(dot(N,V));float bk=pow(sat(.5-.5*dot(V,sunD)),2.);float ao=mix(.55,1.,skyVis(vP.xz))*(gl_FrontFacing?1.:.5)*(1.3+1.4*pow(sat(dot(-V,sunD)*1.1),2.));vec3 am=alb*ambient(N,ao);
 vec3 c=alb/PI*sunC*(sat(nl)+sat(-nl)*.45*vec3(1.2,.8,.5))*v+am+alb*fireL(vP,N)+vec3(.07,.055,.04)*sunC*pow(1.-nv,3.)*sat(nl*.7+.35)*bk*v;O=done(c,am,vP);
#endif
}`};
// ---------- the lake. what it mirrors is found by walking over the land's own heights
SH.water={v:V+`void main(){vec3 P=vec3(position.x+camP.x,0.,position.z+camP.z);OUT(P);vN=vec3(0.,1.,0.);vA=vec4(0.);vU=P.xz;}`,
f:F+`vec2 wv(vec2 p,float t){vec2 e=vec2(.35,0.);float a=vn(p+t),b=vn(p+e+t),c=vn(p+e.yx+t);return vec2(a-b,a-c)/.35;}
void main(){vec3 P=vP;vec2 p=P.xz;float inside=step(max(abs(p.x),abs(p.y)),1195.);float dp=inside>.5?-H(p):30.;if(dp<-.03)discard;vec3 V=normalize(camP-P);float d=distance(camP,P);float j=ign(gl_FragCoord.xy);
 float g=.45+.75*smoothstep(.3,.7,vn(p*.012+T*.02));vec2 s=wv(p*.33+vec2(T*.32,T*.12),0.)*.030+wv(mat2(.8,.6,-.6,.8)*p*.9-vec2(T*.5,0.),0.)*.034*smoothstep(260.,60.,d)+wv(p*3.1+vec2(T*.9,-T*.7),0.)*.040*smoothstep(60.,10.,d);s*=g*smoothstep(0.,1.2,dp+.15);
 vec2 wh=p-who.xz;float wr=length(wh);if(who.y<.25&&wr<5.)s+=normalize(wh)*sin(wr*9.-T*9.)*.10*exp(-wr*.9);
 vec3 N=normalize(vec3(s.x,1.,s.y));float rough=mix(.05,.20,smoothstep(20.,500.,d));vec3 R=reflect(-V,N);R.y=abs(R.y)+.012;R=normalize(R);
 vec3 rf=sky(R,1.5);float t=2.+j*3.;for(int i=0;i<30;i++){vec3 q=P+R*t;if(q.y>430.||max(abs(q.x),abs(q.z))>1195.)break;float h=H(q.xz);vec4 C=texture(covT,wuv(q.xz));float hh=h+C.r*11.;if(q.y<hh&&h>-.2){vec3 G=landN(q.xz);vec4 I=texture(infT,wuv(q.xz));vec3 a=mix(grassC(q.xz,.4),vec3(.055,.060,.026),smoothstep(.15,.5,C.r));a=mix(a,vec3(.26,.23,.20),smoothstep(.2,.4,1.-G.y));vec3 c=a/PI*sunC*sat(dot(G,sunD))*smoothstep(.12,.82,I.r)+a*ambient(G,I.b);vec3 vv=q-camP;rf=fog(c,q);break;}t+=max((q.y-hh)*.55,1.6+t*.06);}
 float fr=.02+.98*pow(1.-sat(dot(N,V)),5.);float v=smoothstep(.12,.82,texture(infT,wuv(p)).r);if(inside<.5)v=1.;float vs=v;vec4 q1=shM1*vec4(P,1.);if(max(abs(q1.x),abs(q1.y))<.97)vs*=step(q1.z*.5+.5-.0008,textureLod(sh1,q1.xy*.5+.5,0.).r);
 vec3 bed=mix(vec3(.19,.15,.095),vec3(.10,.085,.05),fb(p*1.3));vec3 ab=exp(-max(dp,0.)*vec3(1.05,.52,.62)*1.4);vec3 bl=(sunC*sunD.y*vs*.6+ambient(vec3(0.,1.,0.),1.)*3.14*.5)/PI;vec3 body=mix(vec3(.010,.032,.030),bed,ab)*bl*1.6;
 vec3 c=mix(body,rf,fr)+min(spec(N,V,sunD,rough,vec3(.02)),vec3(9.))*sunC*vs;
 float fo=smoothstep(.62,.9,vn(p*2.6+T*.3)*.5+.5*sin(dp*9.+T*1.1+3.*vn(p*.4))*.5+.35)*smoothstep(.42,.04,dp);c=mix(c,vec3(.75)*bl,fo*.55);O=vec4(fog(c,P),0.);O.a=0.;gl_FragDepth=gl_FragCoord.z;}`};
SH.sky={v:`precision highp float;in vec3 position;out vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,1.,1.);}`,
f:COMMON+`uniform mat4 iVP;in vec2 q;layout(location=0) out vec4 O;void main(){vec4 a=iVP*vec4(q,1.,1.);vec3 d=normalize(a.xyz/a.w-camP);vec3 c=sky(vec3(d.x,max(d.y,.002),d.z),0.);float s=dot(d,sunD);c+=sunC*(smoothstep(.99994,.99997,s)*60.+pow(max(s,0.),900.)*.5);c=mix(c,fogC(d),exp(-max(d.y,0.)*26.)*.85);O=vec4(c,0.);}`};
// ---------- sparks, flames, dust, leaves on the wind. k: 0 flame 1 spark 2 dust 3 magic
SH.fx={v:V+`in vec4 i0;in vec4 i1;in vec4 i2;void main(){vec3 c=i0.xyz;vec3 E=normalize(camP-c);vec3 v=i2.xyz;vec3 X=normalize(cross(vec3(0.,1.,0.),E)),Y=cross(E,X);if(i1.x>.5&&i1.x<1.5){vec3 a=v-E*dot(v,E);float l=length(a);if(l>1e-3){Y=a/l;X=cross(Y,E);}}vec3 P=c+(X*position.x+Y*position.y*(i1.x>.5&&i1.x<1.5?1.+length(v)*.6:i1.x<.5?1.45:1.))*i0.w;OUT(P);vN=E;vA=i1;vU=position.xy;}`,
f:F+`void main(){vec2 u=vU;float l=length(u),k=vA.x,life=vA.y,sd=vA.z,al=vA.w;vec3 c;float a;if(k<.5){vec2 q=vec2(u.x*(1.2+.5*u.y),u.y);float n=fb(vec2(u.x*2.2+sd*9.,u.y*1.7-T*2.6+sd*31.));float s=1.-length(q*vec2(1.,.85))-(1.-n)*(.45+.5*(u.y*.5+.5));a=smoothstep(.0,.35,s)*al;c=mix(vec3(5.,.75,.05),vec3(11.,5.2,1.1),smoothstep(.1,.6,s));O=vec4(c*a,a*.0);return;}
 if(k<1.5){a=(1.-smoothstep(.2,1.,l))*al;O=vec4(vec3(9.,3.,.5)*a,0.);return;}if(k>2.5){a=pow(sat(1.-l),2.)*al;float n=fb(u*3.+vec2(T*3.,sd*9.));O=vec4(mix(vec3(1.,.35,.06),vec3(9.,5.,1.8),pow(sat(1.-l),1.5))*a*(1.+n),0.);return;}
 float n=fb(u*1.6+sd*37.);a=pow(sat(1.-l*l),1.5)*smoothstep(.2,.75,n+.25)*al;float v=sunVis(vP,vec3(0.,1.,0.),.5);vec3 al2=vec3(.42,.35,.26);c=al2*(sunC*v*(.10+.35*pow(sat(dot(-vN,sunD)),4.))+ambient(vec3(0.,1.,0.),1.));O=vec4(fog(c,vP)*a,a);}`};
// ---------- after the picture is drawn
const PF=`precision highp float;precision highp int;in vec2 q;layout(location=0) out vec4 O;uniform sampler2D a,b,c,dT;uniform vec2 res;uniform float frame,T;uniform mat4 iVP,pVP;uniform vec3 camP;uniform vec4 k;const float PI=3.14159265;
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}float sat(float x){return clamp(x,0.,1.);}float ign(vec2 p){p+=5.588238*mod(frame,64.);return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 wp(vec2 u,float d){vec4 p=iVP*vec4(u*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
`;
export const POST={
ao:PF+`void main(){vec2 u=q*.5+.5;float d=textureLod(dT,u,0.).r;if(d>=.99999){O=vec4(1.);return;}vec3 P=wp(u,d);vec2 e=1.5/res;vec3 X=wp(u+vec2(e.x,0.),textureLod(dT,u+vec2(e.x,0.),0.).r)-P,X2=P-wp(u-vec2(e.x,0.),textureLod(dT,u-vec2(e.x,0.),0.).r),Y=wp(u+vec2(0.,e.y),textureLod(dT,u+vec2(0.,e.y),0.).r)-P,Y2=P-wp(u-vec2(0.,e.y),textureLod(dT,u-vec2(0.,e.y),0.).r);if(dot(X2,X2)<dot(X,X))X=X2;if(dot(Y2,Y2)<dot(Y,Y))Y=Y2;vec3 N=normalize(cross(X,Y));float z=distance(P,camP);N*=sign(dot(N,camP-P));float R=clamp(.35+.03*z,.35,4.);float r=min(R/z*k.x,.18);float j=ign(gl_FragCoord.xy)*6.2832,s=0.;for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,a=float(i)*2.39996+j;vec2 o=vec2(cos(a),sin(a))*r*pow(f,1.3);o.x*=res.y/res.x;vec2 v=u+o;float D=textureLod(dT,v,0.).r;vec3 w=wp(v,D)-P;float l=dot(w,w);s+=max(dot(w,N)-.01-.002*z,0.)/sqrt(l+1e-5)*sat(1.-l/(R*R));}O=vec4(pow(sat(1.-s*2.1/12.),1.3),z,0.,1.);}`,
mix:PF+`uniform sampler2D aoT,volT;void main(){vec2 u=q*.5+.5;vec4 c0=textureLod(a,u,0.);float d=textureLod(dT,u,0.).r;float z=distance(wp(u,d),camP);vec2 e=1./vec2(textureSize(aoT,0));float s=0.,w=1e-4;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec4 t=textureLod(aoT,u+vec2(x,y)*e,0.);float g=1./(.03+abs(t.y-z)/max(z,.1));s+=t.x*g;w+=g;}float ao=d<.99999?s/w:1.;c0.rgb*=1.-c0.a*(1.-ao);vec3 v=vec3(0.);w=1e-4;e=1./vec2(textureSize(volT,0));for(int i=0;i<4;i++){vec4 t=textureLod(volT,u+(vec2(i&1,i>>1)-.5)*e,0.);float g=1./(.05+abs(t.a-min(z,220.))/max(min(z,220.),.1));v+=t.rgb*g;w+=g;}O=vec4(min(c0.rgb+v/w,vec3(400.)),1.);}`,
taa:PF+`vec3 tm(vec3 c){return c/(1.+lum(c));}vec3 it(vec3 c){return c/max(1.-lum(c),1e-3);}vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 iy(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
void main(){vec2 u=q*.5+.5,e=1./res;vec3 m1=vec3(0.),m2=vec3(0.),cur=vec3(0.);float bd=1.;vec2 bp=u;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 v=u+vec2(x,y)*e;vec3 s=yc(tm(textureLod(a,v,0.).rgb));m1+=s;m2+=s*s;if(x==0&&y==0)cur=s;float D=textureLod(dT,v,0.).r;if(D<bd){bd=D;bp=v;}}m1/=9.;m2/=9.;vec3 sg=sqrt(max(m2-m1*m1,0.));vec3 P=wp(bp,bd);vec4 h=pVP*vec4(P,1.);vec2 pu=h.xy/h.w*.5+.5;vec2 mv=bp-pu;vec2 hu=u-mv;if(k.x>.5||any(lessThan(hu,vec2(0.)))||any(greaterThan(hu,vec2(1.)))){O=vec4(it(iy(cur)),1.);return;}
 // the past, read with a sharper eye than a plain average
 vec2 sp=hu*res,t1=floor(sp-.5)+.5,f=sp-t1;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;vec2 t0=(t1-1.)*e,t3=(t1+2.)*e,t2=(t1+w2/w12)*e;vec4 H=textureLod(b,vec2(t2.x,t0.y),0.)*w12.x*w0.y+textureLod(b,vec2(t0.x,t2.y),0.)*w0.x*w12.y+textureLod(b,t2,0.)*w12.x*w12.y+textureLod(b,vec2(t3.x,t2.y),0.)*w3.x*w12.y+textureLod(b,vec2(t2.x,t3.y),0.)*w12.x*w3.y;H/=w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y;
 vec3 hc=yc(tm(max(H.rgb,0.)));vec3 ex=sg*1.15+1e-4,D=hc-m1;vec3 r=abs(D/ex);float mm=max(r.x,max(r.y,r.z));if(mm>1.)hc=m1+D/mm;float sp2=length(mv*res);O=vec4(max(it(iy(mix(hc,cur,mix(.08,.22,sat(sp2/24.))))),0.),1.);}`,
down:PF+`void main(){vec2 u=q*.5+.5,t=1./vec2(textureSize(a,0));vec3 s=textureLod(a,u,0.).rgb*.25;for(int i=0;i<4;i++){vec2 o=(vec2(i&1,i>>1)*2.-1.);s+=min(textureLod(a,u+o*t,0.).rgb,60.)*.125+min(textureLod(a,u+o*t*2.,0.).rgb,60.)*.0625;}O=vec4(min(s,60.),1.);}`,
up:PF+`void main(){vec2 u=q*.5+.5,t=1./vec2(textureSize(b,0));vec3 s=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=textureLod(b,u+vec2(x,y)*t,0.).rgb*float((2-abs(x))*(2-abs(y)))/16.;O=vec4(textureLod(a,u,0.).rgb+s*.92,1.);}`,
eye:PF+`void main(){float l=0.,w=0.;for(int y=0;y<6;y++)for(int x=0;x<8;x++){vec2 u=(vec2(x,y)+.5)/vec2(8.,6.);float g=.35+smoothstep(.75,.1,length(u-vec2(.5,.42)));l+=g*log2(lum(textureLod(a,u,0.).rgb)*k.x+1e-3);w+=g;}float t=clamp(exp2((-1.75-l/w)*.62),.62,2.9);float o=texelFetch(b,ivec2(0),0).r;if(k.y>.5||!(o>.01))o=t;O=vec4(exp2(mix(log2(o),log2(t),1.-exp(-k.z*1.6))),0.,0.,1.);}`,
out:PF+`uniform vec3 sunS;uniform sampler2D eT;uniform float expo0,hurt,dim;float expo;uniform vec3 sunC;vec3 aces(vec3 v){v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
void main(){expo=expo0*texelFetch(eT,ivec2(0),0).r;vec2 u=q*.5+.5,e=1./res;vec2 d=(u-.5)*vec2(res.x/res.y,1.);float r2=dot(d,d);vec2 ca=(u-.5)*r2*.0022;vec3 m=textureLod(a,u,0.).rgb;vec3 c=vec3(textureLod(a,u+ca,0.).r,m.g,textureLod(a,u-ca,0.).b);
 vec3 n=(textureLod(a,u+vec2(e.x,0.),0.).rgb+textureLod(a,u-vec2(e.x,0.),0.).rgb+textureLod(a,u+vec2(0.,e.y),0.).rgb+textureLod(a,u-vec2(0.,e.y),0.).rgb)*.25;float l0=lum(m)*expo,ln=lum(n)*expo;float a0=l0/(1.+l0),a1=ln/(1.+ln);float sh=clamp(a0+(a0-a1)*.75,.0,.98);c*=clamp((sh/(1.-sh))/max(l0,1e-4),.6,1.7);
 vec3 bl=textureLod(b,u,0.).rgb/6.;c=mix(c,bl,.075);
 // the sun in the lens
 if(sunS.z>0.){vec2 s=(u-sunS.xy)*vec2(res.x/res.y,1.);float l=length(s),an=atan(s.y,s.x);float st=pow(abs(sin(an*4.+.4)),90.)*exp(-l*13.)*.11;c+=sunC*sunS.z*(st+.030/(1.+l*l*70.));for(int i=1;i<5;i++){vec2 g=(u-.5+(sunS.xy-.5)*(float(i)*.42-.5))*vec2(res.x/res.y,1.);float R=.02+.022*float(i);c+=sunC*vec3(.9,.6,.35)*sunS.z*smoothstep(R,R*.8,length(g))*.0022;}}
 // shade is lifted by its surroundings, as an eye would
 float la=lum(textureLod(dT,u,0.).rgb)*expo;c*=clamp(pow(max(la,.02)/.35,-.20),.78,1.5);c*=expo*(1.-.30*pow(r2,1.2));float y=lum(c);c=mix(c,c*vec3(1.05,1.,.93),.6);c*=mix(vec3(.90,.98,1.12),vec3(1.),smoothstep(0.,.35,y));
 c=c*pow(min(mix(c,vec3(y),.6)/.36,vec3(1.)),vec3(.16));vec3 g=aces(c*1.15);float Y=lum(g);g=mix(vec3(Y),g,.97);g=mix(g,g*vec3(1.,.25,.18),hurt*smoothstep(.12,.9,r2));g=mix(g,vec3(Y)*.5,dim);
 float nz=ign(gl_FragCoord.xy)+ign(gl_FragCoord.yx+31.)-1.;g+=nz*.016*sqrt(Y+.02);O=vec4(mix(12.92*g,1.055*pow(max(g,0.),vec3(1./2.4))-.055,step(.0031308,g)),1.);}`};
POST.vol=COMMON+`in vec2 q;layout(location=0) out vec4 O;uniform sampler2D dT;uniform mat4 iVP;void main(){vec2 u=q*.5+.5;float d=textureLod(dT,u,0.).r;vec4 p=iVP*vec4(q,d*2.-1.,1.);vec3 v=p.xyz/p.w-camP;float l=min(length(v),220.);vec3 D=normalize(v);float j=ign(gl_FragCoord.xy),s=0.;for(int i=0;i<16;i++){float t=(float(i)+j)/16.,z=l*t*t;vec3 P=camP+D*z;vec4 k=shM1*vec4(P,1.);float a=smoothstep(.12,.82,texture(infT,wuv(P.xz)).r+sat((P.y-H(P.xz))*.02));if(max(abs(k.x),abs(k.y))<.97)a*=step(k.z*.5+.5-.0008,textureLod(sh1,k.xy*.5+.5,0.).r);s+=a*2.*t*exp(-z*.006)*exp(-max(P.y-4.,0.)*.018);}float c=dot(D,sunD),g=.72;float ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)/(4.*PI)+.012;O=vec4(mix(sunC,vec3(lum(sunC)),.2)*ph*s*l/16.*.0016,l);}`;
