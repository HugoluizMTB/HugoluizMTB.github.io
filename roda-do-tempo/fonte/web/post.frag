#version 300 es
precision highp float;uniform sampler2D uC,uB1,uB2;uniform vec2 uRes,uIR;uniform float uExp,T,uRay,uNight,uSharp;uniform vec2 uSunS;uniform vec3 uRayC;out vec4 o;
vec3 tm(vec3 x){x*=uExp;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);return pow(x,vec3(1./2.2));}
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
void main(){vec2 s=gl_FragCoord.xy/uRes,e=1./uIR;vec3 c=texture(uC,s).rgb;vec3 b1=texture(uB1,s).rgb,b2=texture(uB2,s).rgb;vec3 add=b1*.10+b2*.09;
 if(uRay>.003){vec2 d=(uSunS-s)/30.;vec2 p=s+d*h(gl_FragCoord.xy+T);float r=0.,w=1.;for(int i=0;i<28;i++){vec2 q=clamp(p,0.,1.);r+=texture(uB1,q).a*w;w*=.952;p+=d;}float dist=length((uSunS-s)*vec2(uRes.x/uRes.y,1.));add+=uRayC*r*.038*uRay*exp(-dist*1.5);}
 vec3 m=tm(c+add);vec3 n=(tm(texture(uC,s+vec2(e.x,0)).rgb+add)+tm(texture(uC,s-vec2(e.x,0)).rgb+add)+tm(texture(uC,s+vec2(0,e.y)).rgb+add)+tm(texture(uC,s-vec2(0,e.y)).rgb+add))*.25;
 vec3 df=clamp(m-n,-.12,.12);m+=df*uSharp;
 float l=dot(m,vec3(.3,.59,.11));m=mix(m,mix(vec3(l),l*vec3(.78,.95,1.28),.75),uNight*.38);
 vec2 v=s-.5;m*=1.-dot(v,v)*.42;m+=(h(gl_FragCoord.xy+fract(T)*91.)-.5)*.022;o=vec4(m,1);}
