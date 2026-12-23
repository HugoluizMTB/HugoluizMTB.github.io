const $=s=>document.querySelector(s),cv=$('#c'),gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:!!window.__TEST});
const AS=JSON.parse($('#as').textContent);$('#as').remove();
const ST=['broto','primavera','verao','chuva','outono','neve','seca','cinzas'];
const NM=['Brotar','Primavera','Verão','Chuvas','Outono','Inverno','Seca','Fogo','Cinzas'];
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},mod=(a,n)=>((a%n)+n)%n;
if(!gl){$('#msg').textContent='Este navegador não tem WebGL 2.';throw 0}
const hf=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');
/* ---------- programas */
function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s.trim());gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){console.error(gl.getShaderInfoLog(o));throw gl.getShaderInfoLog(o)}gl.attachShader(p,o)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw gl.getProgramInfoLog(p);const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),k=a.name.replace('[0]','');u[k]=gl.getUniformLocation(p,a.name)}return{p,u}}
const SH=window.SH,PS=prog(SH.quad,SH.scene),PP=prog(SH.quad,SH.post),PD=prog(SH.quad,SH.down),PR=prog(SH.sprv,SH.sprf);
/* ---------- texturas */
const small=/Mobi|Android|iPhone|iPad/.test(navigator.userAgent)||(navigator.deviceMemory||8)<=4;
const HW=small?1120:1600,HH=small?630:900,NS=3;
function arr(w,h,n,f){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,f,w,h,n);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,v);return t}
const S8=gl.SRGB8_ALPHA8,R8=gl.RGBA8,tHi=arr(HW,HH,NS*8,S8),tAH=arr(HW,HH,NS,R8),tLo=arr(400,225,64,S8),tAL=arr(400,225,8,R8),tSk=arr(2000,560,4,S8);
const tFi=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tFi);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
const blob=k=>{const b=atob(AS.f[k]),n=b.length,a=new Uint8Array(n);for(let i=0;i<n;i++)a[i]=b.charCodeAt(i);return new Blob([a],{type:'image/avif'})};
const BL={};const bmp=(k,w,h)=>{BL[k]=BL[k]||blob(k);AS.f[k]=null;const o={premultiplyAlpha:'none',colorSpaceConversion:'none'};if(w){o.resizeWidth=w;o.resizeHeight=h;o.resizeQuality='high'}return createImageBitmap(BL[k],o)};
const has=k=>BL[k]||AS.f[k];
function up(t,l,b){gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,l,b.width,b.height,1,gl.RGBA,gl.UNSIGNED_BYTE,b);b.close&&b.close()}
const slot=Array.from({length:NS},()=>({st:-1,ok:false,k:0,tok:0}));let busy=false;
async function fill(i,st){const s=slot[i];s.st=st;s.ok=false;s.k=0;const tk=++s.tok;busy=true;const n=ST[st];
 try{const L=[];for(let l=0;l<8;l++)if(has(`${n}_${l}`))L.push(l);L.push(8);
  for(let q=0;q<L.length;q+=2){const bs=await Promise.all(L.slice(q,q+2).map(l=>bmp(`${n}_${l}`,small?HW:0,HH)));if(s.tok!==tk){bs.forEach(b=>b.close());break}
   for(let j=0;j<bs.length;j++){const l=L[q+j];l===8?up(tAH,i,bs[j]):up(tHi,i*8+l,bs[j]);if(!window.__TEST)await new Promise(r=>requestAnimationFrame(r))}}
  if(s.tok===tk)s.ok=true}finally{busy=false}}
