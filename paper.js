/* بيلاقي الورقة في الصورة، يقصها من الخلفية ويعدلها، ويكبّرها. لو مش متأكد من حدودها بيرجّع null والصورة بتتبعت زي ما هي. */
const S=360;
function small(d,w,h){const k=Math.max(1,Math.max(w,h)/S),W=Math.max(1,Math.floor(w/k)),H=Math.max(1,Math.floor(h/k)),o=new Float32Array(W*H*3);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const x0=x*k|0,y0=y*k|0,x1=Math.max(x0+1,Math.min(w,(x+1)*k|0)),y1=Math.max(y0+1,Math.min(h,(y+1)*k|0));let r=0,g=0,b=0,n=0;const sx=Math.max(1,(x1-x0)>>2),sy=Math.max(1,(y1-y0)>>2);
    for(let Y=y0;Y<y1;Y+=sy)for(let X=x0;X<x1;X+=sx){const i=(Y*w+X)*4;r+=d[i];g+=d[i+1];b+=d[i+2];n++}const p=(y*W+x)*3;o[p]=r/n;o[p+1]=g/n;o[p+2]=b/n}
  return{o,W,H,k}}
function otsu(a){const h=new Uint32Array(256);let n=0,s=0;for(const v of a){h[v|0]++;n++;s+=v|0}let w=0,m=0,best=0,t=128;for(let i=0;i<256;i++){w+=h[i];if(!w)continue;if(w===n)break;m+=i*h[i];const u=m/w,v=(s-m)/(n-w),q=w*(n-w)*(u-v)*(u-v);if(q>best){best=q;t=i}}return t}
const morph=(m,W,H,r,on)=>{const t=new Uint8Array(m.length),o=new Uint8Array(m.length);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=!on;for(let i=-r;i<=r;i++){const X=x+i;if(X>=0&&X<W&&!!m[y*W+X]===on){v=on;break}}t[y*W+x]=v}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=!on;for(let i=-r;i<=r;i++){const Y=y+i;if(Y>=0&&Y<H&&!!t[Y*W+x]===on){v=on;break}}o[y*W+x]=v}return o};
function biggest(m,W,H){const l=new Int32Array(W*H),st=new Int32Array(W*H);let best=null,n=0;for(let p=0;p<l.length;p++){if(!m[p]||l[p])continue;n++;let k=0,a=0;st[k++]=p;l[p]=n;while(k){const q=st[--k],x=q%W;a++;for(const z of [q-W,q+W,x?q-1:-1,x<W-1?q+1:-1])if(z>=0&&z<l.length&&m[z]&&!l[z]){l[z]=n;st[k++]=z}}if(!best||a>best.a)best={a,n}}return best&&{a:best.a,has:p=>l[p]===best.n}}
const area=q=>Math.abs(q.reduce((s,[x,y],i)=>{const [X,Y]=q[(i+1)%4];return s+x*Y-X*y},0))/2;
/* الأربع حواف: كل حافة خط على أطراف الورقة، والأركان تقاطعهم. كده ركن متغطي أو مطوي ما بيبوظش القص */
function edge(p){let a=p;for(let it=0;it<6;it++){const n=a.length;if(n<8)return null;let st=0,sv=0,tt=0,tv=0;for(const [t,v] of a){st+=t;sv+=v}st/=n;sv/=n;for(const [t,v] of a){tt+=(t-st)**2;tv+=(t-st)*(v-sv)}const k=tt?tv/tt:0,c=sv-k*st,r=a.map(([t,v])=>Math.abs(v-k*t-c)).sort((x,y)=>x-y),lim=Math.max(1.2,r[n>>1]*2.5),b=a.filter(([t,v])=>Math.abs(v-k*t-c)<=lim);if(b.length===n||it===5)return{k,c,n:b.length/p.length};a=b}}
export function findPaper(d,w,h){const {o,W,H,k}=small(d,w,h),L=new Float32Array(W*H),C=new Float32Array(W*H);for(let p=0;p<L.length;p++){const r=o[p*3],g=o[p*3+1],b=o[p*3+2],M=Math.max(r,g,b);L[p]=.3*r+.59*g+.11*b;C[p]=M?(M-Math.min(r,g,b))/M:0}
  const t=otsu(L);let best=null;
  for(const c of [.12,.2,.32]){let m=new Uint8Array(W*H);for(let p=0;p<m.length;p++)m[p]=L[p]>t&&C[p]<c?1:0;m=morph(morph(m,W,H,3,true),W,H,3,false);m=morph(morph(m,W,H,9,false),W,H,9,true);const B=biggest(m,W,H);if(!B||B.a<W*H*.15)continue;
    const l=[],r=[],u=[],b=[];for(let y=0;y<H;y++){let x0=-1,x1=-1;for(let x=0;x<W;x++)if(B.has(y*W+x)){if(x0<0)x0=x;x1=x}if(x0>=0){l.push([y,x0]);r.push([y,x1+1])}}for(let x=0;x<W;x++){let y0=-1,y1=-1;for(let y=0;y<H;y++)if(B.has(y*W+x)){if(y0<0)y0=y;y1=y}if(y0>=0){u.push([x,y0]);b.push([x,y1+1])}}
    const mid=a=>a.slice(Math.floor(a.length*.08),Math.ceil(a.length*.92)),P=[l,r,u,b].map(mid),E=P.map(edge);if(E.some(e=>!e))continue;
    /* حافتين متقابلتين لازم يبقوا شبه بعض. اللي مش راكبة بتاخد ميل التانية، وكل حافة بتتزق لبره لحد ما الورقة كلها تبقى جواها، فما بيتقصش كلام */
    for(const [i,j] of [[0,1],[2,3]])if(Math.abs(E[i].k-E[j].k)>.12||Math.min(E[i].n,E[j].n)<.45){const a=E[i].n-Math.abs(E[i].k)>=E[j].n-Math.abs(E[j].k)?i:j;E[i+j-a].k=E[a].k}
    E.forEach((e,i)=>{const v=P[i].map(([t,v])=>v-e.k*t).sort((x,y)=>x-y);e.c=i%2?v[Math.floor((v.length-1)*.97)]:v[Math.ceil((v.length-1)*.03)]});if(E.some(e=>Math.abs(e.k)>.45))continue;const [le,ri,up,bo]=E,X=(v,z)=>{const y=(z.k*v.c+z.c)/(1-z.k*v.k);return[v.k*y+v.c,y]},q=[X(le,up),X(ri,up),X(ri,bo),X(le,bo)],A=area(q),fill=B.a/A;
    if(A<W*H*.18||fill<.8||fill>1.12||q.some(([x,y])=>x<-W*.08||x>W*1.08||y<-H*.08||y>H*1.08))continue;const sc=Math.min(fill,1/fill)+A/(W*H)*.2;if(!best||sc>best.sc+.15)best={q,A,sc}}
  if(!best||best.A>W*H*.94)return null;const [cx,cy]=best.q.reduce(([a,b],[x,y])=>[a+x/4,b+y/4],[0,0]);
  return{share:best.A/(W*H),q:best.q.map(([x,y])=>[(cx+(x-cx)*1.02)*k,(cy+(y-cy)*1.045)*k])}}
