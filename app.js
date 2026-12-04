fetch('apps.json').then(r=>r.json()).then(apps=>{
 const g=document.getElementById('grid');
 g.innerHTML=apps.map(a=>`<article class="card"><div class="top"><div class="ic" style="background:${a.color}">${a.icon}</div><div><h2>${a.name}</h2><div class="tag">${a.tag}</div></div></div>
 <p class="desc">${a.desc}</p><ul>${a.features.map(f=>`<li>${f}</li>`).join('')}</ul>
 <div class="meta">${[a.version&&'الإصدار '+a.version,a.size].filter(Boolean).join(' · ')}</div>
 ${a.status==='soon'?'<a class="btn off">قريبًا</a>':`<a class="btn" href="${a.download}" rel="noopener">تنزيل APK</a>`}</article>`).join('');
});