function want(list){if(busy)return;for(const st of list){if(slot.some(s=>s.st===st))continue;const i=slot.findIndex(s=>!list.includes(s.st));if(i>=0){fill(i,st);return}}}
/* ---------- curvas */
const key=(K,h)=>{let i=0;while(i<K.length-2&&h>K[i+1][0])i++;const a=K[i],b=K[i+1],t=clamp((h-a[0])/(b[0]-a[0]),0,1);return a.slice(1).map((v,j)=>lerp(v,b[j+1],t))};
const KS=[[0,0,0,0],[5.4,0,0,0],[6.2,1.5,.66,.34],[7.2,2.4,1.55,1.0],[9,2.25,1.98,1.66],[12,2.05,1.92,1.75],[15,2.25,2.02,1.7],[16.5,2.7,1.95,1.2],[17.6,3.2,1.55,.62],[18.25,1.7,.5,.16],[18.65,0,0,0],[24,0,0,0]];
const KD=[[0,.020,.031,.064],[4.7,.020,.031,.064],[5.5,.09,.11,.20],[6.3,.26,.27,.39],[7.5,.42,.49,.64],[12,.56,.70,.88],[16.2,.50,.56,.66],[17.7,.36,.31,.38],[18.5,.17,.15,.27],[19.5,.036,.052,.105],[20.5,.020,.031,.064],[24,.020,.031,.064]];
const KI=[[5,0],[6.6,0],[8.6,1],[10.8,2],[13.2,3],[15.6,4],[17.6,5],[19,5]];
const KY=[/*h,dia,aurora,ocaso*/[0,0,0,0],[4.9,0,0,0],[5.9,0,.42,0],[6.8,.12,.72,0],[8.2,.74,.12,0],[9.2,.80,0,0],[15.6,.80,0,0],[17,.24,0,.46],[17.9,0,0,.56],[18.7,0,.05,.20],[19.5,0,.0,.0],[24,0,0,0]];
/*           broto prim verao chuva outono neve seca fogo cinzas */
const W={oc:[.18,0,0,1,.10,.72,0,.35,.62],rain:[0,0,0,1,0,0,0,0,0],snow:[0,0,0,0,0,1,0,0,0],ash:[0,0,0,0,0,0,0,0,.8],smoke:[0,0,0,0,0,0,0,.62,.26],mist:[.34,.16,.06,.30,.20,.24,.03,.10,.20],haze:[.0009,.0006,.0005,.0021,.0008,.0024,.0009,.0016,.0032],wind:[.55,.6,.65,1.7,1.15,.55,.85,1.6,.45],exp:[.98,1.02,1.22,1.32,1.22,.74,.86,1.02,1.45],leaf:[0,0,0,0,1,0,.25,0,0],fly:[.5,1,.7,0,0,0,0,0,0],bird:[.7,1,1,0,1,.25,.8,0,0],ff:[.3,.7,1,0,.15,0,0,0,0]};
const wx=(k,p)=>{const a=W[k],i=Math.floor(p)%9,f=p-Math.floor(p);return lerp(a[i],a[(i+1)%9],ss(.08,.92,f))};
function seg(p){p=mod(p,9);if(p>=6&&p<8)return{a:6,b:7,m:(p-6)/2,mode:1};const i=Math.floor(p),f=p-i,t=clamp((f-.10)/.80,0,1);const a=i<7?i:7,b=i===8?0:i+1;return{a,b,m:t*t*(3-2*t),mode:b===5?2:b===0||b===1?3:0}}
/* ---------- estado */
const Q=new URLSearchParams(location.search);
const S={p:+(Q.get('p')??1),h:+(Q.get('h')??7.6),play:!Q.has('p'),pv:0,hv:0,tp:null,panx:0,pany:0,mx:0,my:0,drag:0};
let T=+(Q.get('t')??12),flash=0,bolt=[900,1],nextF=3,fps=60,scale=1;
/* ---------- fbo */
let FB={},vw=0,vh=0;
function rt(w,h){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,hf?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,hf?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}}
function size(){const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,small?1.6:2,Math.sqrt((small?2.2e6:5.2e6)/(w*h))),cw=Math.round(w*dpr),ch=Math.round(h*dpr);if(cv.width!==cw)cv.width=cw;if(cv.height!==ch)cv.height=ch;vw=w;vh=h;let iw=cv.width,ih=cv.height;const lim=(small?1.0e6:2.1e6)*scale,k=Math.min(1,Math.sqrt(lim/(iw*ih)));iw=Math.round(iw*k);ih=Math.round(ih*k);
 for(const k in FB){gl.deleteTexture(FB[k].t);gl.deleteFramebuffer(FB[k].f)}FB={m:rt(iw,ih),a:rt(iw>>2,ih>>2),a2:rt(iw>>2,ih>>2),b:rt(iw>>4,ih>>4),b2:rt(iw>>4,ih>>4)}}
