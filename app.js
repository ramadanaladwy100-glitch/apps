const norm=s=>(s||'').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
const FORM='https://docs.google.com/forms/d/e/1FAIpQLSc_0xbg5zEM2SCrHt88_-yzuHhQsBmipovpD4MBYF0to2aBow/viewform';
const FORM_APP_ENTRY='entry.1063261925';
const REVIEWS_CSV='https://docs.google.com/spreadsheets/d/e/2PACX-1vSNYubuuURJqdUNPfhVP0YNTv2Bpi3a8O74Cl18OVYyfWXopS62FG53Lkehv6Z51kgqP7xZNFoiMqHc/pub?gid=2032935832&single=true&output=csv';

let apps=[],reviews={};
const g=document.getElementById('grid'),q=document.getElementById('q'),empty=document.getElementById('empty'),
      search=document.querySelector('.search'),back=document.getElementById('back');
const hashId=()=>(location.hash||'').replace(/^#\/?/,'').trim().toLowerCase();

const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const starStr=n=>{n=Math.max(0,Math.min(5,Math.round(n||0)));return '★★★★★'.slice(0,n)+'☆☆☆☆☆'.slice(0,5-n);};
const fmt1=n=>(Math.round(n*10)/10).toFixed(1);

function parseTs(s){
  const m=String(s||'').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})[ ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if(!m) return 0;
  let a=+m[1],b=+m[2],mo,d;
  if(a>12){d=a;mo=b;} else {mo=a;d=b;}
  const t=new Date(+m[3],mo-1,d,+m[4],+m[5],+(m[6]||0)).getTime();
  return isNaN(t)?0:t;
}
function ago(ts){
  if(!ts) return '';
  const d=Math.floor((Date.now()-ts)/86400000);
  if(d<=0) return 'النهاردة';
  if(d===1) return 'امبارح';
  if(d<7) return 'من '+d+' أيام';
  if(d<30) return 'من '+Math.floor(d/7)+' أسابيع';
  const dt=new Date(ts);
  return dt.getDate()+'/'+(dt.getMonth()+1)+'/'+dt.getFullYear();
}

function parseCsv(t){
  t=String(t||'').replace(/^\uFEFF/,'');
  const rows=[];let row=[],cur='',inQ=false;
  for(let i=0;i<t.length;i++){
    const c=t[i];
    if(inQ){
      if(c==='"'){ if(t[i+1]==='"'){cur+='"';i++;} else inQ=false; } else cur+=c;
    } else if(c==='"'){ inQ=true; }
    else if(c===','){ row.push(cur);cur=''; }
    else if(c==='\n'){ row.push(cur);cur='';rows.push(row);row=[]; }
    else if(c!=='\r'){ cur+=c; }
  }
  if(cur!==''||row.length){ row.push(cur);rows.push(row); }
  return rows.filter(r=>r.some(x=>String(x).trim()!==''));
}

function loadReviews(){
  fetch(REVIEWS_CSV,{cache:'no-store'}).then(r=>r.text()).then(t=>{
    const rows=parseCsv(t);
    const head=rows.shift()||[];
    const col={ts:-1,app:-1,rate:-1,name:-1,text:-1};
    head.forEach((h,i)=>{
      if(/timestamp/i.test(h)) col.ts=i;
      else if(/التطبيق/.test(h)) col.app=i;
      else if(/تقييمك/.test(h)) col.rate=i;
      else if(/اسمك/.test(h)) col.name=i;
      else if(/تعليقك/.test(h)) col.text=i;
    });
    if(col.app<0||col.rate<0) return;
    const byName={};
    apps.forEach(a=>{ byName[norm(a.name)]=a.id; });
    const agg={};
    rows.forEach(r=>{
      const id=byName[norm(r[col.app]||'')];
      const rate=parseInt(String(r[col.rate]||'').trim(),10);
      if(!id||!(rate>=1&&rate<=5)) return;
      (agg[id]=agg[id]||[]).push({
        rate:rate,
        name:String(col.name>=0?(r[col.name]||''):'').trim(),
        text:String(col.text>=0?(r[col.text]||''):'').trim(),
        ts:parseTs(col.ts>=0?r[col.ts]:'')
      });
    });
    const out={};
    Object.keys(agg).forEach(id=>{
      const list=agg[id].sort((a,b)=>b.ts-a.ts);
      const sum=list.reduce((s,x)=>s+x.rate,0);
      out[id]={count:list.length,avg:sum/list.length,list:list};
    });
    reviews=out;
    render();
  }).catch(()=>{});
}

