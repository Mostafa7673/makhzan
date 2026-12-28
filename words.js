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
/* ---------- رسالة واتساب مكتوبة: كل سطر صنف وعدده وسعره. اللي مش واضح بيتعلّم عليه (sure=false) وما بيتخمنش ---------- */
const NW={};for(const [v,l] of [[.25,'ربع'],[.5,'نص نصف'],[1,'واحد واحده'],[2,'اتنين اثنين اتنيين'],[3,'تلاته تلات تلت ثلاثه ثلاث'],[4,'اربعه اربع'],[5,'خمسه خمس'],[6,'سته ست'],[7,'سبعه سبع'],[8,'تمانيه تمنيه تمن تمان ثمانيه ثمان'],[9,'تسعه تسع'],[10,'عشره عشر'],[11,'حداشر احداشر'],[12,'اتناشر اطناشر دسته'],[13,'تلتاشر تلاتاشر'],[14,'اربعتاشر'],[15,'خمستاشر خمسطاشر'],[16,'ستاشر سطاشر'],[17,'سبعتاشر'],[18,'تمنتاشر تمانتاشر'],[19,'تسعتاشر'],[20,'عشرين'],[30,'تلاتين ثلاثين'],[40,'اربعين'],[50,'خمسين'],[60,'ستين'],[70,'سبعين'],[80,'تمانين ثمانين'],[90,'تسعين'],[100,'ميه مايه مائه'],[200,'ميتين مئتين'],[300,'تلتميه تلاتميه ثلاثمائه'],[400,'ربعميه اربعميه'],[500,'خمسميه خمسمايه'],[600,'ستميه'],[700,'سبعميه'],[800,'تمنميه تمانميه'],[900,'تسعميه'],[1000,'الف الاف تلاف'],[2000,'الفين']])for(const w of l.split(' '))NW[w]=v;
/* "الف وتلتمية وخمسين" = 1350. بترجع القيمة وعدد الكلمات اللي اتاكلت، أو null */
export function numWords(w,i=0){let sum=0,cur=0,k=i;for(;k<w.length;k++){let t=norm(w[k]),and=false;if(NW[t]===undefined&&t.length>2&&t[0]==='و'&&NW[t.slice(1)]!==undefined){and=true;t=t.slice(1)}let v=NW[t];if(v===undefined){if(k>i&&t==='و'&&NW[norm(w[k+1])]!==undefined)continue;break}
  if(k>i&&!and&&norm(w[k-1])!=='و'&&!(v===1000||v===100&&cur>0&&cur<10))break;if(v===1000){sum+=(cur||1)*1000;cur=0}else if(v===100&&cur>0&&cur<10&&!and)cur*=100;else cur+=v}
  return k>i?{v:sum+cur,n:k-i}:null}