addEventListener('resize',size);size();
/* ---------- projeção mundo→pixel (mesma câmera do Blender) */
const F=1111.1;function proj(x,y,z){const X=x*.99966+y*.02618,Y=-x*.02618+y*.99966,zz=z-1.75,Z=Y*.99961+zz*.02792,V=-Y*.02792+zz*.99961;return[800+F*X/Z,450-F*V/Z,Z]}
/* ---------- sprites */
const MX=700,buf=new Float32Array(MX*12);let ns=0;const vb=gl.createBuffer(),va=gl.createVertexArray();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,buf.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,i*16);gl.vertexAttribDivisor(i,1)}const v0=gl.createVertexArray();
const put=(x,y,w,h,r,ty,d,e,cr,cg,cb,a)=>{if(ns>=MX||a<.004)return;buf.set([x,y,w,h,r,ty,d,e,cr,cg,cb,a],ns*12);ns++};
const R=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)};
const thr=(x,y)=>.06+.84*(1-Math.sqrt(clamp((y-2)/78,0,1)))+.05*Math.sin(x*.35+1.3)+.03*Math.sin(x*.9+y*.4);
const FP=AS.fire.map((q,i)=>({x:q[0],y:q[1],z:q[2],h:q[3],k:q[4],t:thr(q[0],q[1])+(q[4]?.02:0),s:proj(q[0],q[1],q[2]),o:R(i,3)*64,v:.8+R(i,5)*.5,f:R(i,6)<.5?-1:1}));
function sprites(p,sg,amb,day,L){ns=0;const nite=1-day;
 // folhas caindo
 const lf=wx('leaf',p);if(lf>.02)for(let i=0;i<70;i++){if(R(i,1)>lf)continue;const d=4+R(i,2)*15,k=F/d,per=7+R(i,3)*7,a=(T/per+R(i,4))%1,wd=wx('wind',p);const x0=(R(i,5+Math.floor(T/per+R(i,4)))*2-1)*d*.8,X=x0+(a-.5)*wd*3.2+Math.sin(T*1.4+i)*.25,Z=5.2*(1-a)-.2;const s=proj(X,d,Z);const c=[[.62,.22,.03],[.66,.36,.05],[.40,.14,.03],[.55,.28,.05]][i&3];put(s[0],s[1],k*.10,k*.10,T*(1+R(i,8)*2)+i,2,s[2],1+2.2*Math.abs(Math.sin(T*(2+R(i,9)*2)+i)),c[0]*amb[0],c[1]*amb[1],c[2]*amb[2],Math.min(1,a*12,(1-a)*9))}
 // pássaros
 const bd=wx('bird',p)*day;if(bd>.05)for(let g=0;g<2;g++){const per=46+g*21,ph=(T/per+g*.43)%1,dir=g?-1:1,x=dir>0?-200+ph*2000:1800-ph*2000,y=120+g*70+Math.sin(ph*7+g)*36;for(let i=0;i<(g?5:8);i++){const s=(i&1?1:-1)*Math.ceil(i/2),X=x-dir*Math.abs(s)*24+Math.sin(T*.6+i)*5,Y=y+s*9+Math.cos(T*.5+i*2)*4;const fl=Math.sin(T*(8.2+R(i,2)*1.6)+i*1.3)*(Math.sin(T*.7+i*.9)>-.2?1:.15);put(X,Y,20+g*4,20+g*4,dir*.05,3,900,-fl,.02,.022,.028,bd*.85)}}
 // borboletas
 const bf=wx('fly',p)*ss(.35,.8,day);if(bf>.05)for(let i=0;i<7;i++){const d=3.4+R(i,1)*5,t=T*.32+i*9,X=(1.2+R(i,2)*2.6)*d/5+Math.sin(t*1.3)*.7+Math.sin(t*3.1)*.2,Z=.55+R(i,3)*.5+Math.sin(t*2.1)*.25+Math.abs(Math.sin(T*9+i))*.03;const s=proj(X,d,Z),k=F/s[2];const c=[[1.,.55,.10],[.95,.92,.80],[.35,.55,.95],[1.,.82,.20]][i&3];put(s[0],s[1],k*.085,k*.075,Math.sin(t*1.7)*.6,4,s[2],Math.abs(Math.sin(T*9+i*2))*.95+.05,c[0]*amb[0]*1.1,c[1]*amb[1]*1.1,c[2]*amb[2]*1.1,bf)}
 // vaga-lumes
 const ff=wx('ff',p)*ss(.5,.95,nite);if(ff>.05)for(let i=0;i<46;i++){const d=4+R(i,1)*16,t=T*.16+i*5.1;const X=(R(i,2)*2-1)*d*.75+Math.sin(t*1.7)*.8,Z=.35+R(i,3)*1.5+Math.sin(t*2.3+i)*.35;const s=proj(X,d,Z),k=F/s[2],bl=Math.pow(Math.max(0,Math.sin(T*(1.1+R(i,4))+i*2.4)),3);put(s[0],s[1],k*.21,k*.21,0,5,s[2],0,1.5,2.1,.35,bl*ff*.9)}
 // fogo
 let heat=0;if(sg.mode===1){const b=sg.m;for(let i=0;i<FP.length;i++){const q=FP[i],a=b-q.t,e=ss(-.02,.025,a)*(1-ss(.07,.16,a));if(e<.01)continue;heat+=e*q.h/(q.y+4);const k=F/q.s[2],h=q.h*(.45+.55*e)*(1+.12*Math.sin(T*3+i))*(q.y>30?.75:q.k?1.25:1.6),w=h*.97;const wd=.10*Math.sin(T*.9+q.x*.2);put(q.s[0],q.s[1]+k*h*.05,w*k*q.f,h*k,wd,0,q.k?q.s[2]-Math.min(5,q.s[2]*.22):q.s[2],(T*30*q.v+q.o)%64,1,1,1,e*.95)}
  // brasas voando
  const n=Math.min(170,heat*60);for(let i=0;i<n;i++){const q=FP[Math.floor(R(i,7)*FP.length)],e0=b-q.t;if(e0<-.01||e0>.2)continue;const per=2.2+R(i,1)*2.8,a=(T/per+R(i,2))%1;const X=q.x+Math.sin(a*6+i)*.35+a*1.6,Z=q.z+.3+a*(2.6+R(i,3)*4.5);const s=proj(X,q.y,Z),k=F/s[2],r=Math.max(2.4,k*.045);const f=(1-a)*(.6+.4*Math.sin(T*20+i*3));put(s[0]+Math.sin(T*3+i)*4,s[1],r*2,r*2,0,1,s[2]-1,0,5.5,1.5+f,.22,f)}}
 const as=wx('ash',p);if(as>.3)for(let i=0;i<34;i++){const d=5+R(i,1)*18,per=5+R(i,2)*6,a=(T/per+R(i,3))%1;const s=proj((R(i,4)*2-1)*d*.75+a*1.2,d,-.1+a*2.4),k=F/s[2];const f=Math.sin(a*3.14)*(.55+.45*Math.sin(T*9+i*5));put(s[0],s[1],Math.max(4,k*.06),Math.max(4,k*.06),0,1,s[2]-.5,0,3.6,.8,.10,f*as*.6)}
 L.heat=heat;gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,buf.subarray(0,ns*12))}
