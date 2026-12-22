// What all shaders share: light, shade, haze, and how to read the land.
export const COMMON=/*glsl*/`
precision highp float;precision highp int;precision highp sampler2D;
uniform vec3 sunD,sunC,camP;uniform sampler2D skyT,hT,nT,infT,covT,sh0,sh1;uniform mat4 shM0,shM1;uniform vec4 shK;uniform float T,frame;uniform vec4 fires[4];uniform vec4 who;uniform vec2 res;uniform float wind;
const float PI=3.14159265,S=2400.,HN=2048.;
float sat(float x){return clamp(x,0.,1.);}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+17.;a*=.5;}return s;}
float ign(vec2 p){p+=5.588238*mod(frame,64.);return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 wuv(vec2 p){return p/S+.5;}
float H(vec2 p){vec2 u=clamp((p/S+.5)*HN-.5,vec2(0.),vec2(HN-1.01));ivec2 i=ivec2(u);vec2 f=fract(u);return mix(mix(texelFetch(hT,i,0).r,texelFetch(hT,i+ivec2(1,0),0).r,f.x),mix(texelFetch(hT,i+ivec2(0,1),0).r,texelFetch(hT,i+ivec2(1,1),0).r,f.x),f.y);}
vec3 landN(vec2 p){vec2 s=texture(nT,wuv(p)).rg;return normalize(vec3(-s.x,1.,-s.y));}
vec2 equi(vec3 d){return vec2(atan(d.x,d.z)/(2.*PI)+.5,.5+asin(clamp(d.y,-1.,1.))/PI);}
vec3 sky(vec3 d,float l){return textureLod(skyT,equi(d),l).rgb;}
// ---------- shade
vec2 PD(int i,float a){float r=sqrt((float(i)+.5)/12.),t=float(i)*2.39996+a;return vec2(cos(t),sin(t))*r;}
float shMap(sampler2D t,mat4 M,vec3 P,vec3 N,float span,float deep,float j,out float ok){vec3 L=sunD;vec4 q=M*vec4(P+N*span*.0011+L*span*.0009,1.);vec3 u=q.xyz*.5+.5;vec2 e=abs(q.xy);float m=max(e.x,e.y);ok=1.-smoothstep(.86,.97,m);if(m>.98||u.z>1.||u.z<0.)return 1.;
 float a=j*6.2832,b=0.,n=0.,z=u.z-.0006;float wide=min(1.4/span,.05);for(int i=0;i<6;i++){float d=textureLod(t,u.xy+PD(i*2,a)*wide,0.).r;if(d<z){b+=d;n+=1.;}}if(n<.5)return 1.;
 float r=clamp((z-b/n)*deep*.016/span,.9/2048.,wide),s=0.;for(int i=0;i<12;i++)s+=step(z,textureLod(t,u.xy+PD(i,a)*r,0.).r);return s/12.;}
// how much of the sun gets here: hills from what was worked out beforehand, trees and bodies from two maps close by, from the stored shade farther off
float sunVis(vec3 P,vec3 N,float j){vec4 I=texture(infT,wuv(P.xz));float v=smoothstep(.12,.82,I.r+sat((P.y-H(P.xz))*.02));if(v<.004)return 0.;float k0,k1;float a=shMap(sh1,shM1,P,N,shK.y,shK.w,j,k1);a=mix(I.g,a,k1);float b=shMap(sh0,shM0,P,N,shK.x,shK.z,j,k0);return v*a*mix(1.,b,k0);}
float skyVis(vec2 p){return texture(infT,wuv(p)).b;}
vec3 ambient(vec3 N,float ao){vec3 s=sky(normalize(N+vec3(0.,.35,0.)),7.);vec3 g=(sunC*sunD.y*.32+sky(vec3(0,1,0),8.))*vec3(.17,.135,.075);
 // open sky alone would paint every shade blue: the sunlit slopes round about throw warm light back
 s=mix(s,lum(s)*vec3(1.10,1.,.86),.45);return mix(g,s,sat(N.y*.5+.55))*ao*1.55;}
float D_(float nh,float a){float d=nh*nh*(a*a-1.)+1.;return a*a/(PI*d*d);}
vec3 spec(vec3 N,vec3 V,vec3 L,float r,vec3 f0){vec3 h=normalize(V+L);float nl=sat(dot(N,L)),nv=max(dot(N,V),.03),a=max(r*r,.004);float k=(r+1.)*(r+1.)/8.;return(f0+(1.-f0)*pow(1.-sat(dot(V,h)),5.))*min(D_(sat(dot(N,h)),a),60.)*.25/((nl*(1.-k)+k)*(nv*(1.-k)+k))*nl;}
vec3 envS(vec3 N,vec3 V,float r,vec3 f0){vec3 R=reflect(-V,N);float nv=sat(dot(N,V));vec3 f=f0+(max(vec3(1.-r),f0)-f0)*pow(1.-nv,5.);R.y=abs(R.y);return sky(R,1.+r*6.)*f*(1.-.55*r);}
vec3 fireL(vec3 P,vec3 N){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec4 f=fires[i];if(f.w<=0.)continue;vec3 d=f.xyz-P;float l=dot(d,d);if(l>900.)continue;c+=vec3(1.,.40,.10)*f.w*sat(dot(N,d/sqrt(l))*.8+.2)/(l+.6)*sat(1.-l/900.);}return c;}
vec3 fogC(vec3 dir){float to=max(dot(normalize(dir.xz+1e-5),normalize(sunD.xz)),0.);vec3 h=sky(normalize(vec3(dir.x,max(dir.y,.0)+.035,dir.z)),4.5);return mix(h,lum(h)*vec3(1.,1.,1.02),.12)*mix(.92,.80,to*to);}
vec3 fog(vec3 c,vec3 P){vec3 v=P-camP;float d=length(v);vec3 dir=v/max(d,1e-3);float hh=max(P.y,0.)*.5+max(camP.y,0.)*.5;float to=max(dot(dir,sunD),0.);float k=1.-exp(-pow(d*.00052*mix(1.35,.55,sat(hh/170.))*(1.+.5*to*to),1.18));
 // valley mist lies thin over the water and the low ground
 k=1.-(1.-k)*exp(-d*.0011*exp(-max(P.y-1.,0.)*.085)*smoothstep(30.,260.,d));return mix(c,fogC(dir),k);}
vec4 done(vec3 c,vec3 amb,vec3 P){vec3 f=fog(c,P);return vec4(max(f,0.),sat(lum(amb)/max(lum(c),1e-5))*exp(-length(P-camP)*.004));}
// what grows here, the same colour for the ground from afar as for the blades close by
vec3 grassC(vec2 p,float r){vec4 c=texture(covT,wuv(p));float a=c.b+.22*(vn(p*.11)-.5)+.16*(vn(p*.9)-.5);vec3 dry=mix(vec3(.300,.215,.085),vec3(.385,.300,.135),r),grn=mix(vec3(.095,.125,.030),vec3(.175,.195,.055),r);return mix(grn,dry,smoothstep(.36,.62,a))*(.82+.36*c.a);}
`;
// ---------- the evening sky, worked out once into a picture that lights everything
export const SKY=/*glsl*/`precision highp float;uniform vec3 sunD;uniform float seed;in vec2 q;layout(location=0) out vec4 O;const float PI=3.14159265;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<7;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+17.;a*=.52;}return s;}
vec2 hit(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,e=b*b-c;if(e<0.)return vec2(1e9,-1e9);e=sqrt(e);return vec2(-b-e,-b+e);}
const vec3 RAY=vec3(5.5e-6,13.0e-6,22.4e-6);const float MIE=16e-6;const vec3 MX=vec3(13.,20.,31.)*1e-6;
vec3 depthTo(vec3 p,vec3 d){float l=hit(p,d,6471e3).y/8.,r=0.,m=0.;for(int i=0;i<8;i++){float h=length(p+d*(float(i)+.5)*l)-6371e3;r+=exp(-h/8e3)*l;m+=exp(-h/1.2e3)*l;}return exp(-(RAY*r+MX*m));}
vec3 air(vec3 d){vec3 o=vec3(0.,6371.2e3,0.);float l=hit(o,d,6471e3).y;vec2 g=hit(o,d,6371e3);if(g.x>0.)l=min(l,g.x);l/=24.;float r=0.,m=0.;vec3 R=vec3(0.),M=vec3(0.);for(int i=0;i<24;i++){vec3 p=o+d*(float(i)+.5)*l;float h=length(p)-6371e3,a=exp(-h/8e3)*l,b=exp(-h/1.2e3)*l;r+=a;m+=b;vec3 t=depthTo(p,sunD)*exp(-(RAY*r+MX*m));R+=a*t;M+=b*t;}
 float c=dot(d,sunD),gg=.76;return 22.*(3./(16.*PI)*(1.+c*c)*RAY*R+3./(8.*PI)*((1.-gg*gg)*(1.+c*c))/(pow(1.+gg*gg-2.*c*gg,1.5)*(2.+gg*gg))*MIE*M);}
void main(){vec2 u=q;float a=(u.x-.5)*2.*PI,e=(u.y-.5)*PI;vec3 d=vec3(sin(a)*cos(e),sin(e),cos(a)*cos(e));vec3 D=normalize(vec3(d.x,max(d.y,.004),d.z));vec3 c=air(D);c*=mix(vec3(1.),vec3(1.10,.94,.76),pow(max(dot(D,sunD),0.),3.));
 // light that has been thrown about more than once fills the upper sky
 c+=vec3(.10,.16,.27)*.55*smoothstep(-.1,.6,D.y);
 float s=dot(D,sunD);vec3 E=vec3(24.6,19.4,13.2)*depthTo(vec3(0.,6373.5e3,0.),sunD);
 // high streaks of ice, and lower heaps in rows, lit from below their edges
 if(D.y>0.){vec2 p=D.xz/(D.y+.09)+seed;vec2 w=vec2(fb(p*.35+3.),fb(p*.35+9.))-.5;float f=smoothstep(0.,.10,D.y);
  float ci=fb(vec2(p.x*.55+p.y*.25,p.y*2.1-p.x*.7)*.9+w*3.2);ci=smoothstep(.50,.86,ci)*.55*f;
  float cu=fb(p*.95+w*1.8+40.)-.10*fb(p*.22);vec2 sd=normalize(sunD.xz)*.10;float cs=fb((p+sd)*.95+w*1.8+40.)-.10*fb(p*.22);float k=smoothstep(.50,.70,cu)*f;float lit=clamp(.5+(cu-cs)*3.6,0.,1.);
  float fw=pow(max(s,0.),5.);vec3 cc=E*(.040+.060*lit+.13*fw*(1.-k*.75))+c*.42+vec3(.10,.09,.12)*.7;c=mix(c,E*(.055+.16*fw)+c*.5,ci);c=mix(c,cc,k*.86*smoothstep(.0,.16,D.y));}
 if(d.y<0.){vec3 g=(E*sunD.y*.3+vec3(.35,.45,.6))*vec3(.14,.115,.075);c=mix(c,g,smoothstep(0.,-.18,d.y));}
 float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,1.45),0.);O=vec4(min(c,vec3(40.)),1.);}`;