const QU={'لفه':'roll','لفات':'roll','لفتين':'roll2','متر':'meter','امتار':'meter','مترين':'meter2','م':'meter','كيلو':'kilo','ك':'kilo','كجم':'kilo','كيلوهات':'kilo','علبه':'box','علب':'box','علبتين':'box2','كرتونه':'carton','كراتين':'carton','كرتونتين':'carton2','قطعه':'piece','قطع':'piece','قطعتين':'piece2','حته':'piece','حتت':'piece','حتتين':'piece2','عدد':'piece','واحده':'piece','pcs':'piece'},UW={roll:'لفة',meter:'متر',kilo:'كيلو',box:'علبة',carton:'كرتونة',piece:''},
  SPEC=/^(مم|ملم|مللي|ملي|مل|سم|سنتي|mm|cm|امبير|امبيير|امب|a|amp|وات|w|watt|حصان|hp|فولت|فلت|v|volt|فاز|فازه|خط|طرف|بول|قطب|pole|p|درجه|بوصه|انش|لينيه|ميكرو|uf|هرتز|hz|كيلووات|kw|kva|لتر|شعله|يارده|ياره|yd)$/,
  CUR=/^(جنيه|جنيهات|جنيها|ج|جم|ج\.م|egp|le)$/,PR=/^(ب|سعر|بسعر|السعر|سعره|سعرها|والسعر|الفئه|فئه|بفئه|الواحد|الواحده|للواحد|للمتر|المتر|اللفه|للفه|الكرتونه|العلبه|القطعه|الحته|الكيلو|@)$/,SM=/^(=|يساوي|يبقي|يبقا|اجمالي|باجمالي|الاجمالي|بمجموع|كلهم|كله)$/,
  HI=/^(السلام|سلام|عليكم|وعليكم|ورحمه|الله|وبركاته|صباح|مساء|الخير|النور|اهلا|ازيك|ازيكم|عامل|ايه|يا|باشا|هندسه|بشمهندس|معلم|ريس|كبير|حبيبي|اخويا|لو|سمحت|سمحتم|من|فضلك|عايز|عاوز|عايزه|عاوزه|عايزين|عاوزين|محتاج|محتاجه|محتاجين|منك|منكم|ابعتلي|ابعت|ابعتلنا|ابعتولي|هات|هاتلي|جهزلي|جهز|حضرلي|شكرا|متشكر|تمام|ممكن|معلش|بكره|النهارده|دلوقتي|ضروري|طلبيه|الطلبيه|طلب|الطلب|بقا|بقي|كمان|عندك|الاتي|التالي|ده|دي|دول|و|ok)$/,
  WANT=/(^| )(عايز|عاوز|محتاج|ابعت|هات|جهز|حضر)\S*/,BOUGHT=/فاتوره (ال)?شرا|اشتري(ت|نا)|جب(ت|نا) من|المورد|وصلني من|شرا من/,SOLD=/فاتوره (ال)?بيع|بع(ت|نا) (ل|ا)|العميل|عرض سعر/,
  NM=/^(?:فاتوره (?:شراء?|بيع) (?:من|ل|الي) |(?:السيد|الاستاذ|العميل|المورد|اسم العميل|اسم المورد|الاسم|باسم) ?[:/]? ?)(.{2,60})$/,FW=/^(ال)?(اجمالي|مجموع|توصيل|نقل|شحن|مشال|خصم|مدفوع|دفعت|واصل|وصل|باقي|متبقي|عربون|صافي|ضريبه|مصاريف)/;