/* ---------- quadro */
const bind=(u,t,tg,l)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(tg,t);gl.uniform1i(l,u)};
const TA=gl.TEXTURE_2D_ARRAY,T2=gl.TEXTURE_2D,sc8=st=>{const a=AS.sc[ST[st]].slice();while(a.length<8)a.push(0);return a};
let L={heat:0},cur={};
function frame(dt){
 const p=mod(S.p,9),h=mod(S.h,24),sg=seg(p);const oc=wx('oc',p),smoke=wx('smoke',p)*(sg.mode===1?ss(.04,.35,sg.m):1),rain=wx('rain',p),snow=wx('snow',p),ash=wx('ash',p),wind=wx('wind',p)*(1+.35*Math.sin(T*.31)*Math.sin(T*.13));
 want([sg.a,sg.b,sg.m>.4?(sg.b+1)%8:(sg.a+7)%8]);
 const si=slot.findIndex(s=>s.st===sg.a),sj=slot.findIndex(s=>s.st===sg.b);for(const s of slot)s.k=s.ok?Math.min(1,s.k+(window.__TEST?1:dt*2.5)):0;
 let sun=key(KS,h),dome=key(KD,h),fi=key(KI,h)[0];const night=h<12?1-ss(4.8,6.3,h):ss(18.2,19.8,h),day=1-night;
 // lua
 let moon=0,mu=0;const hm=h>12?h-19.3:h+4.7;if(hm>0&&hm<9.6){mu=hm/9.6;moon=Math.min(1,mu*7,(1-mu)*7);if(sun[0]<.001){fi=1+mu*2.6;sun=[.115*moon,.165*moon,.285*moon]}}
 const cut=1-.94*oc,sk=1-.55*smoke;sun=sun.map((v,i)=>v*cut*sk*(smoke>0?[1,1-.22*smoke,1-.45*smoke][i]:1));
 const g=dome[0]*.3+dome[1]*.55+dome[2]*.15;dome=dome.map((v,i)=>lerp(v,g*1.32,oc*.75)*(1-.25*smoke)*(smoke?[1.06,1-.10*smoke,1-.30*smoke][i]:1));
 const i0=Math.min(5,Math.floor(fi)),i1=Math.min(5,i0+1),f1=i1===i0?0:fi-i0;
 // raios
 if(!window.__TEST){if(rain>.6){nextF-=dt;if(nextF<0){flash=1;nextF=5+Math.random()*9;bolt=[760+Math.random()*420,Math.random()*90];AU.thunder()}}flash=flash>.01?flash*Math.exp(-dt*(4+Math.random()*7))*(Math.random()<.12?1.7:1):0;flash=Math.min(flash,1.1)}else flash=flash||0;
 const fl=.80+.14*Math.sin(T*11.3)+.09*Math.sin(T*23.7+1)+.06*Math.sin(T*37.1);
 const fe=sg.mode===1?ss(.03,.30,sg.m)*(1-ss(.86,1.0,sg.m)):0,fA=[1.0*fe*fl,.33*fe*fl,.065*fe*fl].map(v=>v*(sg.a===6?1:0));
 const em=ss(6.8,8,p)*(1-ss(8.05,8.75,p))*(.05+.32*night),fB=sg.b===7?[1.1*(fe+em)*fl,.33*(fe+em)*fl,.06*(fe+em)*fl]:[0,0,0];let FA=fA,FBc=fB;if(sg.a===7)FA=[2.0*em*fl,.62*em*fl,.12*em*fl];
 if(sg.a===3)FA=[flash*3.2,flash*3.8,flash*5.];if(sg.b===3)FBc=[flash*3.2,flash*3.8,flash*5.];
 const ky=key(KY,h),oc2=ss(.05,.85,oc);const ln=(.9*dome[0]+dome[1]+.8*dome[2])/2.7;
 const skD=[.80,.95,1.14].map(v=>v*ky[0]*(1-oc2)),skA=[1.05,.88,.92].map(v=>v*ky[1]*(1-oc2)),skO=[1.12,.90,.84].map(v=>v*ky[2]*(1-oc2)),skN=[.92,.98,1.08].map(v=>v*oc2*ln*1.05*(1-.42*rain));
 const amb=[0,1,2].map(i=>dome[i]*1.15+sun[i]*.22+fe*[.30,.09,.02][i]);
 let fc=[0,1,2].map(i=>dome[i]*[.98,1.02,1.06][i]+sun[i]*(h>16||h<8?.10:.04));if(night>.5&&moon)fc=fc.map((v,i)=>v+[.006,.010,.018][i]*moon*(1-oc));
 fc=fc.map((v,i)=>lerp(v,v*[1.08,.86,.66][i]*.92+fe*fl*[.105,.030,.008][i],smoke));
 const cov=Math.max(cv.width/cv.height/(16/9),0),zoom=.972;let sx=1,sy=1;if(cov<1)sx=cov;else sy=1/cov;sx*=zoom;sy*=zoom;const mx=(1-sx)/2,my=(1-sy)/2;const room=Math.max(0,mx-.014);S.panx=clamp(S.panx,-room,room);
 const off=[mx+S.panx+(cov<.8?.06*(room>.07?1:0):0),clamp(my*(cov>1.02?.75:1),0,1-sy)],par=[S.mx*.0085,S.my*.004];
 const el=h>15.6?key([[15.6,30],[17.6,11],[18.7,2.2]],h)[0]:-9,az=key([[15.6,3],[17.6,5],[18.7,5.8]],h)[0],sp=[800+F*Math.tan((az+1.5)/57.3),450-F*Math.tan((el-1.6)/57.3)],son=h>15.6&&h<18.8?ss(15.7,16.4,h)*(1-ss(18.45,18.75,h)):0;
 gl.disable(gl.BLEND);gl.bindVertexArray(v0);let U=PS.u;gl.useProgram(PS.p);gl.bindFramebuffer(gl.FRAMEBUFFER,FB.m.f);gl.viewport(0,0,FB.m.w,FB.m.h);
 bind(0,tHi,TA,U.uHi);bind(1,tLo,TA,U.uLo);bind(2,tAH,TA,U.uAuxH);bind(3,tAL,TA,U.uAuxL);bind(5,tSk,TA,U.uSky);
 gl.uniform2f(U.uRes,FB.m.w,FB.m.h);gl.uniform2fv(U.uOff,off);gl.uniform2f(U.uScl,sx,sy);gl.uniform2fv(U.uPar,par);gl.uniform1f(U.T,T);
 gl.uniform2i(U.uSt,sg.a,sg.b);gl.uniform2i(U.uSlot,Math.max(si,0),Math.max(sj,0));gl.uniform2f(U.uHiK,si<0?0:slot[si].k,sj<0?0:slot[sj].k);gl.uniform1fv(U.uScA,sc8(sg.a));gl.uniform1fv(U.uScB,sc8(sg.b));
 gl.uniform2i(U.uSi,i0,i1);gl.uniform3fv(U.uS0,sun.map(v=>v*(1-f1)));gl.uniform3fv(U.uS1,sun.map(v=>v*f1));gl.uniform3fv(U.uDome,dome);gl.uniform3fv(U.uFogA,FA);gl.uniform3fv(U.uFogB,FBc);gl.uniform1f(U.uMix,sg.m);gl.uniform1i(U.uMode,sg.mode);const wk=s=>s===5?0:s===6?0:1;gl.uniform2f(U.uWatK,wk(sg.a),wk(sg.b));
 gl.uniform1f(U.uWind,wind);gl.uniform1f(U.uRain,rain>.02?rain:0);gl.uniform1f(U.uSnow,snow);gl.uniform1f(U.uAsh,ash);gl.uniform1f(U.uOc,oc);gl.uniform1f(U.uNight,night);gl.uniform1f(U.uSmoke,smoke);gl.uniform1f(U.uFlash,flash*rain);
 const dawn=Math.exp(-Math.pow((h-6.4)/1.5,2))+.35*Math.exp(-Math.pow((h-19)/1.6,2));gl.uniform1f(U.uMistK,clamp(wx('mist',p)*(.55+1.9*dawn),0,.95));gl.uniform1f(U.uHaze,wx('haze',p)*(1+.8*dawn));gl.uniform3fv(U.uFogC,fc);gl.uniform3fv(U.uSkyD,skD);gl.uniform3fv(U.uSkyA,skA);gl.uniform3fv(U.uSkyO,skO);gl.uniform3fv(U.uSkyN,skN);gl.uniform3fv(U.uAmb,amb.map(v=>v+flash*rain*.8));
 gl.uniform4f(U.uSkySc,AS.sky.dia,AS.sky.aurora,AS.sky.ocaso,AS.sky.nublado);gl.uniform4f(U.uSunP,sp[0],sp[1],son,9.5);gl.uniform3f(U.uSunC,2.6,h>17?lerp(1.7,.75,ss(17,18.4,h)):1.9,h>17?lerp(.9,.18,ss(17,18.4,h)):1.3);
 gl.uniform4f(U.uMoonP,850+mu*330,372-Math.sin(mu*3.14)*245,moon*night,0);gl.uniform2fv(U.uBolt,bolt);
 
 gl.drawArrays(gl.TRIANGLES,0,3);
 sprites(p,sg,amb.map((v,i)=>v+sun[i]*.35),day*(1-oc*.6),L);
 if(ns){U=PR.u;gl.useProgram(PR.p);gl.bindVertexArray(va);bind(0,tFi,T2,U.uFire);bind(2,tAH,TA,U.uAuxH);bind(3,tAL,TA,U.uAuxL);const q=sg.mode===1?0:sg.m>.5,s=q?sg.b:sg.a,sl=q?sj:si;gl.uniform1i(U.uS,s);gl.uniform1i(U.uSl,Math.max(sl,0));gl.uniform1f(U.uHk,sl<0?0:slot[sl].k);gl.uniform1f(U.T,T);gl.uniform2fv(U.uOff,off);gl.uniform2f(U.uScl,sx,sy);gl.uniform2fv(U.uPar,par);
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,ns);gl.disable(gl.BLEND);gl.bindVertexArray(v0)}
 // bloom
 U=PD.u;gl.useProgram(PD.p);const pass=(src,dst,m,d)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,dst.f);gl.viewport(0,0,dst.w,dst.h);bind(0,src.t,T2,U.uC);gl.uniform1f(U.uM,m);gl.uniform2f(U.uE,1/src.w,1/src.h);gl.uniform2fv(U.uD,d||[0,0]);gl.drawArrays(gl.TRIANGLES,0,3)};
 pass(FB.m,FB.a,0);pass(FB.a,FB.a2,1,[1/FB.a.w,0]);pass(FB.a2,FB.a,1,[0,1/FB.a.h]);pass(FB.a,FB.b2,1,[1/FB.b.w,0]);pass(FB.b2,FB.b,1,[0,1/FB.b.h]);
 U=PP.u;gl.useProgram(PP.p);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);bind(0,FB.m.t,T2,U.uC);bind(1,FB.a.t,T2,U.uB1);bind(2,FB.b.t,T2,U.uB2);gl.uniform2f(U.uRes,cv.width,cv.height);gl.uniform2f(U.uIR,FB.m.w,FB.m.h);
 gl.uniform1f(U.uExp,wx('exp',p)*lerp(1,1.75,night)*lerp(1,.92,fe));gl.uniform1f(U.T,T);gl.uniform1f(U.uNight,night*(1-fe*.9));gl.uniform1f(U.uSharp,.55);gl.uniform1f(U.uRay,son*(1-oc)*(1-smoke*.5));gl.uniform2f(U.uSunS,(sp[0]/1600-off[0])/sx,1-(sp[1]/900-off[1])/sy);gl.uniform3f(U.uRayC,1.,.62,.30);gl.drawArrays(gl.TRIANGLES,0,3);
 cur.p=p;cur.h=h;cur.rain=rain;cur.wind=wind;cur.fire=fe;cur.night=night;cur.wat=wk(sg.a)*(1-sg.m)+wk(sg.b)*sg.m;cur.life=wx('bird',p);cur.ff=wx('ff',p)}
