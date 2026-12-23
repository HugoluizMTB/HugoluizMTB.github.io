#version 300 es
precision highp float;layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;uniform vec2 uOff,uScl,uPar;out vec2 q;out vec2 uvS;flat out vec4 B;flat out vec4 C;
void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1);q=k;vec2 l=(k-vec2(.5))*a.zw;if(b.y==0.)l=(k-vec2(.5,1.))*a.zw;float s=sin(b.x),co=cos(b.x);l=vec2(l.x*co-l.y*s,l.x*s+l.y*co);vec2 uv=(a.xy+l)/vec2(1600,900);uvS=uv;uv-=uPar*clamp(5./b.z,0.,1.);vec2 p=(uv-uOff)/uScl;B=b;C=c;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1);}
