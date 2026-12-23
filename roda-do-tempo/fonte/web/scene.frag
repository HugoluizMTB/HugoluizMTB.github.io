#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
uniform sampler2DArray uHi,uLo,uAuxH,uAuxL,uSky;
uniform vec2 uRes,uOff,uScl,uPar; uniform float T;
uniform ivec2 uSt,uSlot; uniform vec2 uHiK; uniform float uScA[8],uScB[8];
uniform ivec2 uSi; uniform vec3 uS0,uS1,uDome,uFogA,uFogB; uniform float uMix; uniform int uMode; uniform vec2 uWatK;
uniform float uWind,uRain,uSnow,uAsh,uOc,uNight,uSmoke,uFlash,uFront,uMistK,uHaze; uniform vec3 uFogC,uSkyD,uSkyA,uSkyO,uSkyN,uAmb;
uniform vec4 uSkySc; uniform vec4 uSunP; uniform vec3 uSunC; uniform vec4 uMoonP; uniform vec2 uBolt;
out vec4 o;
const float F=1111.1;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
vec2 h22(vec2 p){return vec2(h2(p),h2(p+17.7));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*vn(p);p=p*2.03+vec2(3.1,1.7);a*=.5;}return r;}
float f2(vec2 p){return vn(p)*.62+vn(p*2.1+vec2(5.2,1.3))*.38;}
vec3 dec(vec3 e){return e/(1.004-e);}
vec3 lay(int k,int l,vec2 uv){float hk=k==0?uHiK.x:uHiK.y;int st=k==0?uSt.x:uSt.y,sl=k==0?uSlot.x:uSlot.y;vec3 e=vec3(0);
 if(hk<1.)e=textureLod(uLo,vec3(uv,float(st*8+l)),0.).rgb*(1.-hk);if(hk>0.)e+=textureLod(uHi,vec3(uv,float(sl*8+l)),0.).rgb*hk;return dec(e)*(k==0?uScA[l]:uScB[l]);}
vec3 aux(int k,vec2 uv){float hk=k==0?uHiK.x:uHiK.y;return hk>.5?textureLod(uAuxH,vec3(uv,float(k==0?uSlot.x:uSlot.y)),0.).rgb:textureLod(uAuxL,vec3(uv,float(k==0?uSt.x:uSt.y)),0.).rgb;}
float dep(float r){return 1.5*pow(800.,r);}
vec3 wpos(vec2 uv,float Z){vec2 q=vec2(uv.x*1600.-800.,450.-uv.y*900.)/F*Z;float y=Z*.99961-q.y*.02792,z=Z*.02792+q.y*.99961+1.75;return vec3(q.x*.99966-y*.02618,q.x*.02618+y*.99966,z);}
vec3 lit(int k,vec2 uv,vec3 fogo){vec3 c=lay(k,6,uv)*uDome;
 if(uS0.x+uS0.z>.0005)c+=lay(k,uSi.x,uv)*uS0; if(uS1.x+uS1.z>.0005)c+=lay(k,uSi.y,uv)*uS1; if(fogo.x>.001)c+=lay(k,7,uv)*fogo; return c;}
float thrBurn(vec3 w){float s=1.-sqrt(clamp((w.y-2.)/78.,0.,1.));return .06+.84*s+.05*sin(w.x*.35+1.3)+.03*sin(w.x*.9+w.y*.4);}
vec3 skyT(int l,vec2 uv,float A,float per){vec2 px=uv*vec2(1600,900);vec2 q=vec2((px.x+200.)/2000.,clamp((px.y+60.)/560.,.004,.996));
 float a=fract(T/per),b=fract(a+.5);vec2 w=(vec2(fbm(px*.011+float(l)*5.),fbm(px*.011+7.))-.47)*vec2(.006,.010);
 vec2 d=vec2(A/2000.,0.);vec3 c1=textureLod(uSky,vec3(q+w+d*(a-.5),float(l)),0.).rgb,c2=textureLod(uSky,vec3(q+w+d*(b-.5),float(l)),0.).rgb;return mix(c1,c2,abs(1.-2.*a));}
