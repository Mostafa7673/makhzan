/* المترجم: بياخد الكلام زي ما اتقرا من الورقة، ويحوله لسطور فاتورة مفهومة. كله على الجهاز ومن غير نت.
   ما بيخمنش: اللي مش راكب بيفضل زي ما هو ويتعلّم عليه عشان صاحب المحل يأكده */
const AR='٠١٢٣٤٥٦٧٨٩',lat=t=>String(t??'').replace(/[٠-٩]/g,d=>AR.indexOf(d)).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/٫/g,'.').replace(/٬/g,'');
export const norm=t=>lat(t).toLowerCase().replace(/[ًٌٍَُِّْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim();
/* كلام محلات الكهربا، غير الكلام اللي في أصناف المحل نفسه */
export const TRADE='ترموستات ترمومتر تايمر فوتوسيل كونتاكتور اوفرلود ريلاي ريليه قاطع قواطع مفتاح مفاتيح بريزة برايز فيشة فيش دويل دواية لمبة لمبات ليد كشاف كشافات سبوت بلفون نجفة ترنس بلاست ستارتر سلك اسلاك كابل كابلات لفة متر كيلو علبة كرتونة شريط لحام خرطوم ماسورة مواسير كوع جلبة بواط لوحة لوحات تابلوه روزتة سرفيل كوس نحاس الومنيوم مسمار مسامير فيشر قفيز افيز برشام كلبس ضفادع سوكة وصلة مشترك محول شاحن بطارية بطاريات موتور مروحة شفاط سخان هيتر حساس عوامة ضغط طلمبة مكثف كباستور كويل بوبينة كارت كارتة شاشة ريموت جرس انتركم سلكتور سويتش ليميت بوش بوتون لمبه بيان فيوز فيوزات قاعدة حراري مغناطيسي احادي ثنائي ثلاثي رباعي ترمو مدور مجدول معزول ديزا سعودي سويدي ورنيش فلكسبل فولت امبير وات حصان سيليكون اسكوتش عازل توصيل'.split(' ').map(norm);
const word=w=>/\p{L}/u.test(w)&&!/\d/.test(w),DIT=/^[~～"”“″〃'`´ـ\-–—=,،.]+$/,ditw=t=>DIT.test(t)||/^(ditto|كذلك|ايضا|شرحه|نفسه)$/.test(norm(t));
/* علامة التكرار معناها كلام السطر اللي فوق، والمقاس المكتوب جنبها هو مقاس السطر ده */
export function ditto(names){let up=[];return names.map(t=>{const w=String(t??'').replace(/\s+/g,' ').trim().split(' ').filter(Boolean);let n=0;while(n<w.length&&ditw(w[n]))n++;let out=w;
  if(n&&up.length){const rest=w.slice(n).filter(x=>!DIT.test(x));if(!rest.length)out=up;else if(rest.some(x=>/\d/.test(lat(x)))){const own=rest.filter(word).map(norm);let k=up.length;while(k>1&&/\d/.test(lat(up[k-1])))k--;const base=up.slice(0,k).filter(x=>word(x)||!/\d/.test(lat(x)));out=[...base.filter(x=>!own.includes(norm(x))),...rest]}else out=[...up.slice(0,n),...rest]}
  else if(n)out=w.slice(n);if(out.length)up=out;return out.join(' ')})}
export function dist(a,b,max=3){if(Math.abs(a.length-b.length)>max)return max+1;let p=[...Array(b.length+1).keys()],pp;for(let i=1;i<=a.length;i++){const c=[i];for(let k=1;k<=b.length;k++){c[k]=Math.min(p[k]+1,c[k-1]+1,p[k-1]+(a[i-1]===b[k-1]?0:1));if(i>1&&k>1&&a[i-1]===b[k-2]&&a[i-2]===b[k-1])c[k]=Math.min(c[k],pp[k-2]+1)}pp=p;p=c}return p[b.length]}
/* كلمة مش معروفة وفيه كلمة واحدة بس قريبة منها قوي: دي هي. لو فيه اتنين زي بعض بنسيبها زي ما اتقرت */
export function fixWord(w,V){const n=norm(w);if(!word(n)||n.length<5||V.has(n)||n.startsWith('ال')&&V.has(n.slice(2)))return null;const max=n.length>=8?2:1;let best=null,d=max+1,two=false;for(const v of V){if(v.length<4)continue;const k=dist(n,v,max);if(k<d){d=k;best=v;two=false}else if(k===d&&k<=max)two=true}return best&&!two?best:null}
export const vocab=list=>new Set([...TRADE,...list.flatMap(t=>norm(t).split(/[^\p{L}]+/u)).filter(w=>w.length>2)]);
/* أحسن اسم من كذا قراية: المعروف في الكهربا أو في أصناف المحل، واللي أكتر من قراية متفقة عليه */
export function pickName(names,V,known=()=>false){const l=names.map(t=>{const w=String(t||'').split(' ').filter(Boolean);let bad=0,ch=[];const o=w.map(x=>{const f=fixWord(x,V);if(f){ch.push(x);return f}if(word(norm(x))&&norm(x).length>2&&!V.has(norm(x))&&!V.has(norm(x).replace(/^ال/,'')))bad++;return x});const ws=w.filter(x=>word(norm(x))).length;return{raw:t,t:ch.length?o.join(' '):t,ch,bad,s:(known(t)?6:0)+(ws?(ws-bad-ch.length*.5)/ws*2:0)}}).filter(x=>x.t);if(!l.length)return{t:'',sure:false,other:''};
  const key=x=>norm(x.t).replace(/[^\p{L}\d]+/gu,' ').trim();for(const x of l)x.n=l.filter(y=>key(y)===key(x)).length;l.forEach((x,i)=>{x.s+=(x.n-1)*1.5-i*.01});l.sort((a,b)=>b.s-a.s);const a=l[0],b=l.find(x=>key(x)!==key(a));return{t:a.t,raw:a.raw,fixed:a.ch.length?a.raw:'',other:b?b.t:'',sure:!b||known(a.raw)||a.n>1&&a.n>b.n,odd:a.bad>0}}
export const numb=t=>{const x=lat(t).replace(/(?:جنيه|ج\.?م\.?|ج|egp|le|l\.e\.?)\s*$/i,'').replace(/^[-–—+]\s*/,'').replace(/[,،](?=\d{3}(\D|$))/g,'').replace(/[\s,،]/g,'').replace(/\/-?$|[.\-–—=]+$/,'');return/^\d+(\.\d+)?$/.test(x)&&+x<1e9?Math.round(+x*100)/100:NaN};
/* الوحدة المكتوبة جنب العدد أو في عمود الوحدة */
export const unitOf=t=>{const n=norm(t);return!n?'':/لف[هات]|^roll/.test(n)?'roll':/كيلو|كجم|^ك$|^kg/.test(n)?'kilo':/متر|^م$|^m$/.test(n)?'meter':/علب|^box/.test(n)?'box':/كرتون|^ctn/.test(n)?'carton':''};
/* الكلام اللي تحت السطور */
const FT=[['left',/باقي|متبقي|اجل|due/],['paid',/مدفوع|واصل|دفع|وصل(?!ه)|paid/],['ship',/توصيل|نقل|شحن|مشال|مصاريف شحن|delivery/],['disc',/خصم|discount/],['extra',/ضريب|قيمه مضاف|مصاريف|دمغ|vat|tax/],['total',/اجمال|جمال|مجموع|صافي|total|فقط/]];
export function foot(list,S,date){const eq=(a,b)=>Math.abs(a-b)<=1,o={ship:0,disc:0,extra:0,paid:0,left:0,total:0,sub:0,all:[],end:false},big=o.all;
  for(const x of list||[]){const v=numb(x?.n);if(isNaN(v)||!v||x.x===true)continue;const t=norm(x.t),neg=/^\s*[-–—]/.test(lat(x.n))||/^[-–—]+$/.test(t),k=FT.find(([,r])=>r.test(t))?.[0];if(k&&k!=='total'){o[k]=o[k]&&k==='ship'?o[k]+v:v;if(k==='disc')o.end=big.length>0}else if(neg&&!k){o.disc=v;o.end=big.length>0}else{big.push(v);o.end=false}}
  if(big.length){o.total=big.at(-1);if(big.length>1)o.sub=big.find(v=>eq(v,S))||0}
  return o}
/* رقمين شبه بعض: صفر ناقص أو زيادة، أو خانة واحدة مختلفة، أو خانتين جنب بعض */
export const like=(a,b)=>{a=String(a);b=String(b);if(!+a||!+b)return false;const k=Math.log10(+a/+b);return Math.abs(k-Math.round(k))<1e-9||a.length===b.length&&[...a].filter((c,i)=>c!==b[i]).length<=1||dist(a,b,1)<=1||dist(a.replace(/0+$/,''),b.replace(/0+$/,''),1)<=1};
/* الإجمالي من السطور والتوصيل. لو كل سطر راكب والرقم اللي اتقرا شبهه، يبقى غلطة قراية والحساب هو الصح */
export function total(S,o,rowsOk){const eq=(a,b)=>Math.abs(a-b)<=1,T=o.total,all=S+o.ship+o.extra,net=all-o.disc,r=x=>Math.round(x*100)/100;if(!T)return{T:0,disc:o.disc,ok:false,calc:r(net)};
  if(eq(net,T))return{T,disc:o.disc,ok:true,calc:r(net)};
  /* الورقة فيها مجموع قبل الخصم (المجموع = السطور + الخصم): يبقى الكاتب عدّل السطور بعدها، والخصم محسوب فيها ومايتشالش مرتين */
  if(o.disc&&(eq(all,T)||eq(all+o.disc,T))){if((o.all||[]).some(v=>eq(v,all+o.disc)))return{T:r(all),disc:0,inc:o.disc,ok:true,calc:r(all)};
    if(eq(all,T))return o.end?{T:r(net),disc:o.disc,ok:true,calc:r(net)}:{T,disc:0,inc:o.disc,ok:true,calc:r(all)}}
  /* المجموع اللي قبل التوصيل مأكد السطور، أو الفرق أصفار بس. غير كده ممكن يكون فيه سطر ناقص، فبنسأل */
  const z=Math.log10(T/net),zeros=net>0&&Math.abs(z-Math.round(z))<1e-9;if(rowsOk&&(zeros||o.sub&&eq(o.sub,S)&&(like(T,net)||T<net/5)))return{T:r(net),disc:o.disc,ok:true,was:T,calc:r(net)};
  return{T,disc:o.disc,ok:false,calc:r(net)}}
