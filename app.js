const norm=s=>(s||'').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
let apps=[];
const g=document.getElementById('grid'),q=document.getElementById('q'),empty=document.getElementById('empty'),
      search=document.querySelector('.search'),back=document.getElementById('back');
const hashId=()=>(location.hash||'').replace(/^#\/?/,'').trim().toLowerCase();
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
 ${a.status==='soon'?'<a class="btn off">قريبًا</a>':`<a class="btn" href="${a.download}" rel="noopener">تنزيل APK</a>`}</article>`).join('');
}
fetch('apps.json').then(r=>r.json()).then(d=>{apps=d;render();});
q.addEventListener('input',render);
document.getElementById('clr').addEventListener('click',()=>{q.value='';render();q.focus();});
window.addEventListener('hashchange',render);