/* الأرقام الملزوقة في الوحدة (3لفة، 450ج) بتتفك، و16A و2x1 بيفضلوا زي ما هم */
const split=t=>lat(t).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/(\d)[,،٬](?=\d{3}(\D|$))/g,'$1').replace(/(\d) ?[x×✕*] ?(?=\d)/gi,'$1×').replace(/=/g,' = ').replace(/(\d)(لف[ةهات]+|متر|م(?![\p{L}])|كيلو|كجم|علب[ةه]?|كرتون[ةه]|قطع[ةه]?|جنيه|ج(?![\p{L}])|مم|ملي|امبير|أمبير|وات|حصان|فاز)/gu,'$1 $2').replace(/(^|\s)ب ?(?=\d)/g,'$1ب ').replace(/(^|\s)[xX×] ?(?=\d)/g,'$1✕ ').replace(/[:،,]+(?=\s|$)/g,' ').replace(/\s+/g,' ').trim().split(' ').filter(Boolean);
function row(line){let w=split(line);while(w.length&&HI.test(norm(w[0])))w.shift();while(w.length&&HI.test(norm(w.at(-1)))&&norm(w.at(-1))!=='و')w.pop();if(!w.length)return null;
  /* كل كلمة: رقم، ولا رقم مكتوب كلام، ولا كلمة عادية */
  const T=[];for(let i=0;i<w.length;i++){const n=norm(w[i]);if(/^\d+(\.\d+)?$/.test(n)){T.push({t:w[i],v:+n});continue}const b=n.length>2&&n[0]==='ب'&&NW[n.slice(1)]!==undefined?numWords([n.slice(1),...w.slice(i+1)]):null;if(b){T.push({t:'ب',k:'pr'},{t:w.slice(i,i+b.n).join(' '),v:b.v,wd:true});i+=b.n-1;continue}const z=numWords(w,i);if(z){T.push({t:w.slice(i,i+z.n).join(' '),v:z.v,wd:true});i+=z.n-1;continue}T.push({t:w[i]})}
  let q=0,p=0,s=0,u='',sure=true,qi=-1;const K=i=>T[i]?norm(T[i].t):'',used=new Set(),free=()=>T.map((x,i)=>i).filter(i=>T[i].v!==undefined&&!used.has(i)&&!T[i].sp);
  /* مقاسات: 2 مم، 16 امبير، 3 فاز. ودي من الاسم */
  T.forEach((x,i)=>{if(x.v!==undefined&&SPEC.test(K(i+1))&&!(K(i+1)==='م'))x.sp=T[i+1].sp=true;else if(x.v!==undefined&&!x.wd&&SPEC.test(K(i-1))&&!T[i-1].sp&&!(i>1&&T[i-2].v!==undefined))x.sp=true;else if(x.v!==undefined&&K(i+1)==='كيلو'&&/^(وات|فولت|w|v)/.test(K(i+2)))x.sp=T[i+1].sp=T[i+2].sp=true});
  const un=i=>{const k=QU[K(i)];return k&&!T[i].sp?k:''};
  for(const want of ['roll','carton','box','piece','kilo','meter']){if(q)break;for(let i=0;i<T.length&&!q;i++){const k=un(i);if(!k||k.replace('2','')!==want)continue;if(k.endsWith('2')){q=2;u=want;used.add(i);qi=i}
    else if(K(i)==='عدد'){if(T[i+1]?.v!==undefined){q=T[i+1].v;u='';used.add(i).add(i+1);qi=i+1}}else if(T[i-1]?.v!==undefined&&!used.has(i-1)&&!T[i-1].sp){q=T[i-1].v;u=want;used.add(i).add(i-1);qi=i}}}
  if(!q)for(let i=0;i<T.length;i++)if(/^(العدد|الكميه|كميه)$/.test(K(i))&&T[i+1]?.v!==undefined){q=T[i+1].v;used.add(i).add(i+1);qi=i+1;break}
  /* ×3 من غير عدد قبلها يبقى العدد، ومعاها عدد يبقى السعر */
  T.forEach((x,i)=>{if(x.t==='✕'&&T[i+1]?.v!==undefined&&!T[i+1].sp){used.add(i).add(i+1);if(!q){q=T[i+1].v;qi=i+1}else if(!p)p=T[i+1].v}});
  for(let i=0;i<T.length;i++){if(T[i].v!==undefined||used.has(i))continue;const j=T[i+1]?.v!==undefined?i+1:PR.test(K(i+1))&&T[i+2]?.v!==undefined?i+2:-1;if(j<0||used.has(j)||T[j].sp)continue;if(SM.test(K(i))){s=T[j].v;used.add(i).add(j)}else if((PR.test(K(i))||T[i].k)&&!p){p=T[j].v;for(let x=i;x<=j;x++)used.add(x)}}
  T.forEach((x,i)=>{if(CUR.test(K(i))){const f=T[i-1]?.v!==undefined;if(f&&!used.has(i-1)){if(!p)p=T[i-1].v;else if(!s)s=T[i-1].v;used.add(i-1)}if(f)used.add(i)}else if(PR.test(K(i))&&used.has(i-1)&&!used.has(i)&&!T[i].v&&K(i)!=='ب')used.add(i)});
  /* 2 لفة 100 متر: المتر طول اللفة، مش سعر */
  if(u==='roll')T.forEach((x,i)=>{if(x.v!==undefined&&!used.has(i)&&QU[K(i+1)]==='meter')x.sp=T[i+1].sp=true});
  /* 3×150=450: عدد في سعر، مش مقاس */
  T.forEach((x,i)=>{const z=/^(\d+(?:\.\d+)?)×(\d+(?:\.\d+)?)$/.exec(lat(x.t));if(z&&!q&&s&&Math.abs(z[1]*z[2]-s)<=.5){q=+z[1];p=+z[2];used.add(i);qi=i}});
  /* رقمين أو تلاتة من غير كلام جنبهم: أول واحد العدد، واللي بعده السعر، والحساب بيأكد */
  let F=free();const solid=()=>T.some((x,i)=>x.v===undefined&&!used.has(i)&&!T[i].k&&/\p{L}{2}/u.test(x.t));
  if(!q&&F.length){const end=F.filter(i=>T.slice(i).every((x,k)=>x.v!==undefined||used.has(i+k))),l=F[0]===0?[0,...end.filter(i=>i)]:end;if(l.length){q=T[l[0]].v;used.add(l[0]);qi=l[0];if(l[1]!==undefined&&!p){p=T[l[1]].v;used.add(l[1]);if(l[2]!==undefined&&!s){s=T[l[2]].v;used.add(l[2])}sure=!!s&&Math.abs(q*p-s)<=1||l[0]===0&&l.length===2}else sure=l[0]===0||!!p}}
  F=free();if(q&&!p&&F.length){const i=F.at(-1);if(i===T.length-1||T.slice(i+1).every((x,k)=>used.has(i+1+k))){p=T[i].v;const by=used.has(i-1);used.add(i);if(F.length>1||!by&&p<100)sure=false}}
  if(p&&s&&q&&Math.abs(q*p-s)>1)sure=false;if(!p&&s&&q){p=Math.round(s/q*100)/100}
  const text=T.filter((x,i)=>!used.has(i)&&!(x.k==='pr')).map(x=>x.t).join(' ').replace(/^[\s\-–—•*.)]+|[\s\-–—،,.:]+$/g,'').replace(/^و (?=\S)/,'').trim();
  if(!solid()&&!/\d×\d/.test(text)&&!(u==='roll'&&/\d/.test(text)))return{bad:true};if(free().length)sure=false;if(!q){q=0;sure=false}
  return{text:u==='roll'&&!/\p{L}{2}/u.test(text)?'لفة '+text:text,q,p,s,u:UW[u]||'',sure}}
