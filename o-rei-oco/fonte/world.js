// The land: made from a seed, worn down by running water, then crossed by paths. Everything else asks here how high the ground is.
export const S=2400,N=2048,CELL=S/N,LAKE=0;
const {floor,min,max,abs,sqrt,exp,hypot,PI,sin,cos,atan2}=Math;
export const clamp=(x,a,b)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const hash=s=>[...String(s)].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619),2166136261)>>>0;
export const W={seed:0,h:null,info:null,cover:null,sun:[0,0,0],pois:[],roads:[],trees:[],rocks:[],bushes:[]};
let K=0;const h2=(i,j)=>{let x=(Math.imul(i,374761393)+Math.imul(j,668265263)+K)|0;x=Math.imul(x^(x>>>13),1274126177);return((x^(x>>>16))>>>0)/4294967295};
const G2=Array.from({length:64},(_,i)=>[cos(i*PI/32),sin(i*PI/32)]);export const noise=(x,y)=>{const i=floor(x),j=floor(y),a=x-i,b=y-j,u=a*a*a*(a*(a*6-15)+10),v=b*b*b*(b*(b*6-15)+10),g=(I,J,p,q)=>{const e=G2[h2(I,J)*64|0];return e[0]*p+e[1]*q},p=g(i,j,a,b),q=g(i+1,j,a-1,b),r=g(i,j+1,a,b-1),t=g(i+1,j+1,a-1,b-1);return(p+(q-p)*u+(r-p)*v+(p-q-r+t)*u*v)*1.55};
export const fbm=(x,y,o=5)=>{let s=0,a=.5;for(let k=0;k<o;k++){s+=a*noise(x,y);const t=x;x=x*1.62+y*1.18+17.1;y=y*1.62-t*1.18-9.7;a*=.5}return s};
const ridge=(x,y,o=6)=>{let s=0,a=.5,w=1;for(let k=0;k<o;k++){let n=1-abs(noise(x,y));n*=n*w;w=clamp(n*1.7,0,1);s+=n*a;const t=x;x=x*1.62+y*1.18+31.7;y=y*1.62-t*1.18+5.3;a*=.5}return s};
// ---------- height anywhere, metres. the same four corners the graphics card reads
export const height=(x,z)=>{const u=clamp((x/S+.5)*N-.5,0,N-1.001),v=clamp((z/S+.5)*N-.5,0,N-1.001),i=floor(u),j=floor(v),a=u-i,b=v-j,H=W.h,k=j*N+i;return(H[k]*(1-a)+H[k+1]*a)*(1-b)+(H[k+N]*(1-a)+H[k+N+1]*a)*b};
export const normal=(x,z,e=1)=>{const a=(height(x-e,z)-height(x+e,z))/(2*e),b=(height(x,z-e)-height(x,z+e))/(2*e),l=1/hypot(a,1,b);return[a*l,l,b*l]};
export const IN=1024;export const infoAt=(x,z,c)=>{const i=clamp(floor((x/S+.5)*IN),0,IN-1),j=clamp(floor((z/S+.5)*IN),0,IN-1);return W.info[(j*IN+i)*4+c]/255};
const step=(say,t)=>(say(t),new Promise(r=>setTimeout(r,0)));
export async function make(seed,sun,say){
  W.seed=seed;K=hash(seed);W.sun=sun;const R=rng(K),n=512,c=S/n,sa=atan2(sun[0],sun[2]);let H=new Float32Array(n*n);
  await step(say,'Erguendo as montanhas');
  const ox=R()*900,oz=R()*900,lx=sin(sa)*330,lz=cos(sa)*330;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=(i+.5)*c-S/2,z=(j+.5)*c-S/2,wx=x+70*fbm(x*.0021+ox,z*.0021,3),wz=z+70*fbm(x*.0021,z*.0021+oz,3),r=hypot(wx,wz)/(S/2);
    let da=atan2(wx,wz)-sa;da-=2*PI*Math.round(da/2/PI);const gap=1-.90*exp(-((da/.62)**2)),ring=sst(.42,1.04,r)*gap;
    const m=ridge(wx*.0019+ox,wz*.0019+oz),hills=fbm(wx*.0052+oz,wz*.0052,5)*34+fbm(wx*.0017,wz*.0017+ox,3)*30;
    // the lake lies toward the sun and runs out through the gap, so that the light comes in over the water
    const al=(wx*sin(sa)+wz*cos(sa)),ac=wx*cos(sa)-wz*sin(sa),wide=170+.30*max(0,al-300)+60*noise(al*.006,3.3),lake=sst(1.25,.35,hypot(ac/wide,al<420?(al-420)/300:0));
    let y=24+hills+ring*(70+m*400);y=mix(y,-16-10*lake,lake);H[j*n+i]=y}
  await step(say,'Deixando a água esculpir o relevo');
  erode(H,n,150000,R,c);
  // ---------- onto the fine grid: rounded between the points, with the roughness that water is too coarse to leave
  await step(say,'Refinando o terreno');
  const F=W.h=new Float32Array(N*N),f=N/n,wt=t=>[(1-t)**3/6,(3*t**3-6*t*t+4)/6,(-3*t**3+3*t*t+3*t+1)/6,t**3/6];
  const tmp=new Float32Array(N*n);for(let j=0;j<n;j++)for(let i=0;i<N;i++){const u=(i+.5)/f-.5,k=floor(u),w=wt(u-k);let s=0;for(let a=0;a<4;a++)s+=w[a]*H[j*n+clamp(k-1+a,0,n-1)];tmp[j*N+i]=s}
  for(let j=0;j<N;j++){const u=(j+.5)/f-.5,k=floor(u),w=wt(u-k),r=[0,1,2,3].map(a=>clamp(k-1+a,0,n-1)*N);for(let i=0;i<N;i++)F[j*N+i]=w[0]*tmp[r[0]+i]+w[1]*tmp[r[1]+i]+w[2]*tmp[r[2]+i]+w[3]*tmp[r[3]+i]}
  const G=F.slice();for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const k=j*N+i,s=hypot(G[k+1]-G[k-1],G[k+N]-G[k-N])/(2*CELL),x=i*CELL,z=j*CELL;F[k]+=sst(.45,1.1,s)*((ridge(x*.045,z*.045,4)-.45)*6.5)+fbm(x*.09,z*.09,3)*.42*(1-sst(.3,.8,s))}
  // ---------- places and the ways between them
  await step(say,'Abrindo as trilhas');places(R,sa);
  await step(say,'Traçando a luz do sol');light(sun);
  await step(say,'Plantando a floresta');plant(R);return W}