/* أطول خط مستقيم على الطرف: بنجرب خطوط بين نقط كتير، وناخد اللي عليه أكبر عدد ومفيش حاجة تقريبًا براه */
function side(p,out){const n=p.length;if(n<40)return null;let b=null;for(let i=0;i<48;i++)for(let j=i+6;j<48;j++){const [t0,v0]=p[(i+.5)/48*n|0],[t1,v1]=p[(j+.5)/48*n|0];if(t1-t0<30)continue;const k=(v1-v0)/(t1-t0);if(Math.abs(k)>.4)continue;const c=v0-k*t0;let on=0,far=0;for(const [t,v] of p){const e=(v-k*t-c)*out;if(Math.abs(e)<=2)on++;else if(e>4)far++}if(far>n*.12)continue;const s=on-far;if(!b||s>b.s)b={s,k,c,on}}
  if(!b)return null;const a=p.filter(([t,v])=>Math.abs(v-b.k*t-b.c)<=2.5),e=edge(a);return e&&{k:e.k,c:e.c,n:b.on/n,m:b.on}}
/* الورقة لونها زي اللي تحتها؟ بنلاقي إطار الجدول المطبوع نفسه (أكبر شبكة خطوط متوصلة)، ونعدل الصورة عليه ونسيب حواليه مكان للاسم اللي فوق والكلام اللي تحت */
export function findTable(d,w,h){const k=Math.max(1,Math.max(w,h)/900),W=Math.floor(w/k),H=Math.floor(h/k),L=new Float32Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=255;const X=x*k|0,Y=y*k|0,e=Math.max(1,Math.ceil(k));for(let j=0;j<e;j++)for(let i=0;i<e;i++){const q=(Math.min(h-1,Y+j)*w+Math.min(w-1,X+i))*4,l=.3*d[q]+.59*d[q+1]+.11*d[q+2];if(l<v)v=l}L[y*W+x]=v}
  const I=new Float64Array((W+1)*(H+1));for(let y=0;y<H;y++){let r=0;for(let x=0;x<W;x++){r+=L[y*W+x];I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+r}}
  const R=12,m0=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const x0=Math.max(0,x-R),x1=Math.min(W,x+R+1),y0=Math.max(0,y-R),y1=Math.min(H,y+R+1),a=(I[y1*(W+1)+x1]-I[y0*(W+1)+x1]-I[y1*(W+1)+x0]+I[y0*(W+1)+x0])/((x1-x0)*(y1-y0));m0[y*W+x]=L[y*W+x]<a*.89-2?1:0}
  /* الخط المطبوع بيتقطع في الصورة، فبنوصل الفراغات الصغيرة */
  const m=morph(m0,W,H,2,true);
  const l=new Int32Array(W*H),st=new Int32Array(W*H);let best=null,n=0;for(let p=0;p<l.length;p++){if(!m[p]||l[p])continue;n++;let c=0,a=0,x0=W,x1=0,y0=H,y1=0;st[c++]=p;l[p]=n;while(c){const q=st[--c],x=q%W,y=q/W|0;a++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const X=x+i,Y=y+j,z=Y*W+X;if(X>=0&&X<W&&Y>=0&&Y<H&&m[z]&&!l[z]){l[z]=n;st[c++]=z}}}const A=(x1-x0)*(y1-y0);if(!best||A>best.A)best={A,a,n,x0,x1,y0,y1}}
  if(!best||best.A<W*H*.14)return null;const has=(x,y)=>l[y*W+x]===best.n,E4=[[],[],[],[]];
  for(let y=best.y0;y<=best.y1;y++){let a=-1,b=-1;for(let x=best.x0;x<=best.x1;x++)if(has(x,y)){if(a<0)a=x;b=x}if(a>3)E4[0].push([y,a+2]);if(b>=0&&b<W-4)E4[1].push([y,b-1])}
  for(let x=best.x0;x<=best.x1;x++){let a=-1,b=-1;for(let y=best.y0;y<=best.y1;y++)if(has(x,y)){if(a<0)a=y;b=y}if(a>3)E4[2].push([x,a+2]);if(b>=0&&b<H-4)E4[3].push([x,b-1])}
  const E=E4.map((a,i)=>side(a,i%2?1:-1));if(E.some(e=>!e||e.n<.3||e.m<60)||Math.abs(E[0].k-E[1].k)>.5||Math.abs(E[2].k-E[3].k)>.2)return null;
  const X=(v,z)=>{const y=(z.k*v.c+z.c)/(1-z.k*v.k);return[v.k*y+v.c,y]},q=[X(E[0],E[2]),X(E[1],E[2]),X(E[1],E[3]),X(E[0],E[3])],A=area(q);if(A<W*H*.12||A>W*H*.93||q.some(([x,y])=>x<-W*.3||x>W*1.3||y<-H*.1||y>H*1.1))return null;
  /* الحواف لازم تكون خطوط فعلًا، مش أطراف كلام متوصل ببعضه */
  for(const e of [0,1,2,3]){const [a,b]=[[q[0],q[3]],[q[1],q[2]],[q[0],q[1]],[q[3],q[2]]][e];let c=0,T_=0;for(let i=6;i<=94;i++){const t=i/100,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;if(x<4||x>W-5||y<4||y>H-5)continue;T_++;let ok=false;for(let s=-6;s<=5&&!ok;s++){const u=Math.round(e<2?x+s:x),v=Math.round(e<2?y:y+s);ok=u>=0&&u<W&&v>=0&&v<H&&has(u,v)}if(ok)c++}if(T_<18||c<T_*.6)return null}
  /* نزوّد حواليه: فوق عنوان المحل والاسم، وتحت المجموع لو مكتوب بره */
  const M=solve(q,1,1),at=(u,v)=>{const z=M[6]*u+M[7]*v+1;return[(M[0]*u+M[1]*v+M[2])/z*k,(M[3]*u+M[4]*v+M[5])/z*k]},inn=(u,v)=>{const [x,y]=at(u,v);return y>=-h*.02&&y<=h*1.02&&x>=-w*.3&&x<=w*1.3};
  let t=.42,b_=.14,s=.05;while(t>.02&&!(inn(.15,-t)&&inn(.85,-t)))t-=.02;while(b_>.01&&!(inn(.15,1+b_)&&inn(.85,1+b_)))b_-=.01;while(s>.005&&!(inn(-s,.5)&&inn(1+s,.5)))s-=.005;
  return{table:true,share:A/(W*H),q:[at(-s,-t),at(1+s,-t),at(1+s,1+b_),at(-s,1+b_)]}}