/* ---------- som: gravações reais (CC0) */
const AU=(()=>{let ac,on=false,out,an,ready=null;const G={},B={},BED=['rain','wind','fire','river','forest','night','dawn','storm'];
 const dec=async k=>{const b=atob(AS.snd[k]),a=new Uint8Array(b.length);for(let i=0;i<a.length;i++)a[i]=b.charCodeAt(i);AS.snd[k]=null;return ac.decodeAudioData(a.buffer)};
 // emenda invisível: o fim se funde ao começo
 const loop=b=>{const r=b.sampleRate,p=Math.floor(r*.06),n=b.length-2*p,x=Math.floor(r*2.5),m=n-x,o=ac.createBuffer(b.numberOfChannels,m,r);for(let c=0;c<b.numberOfChannels;c++){const s=b.getChannelData(c),d=o.getChannelData(c);for(let i=0;i<m;i++)d[i]=s[p+i];for(let i=0;i<x;i++){const t=i/x*Math.PI/2;d[i]=s[p+i]*Math.sin(t)+s[p+m+i]*Math.cos(t)}}return o};
 const bed=(k,b,rate=1,lp=0)=>{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=true;s.playbackRate.value=rate;g.gain.value=0;if(lp){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;s.connect(f);f.connect(g)}else s.connect(g);g.connect(out);s.start(0,Math.random()*b.duration*.9);G[k]=g};
 const mk=()=>{ac=new(window.AudioContext||webkitAudioContext)();out=ac.createGain();out.gain.value=0;const c=ac.createDynamicsCompressor();c.threshold.value=-10;c.ratio.value=6;an=ac.createAnalyser();out.connect(c);c.connect(an);an.connect(ac.destination);
  ready=Promise.all(Object.keys(AS.snd).map(async k=>{try{const b=await dec(k);if(BED.includes(k)){const l=loop(b);bed(k,l);if(k==='fire')bed('roar',l,.52,420)}else B[k]=b}catch(e){console.error('som',k,e)}}))};
 const set=(k,v)=>G[k]&&G[k].gain.setTargetAtTime(v,ac.currentTime,.45);
 const one=(k,vol,dl=0,lp=0,pan=0)=>{if(!on||!B[k])return;const s=ac.createBufferSource(),g=ac.createGain(),q=ac.createStereoPanner();s.buffer=B[k];s.playbackRate.value=.93+Math.random()*.14;g.gain.value=vol;q.pan.value=pan;let n=s;if(lp){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;s.connect(f);n=f}n.connect(q);q.connect(g);g.connect(out);s.start(ac.currentTime+dl)};
 let ow=7,wf=9;const NI=[.55,.9,1,0,.55,0,.75,0,0],BI=[.7,1,.9,0,.55,.08,.35,0,0],mixw=(a,p)=>{const i=Math.floor(p)%9,f=p-Math.floor(p);return lerp(a[i],a[(i+1)%9],ss(.08,.92,f))};
 return{get on(){return on},get ready(){return ready},rms(){const d=new Float32Array(2048);an.getFloatTimeDomainData(d);let s=0;for(const v of d)s+=v*v;return 20*Math.log10(Math.sqrt(s/2048)+1e-9)},gains(){return Object.fromEntries(Object.entries(G).map(([k,g])=>[k,+g.gain.value.toFixed(2)]))},
  toggle(){on=!on;if(on&&!ac)mk();if(on){ac.resume();out.gain.cancelScheduledValues(0);out.gain.setTargetAtTime(2.1,ac.currentTime,.5)}else{out.gain.setTargetAtTime(0,ac.currentTime,.15);setTimeout(()=>on||ac.suspend(),900)}return on},
  thunder(){const near=Math.random()<.45,p=Math.random()*1.2-.6;near?one(Math.random()<.5?'t1':'t2',.75,.25+Math.random()*.5,0,p):one(Math.random()<.5?'t3':'t4',.8,1.2+Math.random()*2,0,p)},
  tick(dt){if(!on||!ac)return;const{p,h,rain,wind,fire,night,wat}=cur,day=1-night,dry=1-rain,snow=wx('snow',p),ash=wx('ash',p),bi=mixw(BI,p)*dry*(1-fire),dw=Math.exp(-Math.pow((h-6.2)/1.3,2));
   set("rain",.8*rain);set('storm',.55*snow+.24*ash);set('wind',clamp(.05+.36*wind,0,.7)*(1-.75*snow)*(1-.6*ash)*(1-.35*rain));set('river',.42*wat*(1+.5*rain)*(1-.4*ash));set('forest',.85*bi*day*(1-.7*dw));set('dawn',1.0*bi*dw);set('night',.95*mixw(NI,p)*night*dry);set('fire',1.15*fire);set('roar',1.7*fire*fire);
   if(night>.7&&rain<.2&&fire<.1){if((ow-=dt)<0){ow=14+Math.random()*22;if(p<3||(p>3.5&&p<6.2))one('owl',.10,0,2600,Math.random()*1.4-.7)}if(snow>.5&&(wf-=dt)<0){wf=30+Math.random()*30;one('wolf',.085,0,1500,Math.random()*1.2-.6)}}}}})();