// drops of rain that pick up earth where they run fast and leave it where they slow down
function erode(H,n,drops,R,c){const RAD=3,bx=[],bw=[];let bs=0;for(let y=-RAD;y<=RAD;y++)for(let x=-RAD;x<=RAD;x++){const w=max(0,RAD-hypot(x,y));if(w>0){bx.push(y*n+x);bw.push(w);bs+=w}}for(let i=0;i<bw.length;i++)bw[i]/=bs;for(let i=0;i<n*n;i++)H[i]/=c;
  for(let d=0;d<drops;d++){let x=RAD+1+R()*(n-2*RAD-3),y=RAD+1+R()*(n-2*RAD-3),dx=0,dy=0,v=1,w=1,s=0;for(let t=0;t<44;t++){const i=x|0,j=y|0,a=x-i,b=y-j,k=j*n+i,p=H[k],q=H[k+1],r=H[k+n],u=H[k+n+1],gx=(q-p)*(1-b)+(u-r)*b,gy=(r-p)*(1-a)+(u-q)*a,h0=p*(1-a)*(1-b)+q*a*(1-b)+r*(1-a)*b+u*a*b;
      dx=dx*.06-gx*.94;dy=dy*.06-gy*.94;const l=hypot(dx,dy)||1;dx/=l;dy/=l;x+=dx;y+=dy;if(x<RAD+1||y<RAD+1||x>n-RAD-2||y>n-RAD-2)break;
      const I=x|0,J=y|0,A=x-I,B=y-J,o=J*n+I,h1=H[o]*(1-A)*(1-B)+H[o+1]*A*(1-B)+H[o+n]*(1-A)*B+H[o+n+1]*A*B,dh=h1-h0,cap=max(-dh,.012)*v*w*4;
      if(s>cap||dh>0){const m=dh>0?min(dh,s):(s-cap)*.3;s-=m;H[k]+=m*(1-a)*(1-b);H[k+1]+=m*a*(1-b);H[k+n]+=m*(1-a)*b;H[k+n+1]+=m*a*b}
      else{const m=min((cap-s)*.3,-dh);for(let e=0;e<bx.length;e++)H[k+bx[e]]-=m*bw[e];s+=m}
      v=sqrt(max(.01,v*v-dh*4));w*=.985;if(h1*c<-6)break}}
  for(let i=0;i<n*n;i++)H[i]*=c}
