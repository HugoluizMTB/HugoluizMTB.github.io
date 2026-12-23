#version 300 es
precision highp float;precision highp sampler2DArray;uniform sampler2D uFire;uniform sampler2DArray uAuxH,uAuxL;uniform int uS,uSl;uniform float uHk,T;in vec2 q;in vec2 uvS;flat in vec4 B;flat in vec4 C;out vec4 o;
void main(){int ty=int(B.y+.5);vec2 u=clamp(uvS,0.,1.);vec3 ax=uHk>.5?textureLod(uAuxH,vec3(u,float(uSl)),0.).rgb:textureLod(uAuxL,vec3(u,float(uS)),0.).rgb;float d=1.5*pow(800.,ax.r);if(ax.b<.3)d=2000.;float vis=smoothstep(B.z*.86,B.z*.97,d);if(vis<.01)discard;vec2 p=q*2.-1.;float r=length(p);
 if(ty==0){float f=floor(B.w);vec2 cell=vec2(mod(f,8.),floor(f/8.));vec2 g=(cell+clamp(q,.01,.99))/8.;float v=texture(uFire,g).r;float x=v*v*2.4;vec3 e=vec3(1.,.24,.026)*x*1.15+vec3(1.,.50,.13)*x*x*.75;o=vec4(e*C.a*vis,clamp(x*.45,0.,.7)*C.a*vis);}
 else if(ty==1){float a=exp(-r*r*5.)*vis;o=vec4(C.rgb*a*C.a,0.);}
 else if(ty==2){p.y*=B.w;float w=(1.-p.x*p.x)*.42*(1.-.35*p.x);float a=smoothstep(w+.06,w-.04,abs(p.y))*step(abs(p.x),1.);float v=.78+.3*smoothstep(.0,.08,abs(p.y))+.12*sin(p.x*24.+abs(p.y)*20.);o=vec4(C.rgb*v,1.)*a*C.a*vis;}
 else if(ty==3){float fl=B.w;float x=abs(p.x);float y=p.y+fl*(x*1.1-x*x*.65)*.9;float w=.10*(1.-x)*(1.-x*.2)+.035*(1.-x);float a=smoothstep(w+.05,w-.02,abs(y));a=max(a,smoothstep(.20,.08,length(p*vec2(1.5,.75))*.8));o=vec4(C.rgb,1.)*a*step(x,.98)*C.a*vis;}
 else if(ty==4){float x=abs(p.x)/max(B.w,.12);float a=smoothstep(1.,.9,length(vec2(x-.48,p.y+.22)/vec2(.50,.55)));a=max(a,smoothstep(1.,.9,length(vec2(x-.36,p.y-.42)/vec2(.36,.42))));float e=smoothstep(.75,1.,length(vec2(x-.4,p.y)/vec2(.75,.95)));vec3 c=mix(C.rgb,C.rgb*.12,e);float bd=smoothstep(.10,.04,abs(p.x))*step(abs(p.y),.6);c=mix(c,vec3(.02),bd);a=max(a,bd);o=vec4(c,1.)*a*C.a*vis;}
 else if(ty==5){float a=exp(-r*r*22.)*1.6+exp(-r*3.4)*.22*(1.-r);o=vec4(C.rgb*max(a,0.)*C.a*vis,0.);}
 else{float a=max(0.,1.-r);a=a*a*C.a*vis;o=vec4(C.rgb*a,a);}}