vec3 sky(vec2 uv){vec2 px=uv*vec2(1600,900);vec3 c=vec3(0);
 if(uSkyD.x>.002)c+=skyT(0,uv,150.,70.)*uSkySc.x*uSkyD;
 if(uSkyA.x>.002)c+=skyT(1,uv,60.,60.)*uSkySc.y*uSkyA;
 if(uSkyO.x>.002)c+=min(skyT(2,uv,14.,50.)*uSkySc.z,vec3(5.))*uSkyO;
 if(uSkyN.z>.0005)c+=skyT(3,uv,190.,55.)*uSkySc.w*uSkyN;
 float clr=1.-smoothstep(0.,.75,uOc+uSmoke*.8);
 if(uNight>.01){float h=clamp(px.y/420.,0.,1.);vec3 n=mix(vec3(.010,.018,.048),vec3(.035,.055,.10),h*h);
  float an=T*.0016;vec2 r=px-vec2(980.,-500.);r=mat2(cos(an),-sin(an),sin(an),cos(an))*r;
  float band=exp(-pow((r.x*.62+r.y*.35-150.)/170.,2.));float mw=fbm(r*.012)*fbm(r*.03+9.);n+=band*mw*vec3(.055,.062,.095)*clr*(1.-h*.7);
  float st=0.;vec3 sc=vec3(0);for(int i=0;i<3;i++){float g=i==0?9.:i==1?17.:34.;vec2 q=r/g,id=floor(q);vec2 hh=h22(id+float(i)*31.);float k=step(1.-(i==0?.10+band*.25:i==1?.09:.07),hh.x);
   vec2 f=(fract(q)-.5-(h22(id+5.)-.5)*.7)*g;float R=i==0?.55:i==1?.75:1.05;float s=k*exp(-dot(f,f)/(R*R))*(i==0?.35:i==1?.7:1.7)*(.75+.25*sin(T*3.+hh.y*40.));sc+=s*mix(vec3(.75,.85,1.2),vec3(1.15,1.,.8),hh.y);}
  n+=sc*clr*(1.-h*.75)*.9; vec2 m=px-uMoonP.xy;float R=17.,d=length(m);float ml=uMoonP.z*clr;n+=ml*vec3(.55,.68,.95)*(.05*exp(-d/70.)+.02*exp(-d/260.));
  if(d<R+1.5&&ml>.01){float e=smoothstep(R+1.,R-1.,d);float cr=.62+.75*fbm(m*.14+3.)-.38*smoothstep(.45,.6,fbm(m*.07+8.));n=mix(n,vec3(.98,.95,.86)*cr*ml,e*ml);}
  c+=n*uNight*mix(1.,.35,uOc);}
 if(uSunP.z>.001){float d=length(px-uSunP.xy);float a=uSunP.z*(1.-.9*uOc);c+=uSunC*a*(26.*smoothstep(uSunP.w+2.,uSunP.w-1.,d)+1.3*exp(-d/38.)+.42*exp(-d/170.));}
 if(uSmoke>.01){float n=fbm(px*vec2(.0034,.006)+vec2(-T*.035,T*.02)),m=fbm(px*vec2(.009,.013)+vec2(-T*.06,T*.05)+n);float k=uSmoke*smoothstep(.22,.62,n*.7+m*.45+px.y*.0006);c=mix(c,uFogC*(.30+m*1.1),clamp(k,0.,.90));}
 if(uFlash>.01){float n=fbm(px*.006+3.);c+=uFlash*vec3(.55,.62,.85)*(.35+1.6*n*n);
  float y=px.y;float x=uBolt.x+(vn(vec2(y*.018,uBolt.y))-.5)*150.+(vn(vec2(y*.07,uBolt.y+5.))-.5)*46.+(vn(vec2(y*.3,uBolt.y+9.))-.5)*9.;float d=abs(px.x-x);c+=uFlash*uFlash*(vec3(9.,10.,13.)*exp(-d*d/2.2)+vec3(.5,.6,1.)*exp(-d/22.));}
 return c;}