function solve(q,W,H){const r=[[0,0],[W,0],[W,H],[0,H]],M=[];r.forEach(([u,v],i)=>{const [x,y]=q[i];M.push([u,v,1,0,0,0,-u*x,-v*x,x],[0,0,0,u,v,1,-u*y,-v*y,y])});
  for(let i=0;i<8;i++){let p=i;for(let j=i+1;j<8;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;[M[i],M[p]]=[M[p],M[i]];for(let j=0;j<8;j++)if(j!==i){const f=M[j][i]/M[i][i];for(let c=i;c<9;c++)M[j][c]-=f*M[i][c]}}return M.map((m,i)=>m[8]/m[i])}
export function flatten(d,w,h,q,max=2400,up=2.5){const D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),a=(D(q[0],q[1])+D(q[3],q[2]))/2,b=(D(q[0],q[3])+D(q[1],q[2]))/2,k=Math.min(up,max/Math.max(a,b)),W=Math.round(a*k),H=Math.round(b*k),m=solve(q,W,H),o=new Uint8ClampedArray(W*H*4);
  for(let y=0,p=0;y<H;y++)for(let x=0;x<W;x++,p+=4){const z=m[6]*x+m[7]*y+1,U=(m[0]*x+m[1]*y+m[2])/z,V=(m[3]*x+m[4]*y+m[5])/z;if(U<-2||U>w+1||V<-2||V>h+1){o[p]=o[p+1]=o[p+2]=228;o[p+3]=255;continue}const X=Math.min(w-1.001,Math.max(0,U)),Y=Math.min(h-1.001,Math.max(0,V)),x0=X|0,y0=Y|0,u=X-x0,v=Y-y0,i=(y0*w+x0)*4,j=i+w*4;for(let c=0;c<3;c++)o[p+c]=(d[i+c]*(1-u)+d[i+4+c]*u)*(1-v)+(d[j+c]*(1-u)+d[j+4+c]*u)*v;o[p+3]=255}
  return{d:o,w:W,h:H}}