/* ---------- roda */
const dial=$('#dial'),rS=$('#rs'),rH=$('#rh'),nm=$('#nm'),hr=$('#hr'),bp=$('#play'),bs=$('#snd');let lastN='',lastH='';
function ui(){const p=mod(S.p,9),h=mod(S.h,24);rS.style.transform=`rotate(${-S.p*40}deg)`;rH.style.transform=`rotate(${-S.h*15}deg)`;const i=Math.round(p)%9,n=NM[i];if(n!==lastN){nm.textContent=lastN=n;document.querySelectorAll('#rs .it').forEach((e,k)=>e.classList.toggle('on',k===i));rS.setAttribute('aria-valuenow',i);rS.setAttribute('aria-valuetext',n)}
 const m=Math.floor(h*12)*5,t=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');if(t!==lastH){hr.textContent=lastH=t;rH.setAttribute('aria-valuenow',Math.floor(h));rH.setAttribute('aria-valuetext',t)}}
let wt=0,lt2=0;const W0=$('#w'),wake=(l=1)=>{W0.classList.remove('idle');clearTimeout(wt);wt=setTimeout(()=>g?wake():W0.classList.add('idle'),3500);if(l){W0.classList.add('lab');clearTimeout(lt2);lt2=setTimeout(()=>g||W0.classList.remove('lab'),2600)}};
const setPlay=v=>{S.play=v;bp.setAttribute('aria-pressed',v);bp.setAttribute('aria-label',v?'Pausar o tempo':'Deixar o tempo correr')};
let g=null;const ctr=()=>{const r=dial.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2,r.width/2]};
dial.addEventListener('pointerdown',e=>{const[x,y,R]=ctr(),d=Math.hypot(e.clientX-x,e.clientY-y)/R;if(d>1.06||d<.36)return;g={r:d>.67?'p':'h',a:Math.atan2(e.clientY-y,e.clientX-x),mv:0,t:performance.now(),el:e.target.closest('.it')};dial.setPointerCapture(e.pointerId);setPlay(false);S.pv=S.hv=0;S.tp=null;dial.classList.add('g');wake();e.preventDefault()});
dial.addEventListener('pointermove',e=>{if(!g)return;const[x,y]=ctr(),a=Math.atan2(e.clientY-y,e.clientX-x);let d=a-g.a;d=Math.atan2(Math.sin(d),Math.cos(d));g.a=a;g.mv+=Math.abs(d);const n=performance.now(),dt=Math.max(8,n-g.t)/1000;g.t=n;const deg=d*57.2958;if(g.r==='p'){S.p-=deg/40;S.pv=lerp(S.pv,-deg/40/dt,.4)}else{S.h-=deg/15;S.hv=lerp(S.hv,-deg/15/dt,.4)}});
const end=()=>{if(!g)return;if(g.mv<.02&&g.el)go(+g.el.dataset.i);if(performance.now()-g.t>90)S.pv=S.hv=0;g=null;dial.classList.remove('g');wake()};dial.addEventListener('pointerup',end);dial.addEventListener('pointercancel',end);
function go(i){let d=mod(i-S.p,9);if(d>4.5)d-=9;S.tp=S.p+d;setPlay(false);wake()}
addEventListener('wheel',e=>{if(e.ctrlKey)return;const d=clamp(e.deltaY||e.deltaX,-120,120)/120;S.tp=null;if(e.shiftKey||(e.target.closest&&e.target.closest('#rh')))S.hv+=d*2.2;else S.pv+=d*.42;setPlay(false);wake()},{passive:true});
addEventListener('keydown',e=>{const k=e.key;if(e.target.tagName==='BUTTON'&&(k===' '||k==='Enter'))return;if(k==='ArrowRight')go(mod(Math.round(S.p)+1,9));else if(k==='ArrowLeft')go(mod(Math.round(S.p)-1,9));else if(k==='ArrowUp'){S.h+=.5;setPlay(false);wake()}else if(k==='ArrowDown'){S.h-=.5;setPlay(false);wake()}else if(k===' ')setPlay(!S.play);else if(k==='h'||k==='H')document.body.classList.toggle('clean');else if(k==='m'||k==='M')bs.click();else return;e.preventDefault()});
bp.onclick=()=>setPlay(!S.play);bs.onclick=()=>{const v=AU.toggle();bs.setAttribute('aria-pressed',v);bs.setAttribute('aria-label',v?'Desligar som':'Ligar som')};
let ld=null;cv.addEventListener('pointerdown',e=>{ld=[e.clientX,e.clientY,0]});addEventListener('pointerup',()=>{if(ld&&ld[2]<6)document.body.classList.toggle('clean');ld=null});
addEventListener('pointermove',e=>{wake(0);if(ld){const dx=e.clientX-ld[0];ld[2]+=Math.abs(dx);S.panx-=dx/(vh*16/9);ld[0]=e.clientX}else if(e.pointerType==='mouse'){S.tx=(e.clientX/vw-.5)*2;S.ty=(e.clientY/vh-.5)*2}});
/* ---------- vidro: lente que entorta o que está atrás (Chromium); nos outros, vidro fosco */
{const gs=[...document.querySelectorAll('.gl')];if(navigator.userAgentData&&navigator.userAgentData.brands.some(b=>b.brand==='Chromium')){const n=112,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),d=x.createImageData(n,n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=(i+.5)/n*2-1,v=(j+.5)/n*2-1,r=Math.min(1,Math.hypot(u,v)),k=Math.pow(r,3.4)*Math.sqrt(1-Math.pow(r,14)*.55),q=(j*n+i)*4;d.data[q]=127.5-127.5*k*u/(r||1);d.data[q+1]=127.5-127.5*k*v/(r||1);d.data[q+2]=128;d.data[q+3]=255}x.putImageData(d,0,0);$('#lmap').setAttribute('href',c.toDataURL());gs.forEach(g=>g.classList.add('lg'))}
 addEventListener('pointermove',e=>{for(const g of gs){const r=g.getBoundingClientRect();g.style.setProperty('--a',Math.atan2(e.clientY-r.top-28,e.clientX-r.left-28)*57.3+90+'deg')}},{passive:true})}