const setH=(x,z,r,fn)=>{const i0=max(0,floor((x-r+S/2)/CELL)),i1=min(N-1,floor((x+r+S/2)/CELL)+1),j0=max(0,floor((z-r+S/2)/CELL)),j1=min(N-1,floor((z+r+S/2)/CELL)+1);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const X=(i+.5)*CELL-S/2,Z=(j+.5)*CELL-S/2,d=hypot(X-x,Z-z);if(d<r)W.h[j*N+i]=fn(W.h[j*N+i],d,X,Z)}};
const NAMES=['Vigília do Lago','Capela Partida','Arcos do Vento','Pedra dos Mortos','Torre Surda','Trono Vazio'];
function places(R,sa){const P=W.pois=[],slope=(x,z,r=14)=>{const h=height(x,z);let m=0;for(let k=0;k<8;k++)m=max(m,abs(height(x+cos(k*.785)*r,z+sin(k*.785)*r)-h));return m};
  const find=(cx,cz,spread,lo,hi)=>{let best=null,bs=1e9;for(let t=0;t<500;t++){const x=cx+(R()-.5)*spread*2,z=cz+(R()-.5)*spread*2,h=height(x,z);if(abs(x)>S/2-150||abs(z)>S/2-150||h<lo||h>hi)continue;if(P.some(p=>hypot(p.x-x,p.z-z)<190))continue;const s=slope(x,z)+hypot(x-cx,z-cz)*.012;if(s<bs){bs=s;best={x,z,h}}}return best};
  // he sets out behind the lake, looking over it into the sun
  const at=(a,d)=>[sin(sa+a)*d,cos(sa+a)*d];const st=find(...at(PI,170),130,6,45)||{x:0,z:0,h:height(0,0)};W.start=st;P.push({...st,name:'Marco Inicial',kind:'start',r:9});
  [[2.5,330],[-2.35,430],[1.55,520],[-1.5,600],[2.9,690],[-2.85,900]].forEach(([a,d],i)=>{const q=find(...at(a+(R()-.5)*.3,d),170,4,i===5?260:130)||find(0,0,900,4,300);if(q)P.push({...q,name:NAMES[i],kind:i===5?'boss':'shrine',tier:i,r:i===5?24:17})});
  for(const p of P)setH(p.x,p.z,p.r*2.1,(h,d)=>mix(p.h,h,sst(p.r*.75,p.r*2.1,d)));for(const p of P)p.h=height(p.x,p.z);
  // the cheapest way over the land, found on a coarse grid: slopes cost much, water more, ground already trodden little
  const n=300,c=S/n,g=new Float32Array(n*n),used=new Uint8Array(n*n),xy=i=>(i+.5)*c-S/2;for(let j=0;j<n;j++)for(let i=0;i<n;i++)g[j*n+i]=height(xy(i),xy(j));
  const way=(a,b)=>{const A=[a,b].map(p=>floor((p.z+S/2)/c)*n+floor((p.x+S/2)/c)),D=new Float32Array(n*n).fill(1e9),F=new Int32Array(n*n).fill(-1),hp=[[0,A[0]]],shut=new Uint8Array(n*n);D[A[0]]=0;const push=e=>{let i=hp.push(e)-1;while(i){const p=i-1>>1;if(hp[p][0]<=e[0])break;hp[i]=hp[p];i=p}hp[i]=e},pop=()=>{const t=hp[0],e=hp.pop();if(hp.length){let i=0;for(;;){let k=2*i+1;if(k>=hp.length)break;if(k+1<hp.length&&hp[k+1][0]<hp[k][0])k++;if(hp[k][0]>=e[0])break;hp[i]=hp[k];i=k}hp[i]=e}return t};
    while(hp.length){const[,k]=pop();if(shut[k])continue;shut[k]=1;if(k===A[1])break;const x=k%n,y=k/n|0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1],[2,1],[1,2],[-2,1],[-1,2],[2,-1],[1,-2],[-2,-1],[-1,-2]]){const X=x+dx,Y=y+dy;if(X<2||Y<2||X>n-3||Y>n-3)continue;const o=Y*n+X,l=hypot(dx,dy)*c,s=abs(g[o]-g[k])/l,q=D[k]+l*(1+(s*5.5)**2+(g[o]<1.8?60:0)+.5*noise(X*.13,Y*.13))*(used[o]?.35:1);if(q<D[o]){D[o]=q;F[o]=k;push([q+hypot(X-A[1]%n,Y-(A[1]/n|0))*c*.33,o])}}}
    const L=[];for(let k=A[1];k>=0;k=F[k]){L.push([xy(k%n),xy(k/n|0)]);used[k]=1}L.reverse();if(L.length<3)return;L[0]=[a.x,a.z];L[L.length-1]=[b.x,b.z];
    let Q=L;for(let t=0;t<3;t++){const o=[Q[0]];for(let i=0;i<Q.length-1;i++){const[p,q]=[Q[i],Q[i+1]];o.push([p[0]*.75+q[0]*.25,p[1]*.75+q[1]*.25],[p[0]*.25+q[0]*.75,p[1]*.25+q[1]*.75])}o.push(Q[Q.length-1]);Q=o}W.roads.push(Q)};
  W.roads=[];for(let i=1;i<P.length;i++){const a=P.slice(0,i).sort((u,v)=>hypot(u.x-P[i].x,u.z-P[i].z)-hypot(v.x-P[i].x,v.z-P[i].z))[0];way(a,P[i])}
  // trodden ground: distance to the nearest way, and the land pressed level across it
  const D=W.near=new Float32Array(IN*IN).fill(99),ci=S/IN;for(const L of W.roads){const hs=[];let q=L[0];const pts=[];for(const p of L){const l=hypot(p[0]-q[0],p[1]-q[1]),m=max(1,Math.ceil(l/1.2));for(let t=1;t<=m;t++)pts.push([mix(q[0],p[0],t/m),mix(q[1],p[1],t/m)]);q=p}for(const p of pts)hs.push(height(p[0],p[1]));const sm=hs.map((_,i)=>{let s=0,w=0;for(let k=-7;k<=7;k++){const h=hs[i+k];if(h!==undefined){s+=h;w++}}return s/w});
    pts.forEach((p,i)=>{if(i%2===0)setH(p[0],p[1],4.6,(h,d)=>mix(sm[i]-.05,h,sst(1.0,4.6,d)*.5+.5*sst(0,3,d)));const a=floor((p[0]+S/2)/ci),b=floor((p[1]+S/2)/ci);for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const I=a+x,J=b+y;if(I<0||J<0||I>=IN||J>=IN)continue;const d=hypot((I+.5)*ci-S/2-p[0],(J+.5)*ci-S/2-p[1]),k=J*IN+I;if(d<D[k])D[k]=d}})}}