function revBlock(a){
  const r=reviews[a.id];
  const n=r?r.count:0, avg=r?r.avg:0;
  const list=(r?r.list:[]).filter(x=>x.text);
  const line=n
    ? `<span class="stars" aria-hidden="true">${starStr(avg)}</span><b>${fmt1(avg)}</b><span class="rv-n">(${n} تقييم)</span>`
    : `<span class="rv-n">لسه مفيش تقييم — كن أول واحد يقيّمه</span>`;
  const cmts=list.length
    ? `<div class="cmts" id="cm-${esc(a.id)}" hidden>${list.slice(0,6).map(c=>
        `<div class="cmt"><div class="cmt-h"><span class="stars" aria-hidden="true">${starStr(c.rate)}</span><b>${esc(c.name||'زائر')}</b><span class="cmt-d">${ago(c.ts)}</span></div><p>${esc(c.text)}</p></div>`).join('')}${list.length>6?`<p class="cmt-more">وفيه ${list.length-6} آراء تانية</p>`:''}</div>`
    : '';
  return `<div class="rv"><div class="rv-line">${line}</div>
    <div class="rv-act"><button type="button" class="rv-open" data-app="${esc(a.name)}">قيّم أو اكتب رأيك</button>
    ${list.length?`<button type="button" class="rv-show" data-id="${esc(a.id)}" data-n="${list.length}">الآراء (${list.length})</button>`:''}</div>${cmts}</div>`;
}

function render(){
  const only=hashId(),t=norm(q.value.trim());
  let list=apps.filter(a=>!t||norm([a.name,a.tag,a.desc,...(a.features||[])].join(' ')).includes(t));
  const one=only?apps.find(a=>String(a.id).toLowerCase()===only):null;
  if(one)list=[one];
  const single=!!one;
  search.style.display=single?'none':'flex';
  back.hidden=!single;
  document.title=single?one.name+' · متجر تطبيقات رمضان':'متجر تطبيقات رمضان';
  empty.hidden=list.length>0;
  g.innerHTML=list.map(a=>`<article class="card"><div class="top"><div class="ic" style="background:${a.color}">${a.iconUrl?`<img src="${a.iconUrl}" alt="">`:a.icon}</div><div><h2>${a.name}</h2><div class="tag">${a.tag}</div></div></div>
 <p class="desc">${a.desc}</p><ul>${(a.features||[]).map(f=>`<li>${f}</li>`).join('')}</ul>
 <div class="meta">${[a.version&&('الإصدار '+a.version+(a.versionCode?' ('+a.versionCode+')':'')),a.size].filter(Boolean).join(' · ')}</div>
 ${a.status==='soon'?'<a class="btn off">قريبًا</a>':`<a class="btn" href="${a.download}" rel="noopener">تنزيل APK</a>`}
 ${revBlock(a)}</article>`).join('');
}

const sheet=document.getElementById('sheet'),frame=document.getElementById('sheet-frame'),
      sheetTitle=document.getElementById('sheet-title'),sheetExt=document.getElementById('sheet-ext');
function openSheet(appName){
  const plain=FORM+'?usp=pp_url&'+FORM_APP_ENTRY+'='+encodeURIComponent(appName||'');
  const u=plain+'&embedded=true';
  sheetTitle.textContent='قيّم '+(appName||'التطبيق');
  sheetExt.href=plain;
  frame.src=u;
  sheet.hidden=false;
  document.body.classList.add('lock');
}
function closeSheet(){
  sheet.hidden=true;
  document.body.classList.remove('lock');
  frame.src='about:blank';
}
document.getElementById('sheet-close').addEventListener('click',closeSheet);
document.querySelector('.sheet-bg').addEventListener('click',closeSheet);
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&!sheet.hidden) closeSheet(); });

g.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b) return;
  if(b.classList.contains('rv-open')){ openSheet(b.dataset.app); return; }
  if(b.classList.contains('rv-show')){
    const c=document.getElementById('cm-'+b.dataset.id);
    if(!c) return;
    c.hidden=!c.hidden;
    b.textContent=c.hidden?('الآراء ('+b.dataset.n+')'):'إخفاء الآراء';
  }
});

fetch('apps.json').then(r=>r.json()).then(d=>{apps=d;render();loadReviews();}).catch(()=>{});
q.addEventListener('input',render);
document.getElementById('clr').addEventListener('click',()=>{q.value='';render();q.focus();});
window.addEventListener('hashchange',render);