export function msg(txt){const o={from:'',to:'',phone:'',date:'',kind:'unknown',lines:[],foot:[],left:[]},all=norm(txt);let sure=true,who='';o.kind=BOUGHT.test(all)?'purchase':SOLD.test(all)||WANT.test(all)?'sale':'unknown';
  let L=String(txt||'').replace(/\r/g,'').split('\n').map(x=>{const z=/^\s*[\[\u200e\u200f]*\s*\d{1,4}[\/\-.]\d{1,2}(?:[\/\-.]\d{1,4})?[,،]?\s*\d{1,2}:\d{2}(?::\d{2})?\s*(?:[^\s\]\-:]{1,2})?\s*[\]\-–]\s*([^:]{1,60}):\s*(.*)$/u.exec(lat(x));if(z){who||=z[1].trim();return z[2]}return x}).flatMap(x=>x.split(/\s*[؛;+•]\s*|[،,](?!\d)\s*/)).flatMap(x=>{const l=lat(x).split(/\s+و ?(?=\d+(?:\.\d+)? ?(?!جني|ج )\p{L}{3})/u);return l.length>1&&l.every(y=>/\d/.test(y)&&/\p{L}{3}/u.test(y))?l:[x]}).map(x=>x.replace(/^\s*[-–—*•▪️☑️✅✔·]+\s*/u,'').trim()).filter(Boolean);
  /* ترقيم السطور (1- 2- 3-) مش عدد */
  const nb=L.map(x=>/^(\d{1,2})\s*[-.)\/_]\s*(?=\D)/.exec(lat(x)));if(nb.filter(Boolean).length>1){let e=1;const ok=nb.every(z=>!z||+z[1]===e++);if(ok)L=L.map((x,i)=>nb[i]?lat(x).slice(nb[i][0].length):x)}
  for(let x of L){const n=norm(x),ph=/(?:\+?20|0)?1[0125]\d{8}(?!\d)/.exec(lat(x).replace(/(\d)[ -](?=\d)/g,'$1'));if(ph){o.phone||='0'+ph[0].replace(/^\+?20|^0/,'');x=lat(x).replace(/\+?\d[\d -]{9,}\d/,' ').replace(/(ال)?(موبايل|تليفون|رقم|رقمي|واتساب)/g,' ').trim();if(!/\p{L}{2}/u.test(x))continue}
    const dt=/^(?:(?:ال)?تاريخ|يوم)?\D{0,8}(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/.exec(lat(x).trim());if(dt){o.date=`${dt[3]}-${dt[2].padStart(2,'0')}-${dt[1].padStart(2,'0')}`;continue}
    const nm=NM.exec(norm(x));if(nm&&!/\d/.test(nm[1])){const v=x.trim().split(/\s+/).slice(-nm[1].split(' ').length).join(' ');if(o.kind==='purchase')o.from=v;else o.to=v;continue}
    if(FW.test(n)){const w=split(x),i=w.findIndex(y=>/^-?\d+(\.\d+)?$/.test(y)),z=i<0?w.map((_,k)=>numWords(w,k)).find(Boolean):{v:+w[i]};if(z){o.foot.push({t:n.replace(/[\d.]+/g,'').replace(/عربون|دفعت/,'مدفوع').trim(),n:String(z.v)});continue}}
    if(x.split(/\s+/).every(y=>HI.test(norm(y))||/^[^\p{L}\d]+$/u.test(y)))continue;
    const r=row(x);if(!r)continue;if(r.bad||!r.q&&!r.p){if(/\d/.test(lat(x))||o.lines.length||r.bad)sure=false;o.left.push(x);continue}
    if(!r.sure)sure=false;o.lines.push({text:r.text,dq:r.q?String(r.q):'',dp:r.p?String(r.p):'',ds:r.s?String(r.s):'',u:r.u})}
  if(who){if(/^[+\d\s-]{8,}$/.test(who)){const d=who.replace(/\D/g,'').replace(/^20/,'0');o.phone||=d}else if(!o.from&&!o.to)o[o.kind==='purchase'?'from':'to']=who}
  o.sure=sure&&o.lines.length>0;return o}