// ---------- what the sun and the sky reach, worked out once. info: sun past the hills, sun past the trees, sky, trodden ground
function light(sun){const n=IN,I=W.info=new Uint8Array(n*n*4),c=S/n,H=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*2*N+i*2;H[j*n+i]=(W.h[k]+W.h[k+1]+W.h[k+N]+W.h[k+N+1])/4}
  const l=hypot(sun[0],sun[2]),dx=sun[0]/l,dz=sun[2]/l,up=sun[1]/l,at=(x,y)=>{const i=x|0,j=y|0,a=x-i,b=y-j,k=j*n+i;return(H[k]*(1-a)+H[k+1]*a)*(1-b)+(H[k+n]*(1-a)+H[k+n+1]*a)*b};
  const sky=new Float32Array((n/2)**2),m=n/2;for(let j=0;j<m;j++)for(let i=0;i<m;i++){const h=H[j*2*n+i*2];let s=0;for(let k=0;k<8;k++){const a=k*.7854+.2,x=cos(a),y=sin(a);let t=0;for(const d of[2,4,8,16,34,70]){const X=i*2+x*d,Y=j*2+y*d;if(X<0||Y<0||X>=n-1||Y>=n-1)break;t=max(t,(at(X,Y)-h)/(d*c))}s+=1-t/sqrt(1+t*t)}sky[j*m+i]=s/8}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,h=H[k]+.6;let v=1;for(let t=1.2,q=0;q<54;q++,t*=1.085,t+=.35){const X=i+dx*t,Y=j+dz*t;if(X<0||Y<0||X>=n-1||Y>=n-1)break;const d=t*c,e=(h+up*d-at(X,Y))/(d*.022+.35);if(e<v){v=e;if(v<-1)break}}
    I[k*4]=clamp(v*.5+.5,0,1)**1.0*255;I[k*4+1]=255;I[k*4+2]=clamp(sky[min(m-1,j>>1)*m+min(m-1,i>>1)],0,1)*255;I[k*4+3]=sst(2.7,.7,W.near[k])*255}
  for(const p of W.pois){const r=p.r*.95;for(let j=-20;j<=20;j++)for(let i=-20;i<=20;i++){const a=floor((p.x+S/2)/c)+i,b=floor((p.z+S/2)/c)+j;if(a<0||b<0||a>=n||b>=n)continue;const d=hypot(i,j)*c,k=(b*n+a)*4+3;I[k]=max(I[k],sst(r,r*.35,d)*190)}}}
