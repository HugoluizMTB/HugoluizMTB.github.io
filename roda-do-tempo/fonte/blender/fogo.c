#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define X 128
#define Y 48
#define Z 192
#define N (X*Y*Z)
#define I(i,j,k) ((i)+X*((j)+Y*(k)))
typedef float F;
F *u,*v,*w,*u0,*v0,*w0,*T,*T0,*P,*D,*A,*cx,*cy,*cz,*tmp;
static inline F cl(F a,F b,F c){return a<b?b:a>c?c:a;}
static inline F smp(const F*q,F x,F y,F z){x=cl(x,0,X-1.001f);y=cl(y,0,Y-1.001f);z=cl(z,0,Z-1.001f);int i=x,j=y,k=z;F a=x-i,b=y-j,c=z-k;const F*p=q+I(i,j,k);
 F e=p[0]+a*(p[1]-p[0]),f=p[X]+a*(p[X+1]-p[X]);p+=X*Y;F g=p[0]+a*(p[1]-p[0]),h=p[X]+a*(p[X+1]-p[X]);e+=b*(f-e);g+=b*(h-g);return e+c*(g-e);}

static F hsh(int a,int b,int c){unsigned n=a*374761393u+b*668265263u+c*2147483647u;n=(n^(n>>13))*1274126177u;return ((n^(n>>16))&0xffff)/65535.f;}
static F vn(F x,F y,F z){int i=floorf(x),j=floorf(y),k=floorf(z);F a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);F r=0;for(int q=0;q<8;q++)r+=hsh(i+(q&1),j+((q>>1)&1),k+(q>>2))*((q&1)?a:1-a)*((q&2)?b:1-b)*((q&4)?c:1-c);return r;}
int main(int ac,char**av){int NF=atoi(av[1]),W0=atoi(av[2]);F dt=1.0f;
 F**all[]={&u,&v,&w,&u0,&v0,&w0,&T,&T0,&P,&D,&A,&cx,&cy,&cz,&tmp};for(int i=0;i<15;i++)*all[i]=calloc(N,4);
 FILE*o=fopen("fire.raw","wb");static F im[X*Z];
 for(int f=0;f<W0+NF;f++){for(int s=0;s<2;s++){F tt=(f*2+s)*.05f;
  // fonte
  for(int k=1;k<9;k++)for(int j=0;j<Y;j++)for(int i=0;i<X;i++){F x=(i-X/2)/(F)(X/2),y=(j-Y/2)/(F)(Y/2);F r=x*x/(.62f*.62f)+y*y/(.55f*.55f);if(r>1)continue;
    F n=vn(i*.075f+3,j*.075f,tt*1.6f)*.65f+vn(i*.19f,j*.19f+9,tt*3.f)*.35f;F q=(1-r)*1.1f+ (n-.52f)*3.2f;if(q>0){int c=I(i,j,k);F a=cl(q*1.6f,0,1);T[c]=fmaxf(T[c],a*(.80f+.35f*n));w[c]+=.03f*a;u[c]+=(vn(i*.1f,j*.1f,tt*2+50)-.5f)*.25f;}}
  // empuxo + resfriamento
  for(int c=0;c<N;c++){F t=T[c];w[c]+=.062f*t*dt;T[c]=fmaxf(0,t-.0068f-.011f*t*t);}
  // vorticidade
  #pragma omp parallel for
  for(int k=1;k<Z-1;k++)for(int j=1;j<Y-1;j++)for(int i=1;i<X-1;i++){int c=I(i,j,k);cx[c]=.5f*(w[c+X]-w[c-X]-v[c+X*Y]+v[c-X*Y]);cy[c]=.5f*(u[c+X*Y]-u[c-X*Y]-w[c+1]+w[c-1]);cz[c]=.5f*(v[c+1]-v[c-1]-u[c+X]+u[c-X]);A[c]=sqrtf(cx[c]*cx[c]+cy[c]*cy[c]+cz[c]*cz[c]);}
  #pragma omp parallel for
  for(int k=2;k<Z-2;k++)for(int j=2;j<Y-2;j++)for(int i=2;i<X-2;i++){int c=I(i,j,k);F a=A[c+1]-A[c-1],b=A[c+X]-A[c-X],d=A[c+X*Y]-A[c-X*Y];F l=1/(sqrtf(a*a+b*b+d*d)+1e-5f);a*=l;b*=l;d*=l;F e=.085f;u[c]+=e*(b*cz[c]-d*cy[c]);v[c]+=e*(d*cx[c]-a*cz[c]);w[c]+=e*(a*cy[c]-b*cx[c]);}
  // projeção
  #pragma omp parallel for
  for(int k=1;k<Z-1;k++)for(int j=1;j<Y-1;j++)for(int i=1;i<X-1;i++){int c=I(i,j,k);D[c]=.5f*(u[c+1]-u[c-1]+v[c+X]-v[c-X]+w[c+X*Y]-w[c-X*Y])-.022f*(T[c]>.25f?T[c]:0);}
  for(int it=0;it<26;it++)for(int rb=0;rb<2;rb++){
   #pragma omp parallel for
   for(int k=1;k<Z-1;k++)for(int j=1;j<Y-1;j++)for(int i=1+((j+k+rb)&1);i<X-1;i+=2){int c=I(i,j,k);F p=(P[c+1]+P[c-1]+P[c+X]+P[c-X]+P[c+X*Y]+(k==1?P[c]:P[c-X*Y])-D[c])/6;P[c]+=1.6f*(p-P[c]);}}
  #pragma omp parallel for
  for(int k=1;k<Z-1;k++)for(int j=1;j<Y-1;j++)for(int i=1;i<X-1;i++){int c=I(i,j,k);u[c]-=.5f*(P[c+1]-P[c-1]);v[c]-=.5f*(P[c+X]-P[c-X]);w[c]-=.5f*(P[c+X*Y]-P[c-X*Y]);if(k<2&&w[c]<0)w[c]=0;}
  memcpy(u0,u,N*4);memcpy(v0,v,N*4);memcpy(w0,w,N*4);memcpy(T0,T,N*4);
  #pragma omp parallel for
  for(int k=1;k<Z-1;k++)for(int j=1;j<Y-1;j++)for(int i=1;i<X-1;i++){int c=I(i,j,k);F mx=i-.5f*u0[c],my=j-.5f*v0[c],mz=k-.5f*w0[c];F a=smp(u0,mx,my,mz),b=smp(v0,mx,my,mz),d=smp(w0,mx,my,mz);F x=i-a,y=j-b,z=k-d;u[c]=smp(u0,x,y,z)*.996f;v[c]=smp(v0,x,y,z)*.996f;w[c]=smp(w0,x,y,z)*.996f;
    F t=smp(T0,x,y,z);/*MacCormack*/ F xb=x+smp(u0,x,y,z),yb=y+smp(v0,x,y,z),zb=z+smp(w0,x,y,z);F e=.5f*(T0[c]-smp(T0,xb,yb,zb));int ii=cl(x,0,X-2),jj=cl(y,0,Y-2),kk=cl(z,0,Z-2);F lo=1e9,hi=-1e9;for(int q=0;q<8;q++){F g=T0[I(ii+(q&1),jj+((q>>1)&1),kk+(q>>2))];if(g<lo)lo=g;if(g>hi)hi=g;}T[c]=cl(t+e,lo,hi);}
 }
 if(f>=W0){for(int k=0;k<Z;k++)for(int i=0;i<X;i++){F e=0;for(int j=0;j<Y;j++){F t=T[I(i,j,k)];F q=cl((t-.05f)/.16f,0,1);F r=q*q*(3-2*q)*(.10f+1.15f*t*t);e+=r*.075f;}im[(Z-1-k)*X+i]=e;}fwrite(im,4,X*Z,o);}
 }fclose(o);return 0;}