/* الأرقام اللي في الكلام كلها، عشان نتأكد إن الخدمة ما زودتش رقم من عندها */
export function numsIn(t){const w=split(t),o=new Set();for(let i=0;i<w.length;i++){for(const x of w[i].match(/\d+(?:\.\d+)?/g)||[])o.add(+x);const n=norm(w[i]),b=n[0]==='ب'&&NW[n.slice(1)]!==undefined?numWords([n.slice(1),...w.slice(i+1)]):numWords(w,i);if(b){o.add(b.v);i+=b.n-1}else if(/2$/.test(QU[n]||''))o.add(2)}return o}
/* كلام OCR (جدول Markdown أو HTML أو سطور عادية) بيتحول لنفس شكل الجداول اللي البرنامج بيفهمها.
   لو فيه جدول، اللي بره الجدول بناخد منه الإجمالي والخصم والتوصيل بس، عشان رقم الفاتورة والتليفون ما يبقوش أصناف */
const OCX=/تاريخ|تليفون|تلفون|موبايل|محمول|سجل|بطاقه|عنوان|فاتوره|رقم|date|phone|tel|invoice/,OCF=/^\W*(ال|و)?(ال|ا)?(جمال|مجموع|صافي|خصم|توصيل|نقل|شحن|مشال|ضريب|مدفوع|واصل|باقي|متبقي|total|discount)/;
export function sheet(txt,cnt){const ent={amp:'&',lt:'<',gt:'>',nbsp:' ',quot:'"'},cl=x=>String(x).replace(/<br\s*\/?>/gi,' ').replace(/<[^>]*>/g,'').replace(/&(amp|lt|gt|nbsp|quot);/g,(_,k)=>ent[k]).replace(/\\times/g,'×').replace(/\\?\$|\*\*|__|`/g,'').replace(/\\([|*_#\-.])/g,'$1').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/\s+/g,' ').trim(),
  isN=x=>/^-?\d[\d.,]*(\/-?)?$/.test(lat(x).replace(/[,،٬](?=\d{3})/g,'')),out=[],loose=[];let cur=null;const add=c=>{(cur??=[]).push(c)},shut=()=>{if(cur?.length>1||cur?.[0]?.length>2)out.push(cur);else if(cur)loose.push(...cur);cur=null};
  const src=String(txt||'').replace(/\r/g,'').replace(/<table[\s\S]*?(?:<\/table>|$)/gi,t=>'\n'+[...t.matchAll(/<tr[\s\S]*?(?=<tr|<\/tr>|<\/table>|$)/gi)].map(r=>'|'+[...r[0].matchAll(/<t[dh]([^>]*)>([\s\S]*?)(?=<t[dh]|<\/t[dh]>|$)/gi)].map(c=>cl(c[2]).replace(/\|/g,' ')+'|'.repeat(Math.max(1,+(/colspan="?(\d+)/i.exec(c[1])?.[1]||1)))).join('')).join('\n')+'\n');
  for(const l of src.split('\n')){if(!l.trim()){continue}
    if(/^\s*\|/.test(l)||(l.match(/(?<!\\)\|/g)||[]).length>1){if(/^[\s|:\-–—]+$/.test(l)&&/-/.test(l))continue;const c=l.trim().replace(/^\|/,'').replace(/(?<!\\)\|$/,'').split(/(?<!\\)\|/).map(cl);if(c.some(Boolean))add(c);continue}
    shut();const t=l.split(/\t+| {3,}/).map(cl).filter(Boolean);if(t.length)loose.push(t)}
  shut();
  /* إجمالي مكتوب رقمين أو أكتر جنب بعض (٢٦ ٠٦٥): مش عارفين الترتيب، فبنسيبه بدل ما نكتب رقم غلط */
  const ft=x=>{const v=x.match(/\d[\d.,]*/g)||[],g=/(\d[\d.,]*)\s*(?:جنيه|ج(?!\p{L}))/u.exec(x)?.[1]||(v.length===1?v[0]:'');return[x.replace(/[\d.,:=\-–—]+/g,' ').replace(/\s+/g,' ').trim(),g]};
  /* سطر عادي: الأرقام اللي على الطرفين خانات، واللي في النص من اسم الصنف */
  const cells=t=>t.length>1&&t.some(isN)?t:(()=>{const w=t.join(' ').split(' '),a=[],b=[];while(w.length>1&&isN(w.at(-1)))b.unshift(w.pop());while(w.length>1&&isN(w[0]))a.push(w.shift());return[...a,w.join(' '),...b]})();
  const rows=loose.filter(t=>{const s=t.join(' '),n=norm(s);if(OCF.test(n))return/\d/.test(n);return!out.length&&/\p{L}{2}/u.test(s)&&!OCX.test(n)&&!/\d{8}/.test(n.replace(/[ -]/g,''))&&(cnt||/\d/.test(n))}).map(t=>OCF.test(norm(t.join(' ')))?ft(lat(t.join(' '))):cells(t)).filter(r=>cnt||r.some(isN));
  const T=(g,w)=>({columnCount:w,cells:g.flatMap((r,i)=>r.map((content,k)=>({rowIndex:i,columnIndex:k,content})).filter(c=>c.content))});
  return{content:cl(src.split('\n').filter(l=>!OCF.test(norm(l))||!/^\D*\d[\d.,]*\s+\d/.test(lat(l))).join('\n').replace(/[|\n\t]+/g,' ')),tables:[...out.map(g=>T(g,Math.max(...g.map(r=>r.length)))),...(rows.length?[T(rows,0)]:[])]}}