float ringH(vec2 p,float t){float r=0.;for(int i=0;i<3;i++){vec2 q=p*(1.6+float(i)*.55)+float(i)*7.3;float tt=t*1.25+float(i)*.37;vec2 id=floor(q);float ph=h2(id+floor(tt+h2(id)));float a=fract(tt+h2(id));vec2 c=.25+.5*h22(id+ph*13.);float d=length(fract(q)-c);float w=d-a*.42;r+=sin(w*62.)*exp(-w*w*900.)*(1.-a)*step(.25,ph);}return r;}
void main(){
 vec2 s=gl_FragCoord.xy/uRes;s.y=1.-s.y;vec2 uv=uOff+s*uScl;
 vec3 a0=aux(0,uv);float d0=dep(a0.r);uv+=uPar*clamp(5./d0,0.,1.);uv=clamp(uv,.001,.999);
 a0=aux(0,uv);bool two=uMix>0.;vec3 b0=two?aux(1,uv):a0;d0=dep(a0.r);float dB=dep(b0.r);vec3 w=wpos(uv,min(d0,300.));
 // máscara de transição
 float m=0.,edge=0.,glow=0.,thr=0.;float nn=fbm(w.xy*vec2(.55,.4)+w.z*.5),nf=vn(uv*vec2(420,236));
 if(two){ if(uMode==1){float ra=0.,rw=.001;for(int i=0;i<12;i++){float an=float(i)*2.399,rr=sqrt(float(i)+.5)*.0062;vec3 t=textureLod(uAuxL,vec3(uv+vec2(cos(an),sin(an)*1.2)*rr,float(uSt.x)),0.).rgb;ra+=t.r*t.b;rw+=t.b;}
   float sm=clamp(a0.g*2.-1.,0.,1.)*smoothstep(10.,16.,dep(a0.r));vec3 wl=wpos(uv,min(dep(mix(a0.r,ra/rw,max(sm,.35))),300.));float n1=fbm(uv*vec2(38.,24.)),n3=f2(uv*vec2(170.,100.)+f2(uv*300.)*2.);thr=thrBurn(wl)+(n1-.48)*.10+(n3-.5)*.030*(1.-sm);if(a0.b<.4)thr=.3;float dr=dep(a0.r);float far2=smoothstep(48.,75.,dr);float e=uMix-thr,vg=clamp(a0.g*2.-1.,0.,1.);m=smoothstep(.0,mix(.045,.15,vg),e);
    edge=smoothstep(-.012,.004,e)*(1.-smoothstep(.006,.030,e));edge*=1.-.93*sm;edge*=1.-far2;m=mix(m,smoothstep(.02,.75,uMix+(n1-.5)*.12),smoothstep(75.,130.,dr));glow=(1.-far2)*smoothstep(.0,.02,e)*(1.-smoothstep(.05,.42,e))*smoothstep(.56,.80,f2(uv*vec2(330,190)+n1*3.)*.55+fbm(uv*vec2(60.,38.))*.55)*(1.-sm);}
  else {float far=clamp(log(d0/4.)/4.,0.,1.);thr=clamp(nn*.95-.02+(nf-.5)*.10,0.,1.);if(uMode==2)thr=mix(thr,1.-far,.35);if(uMode==3)thr=mix(thr,far,.25);const float W=.22;m=smoothstep(thr-W,thr+W,uMix*(1.+2.*W)-W);}}
 vec3 mg=mix(a0,b0,m);float veg=max(0.,mg.g*2.-1.);float wat=max(0.,1.-2.*a0.g)*(1.-m)*uWatK.x+max(0.,1.-2.*b0.g)*m*uWatK.y;float dd=mix(d0,dB,m);
 // vento
 vec2 off=vec2(0);
 if(veg>.02){float g=fbm(w.xy*.14-vec2(T*.55,T*.18));float gust=(g-.40)*2.4*uWind;float sw=sin(T*1.9+w.x*.9+w.y*.55+w.z*.7);vec2 fl=vec2(vn(uv*vec2(92,52)+vec2(T*1.9,0.)),vn(uv*vec2(92,52)+vec2(9.,T*2.2)))-.5;
  off=(vec2(gust*4.2+sw*(.7+gust),gust*1.1)+fl*(1.1+2.6*max(gust,0.))*1.5)*veg*clamp(11./dd,.30,1.7);}
 float rh=0.;vec2 rn=vec2(0);
 if(wat>.02){float qy=(450.-uv.y*900.)/F;float Zp=-2.17/min(.02792+qy*.99961,-.02);vec2 p=wpos(uv,Zp).xy;dd=mix(dd,Zp,step(.5,wat));float t=T;vec2 q=vec2(p.x*2.6,p.y*1.05+t*.55);float e=.12;float n0=f2(q+vec2(0.,t*.25));vec2 g=vec2(f2(q+vec2(e,t*.25))-n0,f2(q+vec2(0.,e+t*.25))-n0)/e;rn=g*(.45+uWind*.35);
  if(uRain>.02){float r0=ringH(p,t);vec2 rg=vec2(ringH(p+vec2(.02,0),t)-r0,ringH(p+vec2(0,.02),t)-r0)*50.;rn+=rg*.010*uRain;rh=r0*uRain;}
  off+=rn*vec2(7.,13.)*wat*clamp(8./dd-.22,.04,1.2);}
 vec2 uw=clamp(uv+off/vec2(1600,900),.001,.999);
 if(dot(off,off)>.02){vec3 t1=mix(aux(0,uw),two?aux(1,uw):vec3(0),two?m:0.);float ok=veg>.02?smoothstep(.0,.35,t1.g*2.-1.+(1.-t1.b)):smoothstep(0.,.35,1.-2.*t1.g);uw=mix(uv,uw,ok);}
 vec3 c=vec3(0);float al;
 if(m<.997)c+=lit(0,uw,uFogA)*(1.-m); if(two&&m>.003)c+=lit(1,uw,uFogB)*m; al=mix(aux(0,uw).b,two?aux(1,uw).b:0.,two?m:0.);
 c+=wat*(rh*.10+max(0.,rn.y)*.03)*uAmb;
 // brasa
 if(edge+glow>0.){float fl=.6+.8*vn(uv*vec2(90,50)+vec2(0.,T*5.));c+=al*(edge*vec3(2.0,.46,.055)*fl*(.35+1.3*f2(uv*vec2(260,110)+vec2(nn*4.,T*5.)))*clamp(12./dd,.15,1.)*clamp(dd/15.,.16,1.)+glow*vec3(2.4,.42,.05)*fl*step(dd,70.));}
 // névoa
 float zz=al>.3?dd:1200.;float hz=1.-exp(-max(zz-14.,0.)*uHaze);vec3 wp=wpos(uv,min(zz,420.));float mist=0.;
 if(uMistK>.01){float mh=exp(-max(wp.z+.35,0.)*.62);float mn=fbm(wp.xy*vec2(.16,.10)+vec2(T*.09,-T*.05));mist=uMistK*mh*smoothstep(.18,.72,mn+.08)*(1.-exp(-max(zz-3.,0.)*.075));}
 if(uSmoke>.01){float sn=fbm(uv*vec2(5.,3.4)+vec2(-T*.05,T*.045)+w.xy*.02);mist=max(mist,uSmoke*(1.-exp(-max(zz-4.,0.)*.030))*smoothstep(.30,.85,sn)*.80);}
 float fg=1.-(1.-hz)*(1.-clamp(mist,0.,.96));vec3 fcl=uFogC*mix(1.,.42,uSmoke*smoothstep(60.,500.,zz));c=c*(1.-fg)+fcl*fg*al;
 vec3 sk=al<.995?sky(uv):vec3(0);if(al<.995){float hh=smoothstep(330.,430.,uv.y*900.)*clamp(uHaze*260.,0.,.75);sk=mix(sk,uFogC,hh);}
 c+=sk*(1.-al);c+=uFlash*uFlash*.02;
 // precipitação
 vec2 as=vec2(s.x*uRes.x/uRes.y,s.y);
 if(uRain>.01){float r=0.;for(int i=0;i<4;i++){float fi=float(i),sc=34.+fi*26.;vec2 q=as;q.x+=q.y*(.10+.02*fi)*(1.+uWind*.3);q.x*=sc;float id=floor(q.x);float h=h1(id+fi*91.);float y=q.y*(1.5+fi*.55)-T*(3.6-fi*.35)*(.85+.3*h)+h*17.;float row=floor(y);float hh=h1(id*1.7+row*3.1+fi);float f=fract(y);float x=fract(q.x)-.5-(hh-.5)*.7;float ln=.32+.25*hh;r+=step(1.-.62*uRain,hh)*exp(-x*x*(340.-fi*40.))*smoothstep(0.,ln*.9,f)*smoothstep(ln+.06,ln,f)*(.85-fi*.15);}
  c+=r*uAmb*.17;c=mix(c,uAmb*.36,uRain*.07*(.6+.8*fbm(as*vec2(3.,1.6)+vec2(T*.5,-T*1.6))));}
 if(uSnow+uAsh>.01){float r=0.;for(int i=0;i<7;i++){float fi=float(i),sc=4.+fi*fi*.85+fi*2.2;vec2 q=as*sc;float sp=(uSnow>uAsh?1.05:.62)*(1.+.25*fi);q.y-=T*sp*.62;q.x+=sin(T*.35+fi*1.7)*.5+T*uWind*.22*(1.+fi*.2)+fi*3.3;vec2 id=floor(q);vec2 h=h22(id+fi*19.);vec2 f=fract(q)-.5-(h-.5)*.62-vec2(sin(T*1.3+h.x*40.)*.09,0.);float R=.030+.045*h.y+(i==0?.05:0.);float bl=i<2?.11:.055;r+=step(1.-.72*max(uSnow,uAsh),h2(id+fi*7.))*smoothstep(R+bl,R-bl*.8,length(f)*(1.+.25*sin(h.x*30.+atan(f.y,f.x)*2.)))*(i<2?.20:.42+.4*h.x);}
  r=min(r,1.);vec3 sc=uSnow>uAsh?uAmb*1.05:uAmb*.34;c=mix(c,sc,r*.85);}
 o=vec4(max(c,0.),(1.-al)*(1.-fg*.3));}