export const SPECIES=['oak','ash','aspen','pine'];
function plant(R){const T=W.trees=[],B=W.bushes=[],Q=W.rocks=[],n=IN,I=W.info,C=W.cover=new Uint8Array(n*n*4),c=S/n,G=6.2,m=floor(S/G),dens=new Float32Array(n*n),clear=(x,z,r)=>!W.pois.some(p=>hypot(p.x-x,p.z-z)<p.r+r);
  const wood=(x,z,h,s)=>sst(-.02,.30,fbm(x*.0062+5,z*.0062+9,4)+.10+.22*sst(30,110,h)-.25*sst(150,215,h))*sst(.95,.55,s)*sst(1.2,3.2,h);
  for(let j=1;j<m-1;j++)for(let i=1;i<m-1;i++){const x=(i+R())*G-S/2,z=(j+R())*G-S/2,h=height(x,z);if(h<1.2||h>225)continue;const nn=normal(x,z,2.5),s=sqrt(1-nn[1]**2)/nn[1],k=floor((z+S/2)/c)*n+floor((x+S/2)/c),near=W.near[k],f=wood(x,z,h,s),r=R();
      if(near<3.4||!clear(x,z,4))continue;
      const alone=.012*sst(.6,.3,s);if(r<f*.44+alone){const p=fbm(x*.004+80,z*.004+3,3)+sst(45,130,h)*.6-.12,a=noise(x*.013+4,z*.013+44);let sp=p+.25*(R()-.5)>.12?3:a>.30?2:R()<.55?0:1;T.push({x,y:h,z,s:(.72+.62*R()**1.5)*(f<.1?1.15:1),a:R()*6.283,k:sp,v:R()*2|0,t:R(),lean:(R()-.5)*.09})}
      else if(r<f*.44+.05+.05*sst(.05,.3,f))B.push({x,y:h,z,s:.55+.8*R(),a:R()*6.283,k:R()*2|0,t:R()})
      if(R()<.030+.16*sst(.45,.9,s)+.05*sst(4,1.2,h))Q.push({x:x+2*R(),y:0,z:z+2*R(),s:.22+1.5*R()**3.4*(1+.9*sst(.4,.9,s)),a:R()*6.283,k:R()*4|0,t:R()})}
  for(const q of Q)q.y=height(q.x,q.z);
  // how closely they stand, and the long shade each throws over the ground
  const l=hypot(W.sun[0],W.sun[2]),dx=-W.sun[0]/l,dz=-W.sun[2]/l,dn=W.sun[1]/l,sh=new Float32Array(n*n).fill(1),blot=(A,x,z,r,v,mul)=>{const i0=floor((x-r+S/2)/c),i1=floor((x+r+S/2)/c),j0=floor((z-r+S/2)/c),j1=floor((z+r+S/2)/c);for(let j=max(0,j0);j<=min(n-1,j1);j++)for(let i=max(0,i0);i<=min(n-1,i1);i++){const d=hypot((i+.5)*c-S/2-x,(j+.5)*c-S/2-z)/r;if(d<1){const w=(1-d*d)*v;if(mul)A[j*n+i]*=1-w;else A[j*n+i]+=w}}};
  for(const t of T){const H=SIZE[t.k][0]*t.s,r=SIZE[t.k][1]*t.s;blot(dens,t.x,t.z,r*1.9,.55);for(let e=.35;e<1;e+=.16){let d=H*e/dn;const X=t.x+dx*d,Z=t.z+dz*d,g=height(X,Z)-t.y;d=(H*e-g)/dn;if(d<0||d>160)continue;const x=t.x+dx*d,z=t.z+dz*d;if(abs(x)<S/2&&abs(z)<S/2)blot(sh,x,z,r*(t.k===3?1.25-e*.8:1.05)+1.2,.62,true)}}
  for(let k=0;k<n*n;k++){I[k*4+1]=max(.05,sh[k])*255;const d=min(1,dens[k]);I[k*4+2]*=1-.55*d;const x=(k%n+.5)*c-S/2,z=((k/n|0)+.5)*c-S/2,h=height(x,z),nn=normal(x,z,2.5),s=sqrt(1-nn[1]**2)/nn[1];
    C[k*4]=d*255;C[k*4+1]=255*sst(.85,.5,s)*sst(.5,1.5,h)*sst(260,190,h)*(1-I[k*4+3]/255)*(1-.72*d)*(.35+.65*sst(-.35,.15,fbm(x*.021,z*.021,3)));C[k*4+2]=(.5+.5*fbm(x*.011+7,z*.011,4))*255;C[k*4+3]=(.5+.5*noise(x*.05,z*.05+8))*255}}
export const SIZE=[[13,5],[14,4.6],[15,3.2],[19,3.4]];   // height and half width of each kind of tree