/* ---------- laço */
let lt=0,acc=0,cnt=0;const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;if(calm)S.play=false;
function step(dt){T+=dt;if(S.play){S.p+=dt*.052;S.h+=dt*.62}else{S.p+=S.pv*dt;S.h+=S.hv*dt;const k=Math.exp(-dt*2.6);if(!g){S.pv*=k;S.hv*=k}if(S.tp!==null){const d=S.tp-S.p;S.p+=clamp(d*dt*1.6,-dt*.75,dt*.75);if(Math.abs(d)<.002){S.p=S.tp;S.tp=null}}}
 const q=1-Math.exp(-dt*2.5);S.mx+=((S.tx||0)-S.mx)*q;S.my+=((S.ty||0)-S.my)*q;frame(dt);ui();AU.tick(dt)}window.__AU=AU;
// nitidez automática: só mede fora dos carregamentos, exige lentidão repetida e volta a subir quando sobra folga
let t0=1e12,bad=0,good=0,lim=1.6;const setScale=v=>{scale=v;size();frame(0)};
function tune(f){if(f<32){good=0;if(++bad>=2&&scale>.4){bad=0;lim=scale/1.25;setScale(Math.max(.4,scale/1.25))}}else if(f>52){bad=0;if(++good>=2&&scale*1.25<=lim+.01){good=0;setScale(scale*1.25)}}else bad=good=0}
window.__q=()=>({scale:+scale.toFixed(2),render:[FB.m.w,FB.m.h],tela:[cv.width,cv.height]});
function loop(t){if(t0>1e11)t0=t;const dt=Math.min(.1,(t-lt)/1000||.016);lt=t;step(dt);acc+=dt;cnt++;if(busy||document.hidden||t-t0<4000){acc=cnt=0}else if(acc>2){tune(cnt/acc);acc=cnt=0}requestAnimationFrame(loop)}
(async()=>{const J=[];ST.forEach((n,st)=>{for(let l=0;l<8;l++)if(has(`${n}_${l}l`))J.push([`${n}_${l}l`,b=>up(tLo,st*8+l,b)]);J.push([`${n}_8l`,b=>up(tAL,st,b)])});['dia','aurora','ocaso','nublado'].forEach((k,i)=>J.push(['sky_'+k,b=>up(tSk,i,b)]));J.push(['fire',b=>{gl.bindTexture(T2,tFi);gl.texImage2D(T2,0,R8,gl.RGBA,gl.UNSIGNED_BYTE,b)}]);
 let k=0,q=0;const bar=$('#bar');await Promise.all(Array.from({length:6},async()=>{while(q<J.length){const j=J[q++];try{j[1](await bmp(j[0]))}catch(e){console.error(j[0],e);window.__ERR=j[0]+e}bar.style.transform=`scaleX(${++k/J.length})`}}));
 setPlay(S.play);ui();wake();$('#load').classList.add('off');document.body.classList.add('ready');if(window.__TEST){window.__shot=async(p,h,o={})=>{S.p=p;S.h=h;S.play=false;if(o.t)T=o.t;const a=seg(mod(p,9));for(let i=0;i<2;i++){const l=[a.a,a.b];for(const st of l){if(!slot.some(s=>s.st===st&&s.ok)){const j=slot.findIndex(s=>!l.includes(s.st));busy=true;await fill(j,st)}}}busy=true;flash=o.f||0;for(let i=0;i<2;i++){frame(1);}ui();return[gl.getError(),window.__ERR||'']};window.__ok=1}else requestAnimationFrame(loop)})().catch(e=>{$('#msg').textContent='Falhou ao carregar: '+e;console.error(e)});
