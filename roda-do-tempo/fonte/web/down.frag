#version 300 es
precision highp float;uniform sampler2D uC;uniform vec2 uE,uD;uniform float uM;in vec2 v;out vec4 o;
void main(){if(uM<.5){vec4 c=vec4(0);for(int i=0;i<4;i++){vec2 q=vec2(float(i&1),float(i>>1))*2.-1.;vec4 t=texture(uC,v+q*uE);t.rgb=min(t.rgb,vec3(14.));c+=t*.25;}float l=max(c.r,max(c.g,c.b));c.rgb*=smoothstep(.55,2.2,l);o=c;}
 else{float w[5]=float[](.227,.1946,.1216,.054,.0162);vec4 c=texture(uC,v)*w[0];for(int i=1;i<5;i++)c+=(texture(uC,v+uD*float(i)*1.35)+texture(uC,v-uD*float(i)*1.35))*w[i];o=c;}}
