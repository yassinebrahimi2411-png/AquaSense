const $=s=>document.querySelector(s), esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const T={
en:'Nothing is stored: export CSV before closing this page.|Main pool|Kids pool|Indoor pool / Spa|New measurement|Operator|Method|Reagent lot|Expiry|Min. seconds|Max. seconds|Enter timings from your reagent leaflet.|Reagent added: start timer|Reading|Exact value|Below range|Above range|Colour flashed or faded|Save reading|Cancel test|Alerts|Acknowledge|History|Export CSV|Reset data|Correct pH first. Do not dose chlorine.|Retest to confirm. Follow product instructions and pool procedures.|No data|Excellent|Monitor|Urgent action|Incomplete|seconds elapsed|Free chlorine|Total chlorine|Combined chlorine|Acknowledged|Tap again to confirm',
fr:'Rien n’est enregistré : exportez le CSV avant de fermer.|Piscine principale|Pataugeoire|Bassin couvert / Spa|Nouvelle mesure|Opérateur|Méthode|Lot réactif|Péremption|Secondes min.|Secondes max.|Saisissez les délais de la notice du réactif.|Réactif ajouté : démarrer|Lecture|Valeur exacte|Sous la plage|Au-dessus de la plage|Couleur fugace ou décolorée|Enregistrer|Annuler le test|Alertes|Acquitter|Historique|Exporter CSV|Effacer les données|Corrigez d’abord le pH. Ne dosez pas de chlore.|Refaites une mesure. Suivez la notice et les procédures du bassin.|Aucune donnée|Excellente|À surveiller|Intervention urgente|Incomplet|secondes écoulées|Chlore libre|Chlore total|Chlore combiné|Acquittée|Touchez encore pour confirmer',
ar:'لا يُحفظ أي شيء: صدّر CSV قبل إغلاق الصفحة.|المسبح الرئيسي|مسبح الأطفال|المسبح المغطى / السبا|قياس جديد|المشغّل|الطريقة|دفعة الكاشف|انتهاء الصلاحية|أدنى ثوانٍ|أقصى ثوانٍ|أدخل المدة من نشرة الكاشف.|أضيف الكاشف: ابدأ المؤقت|القراءة|قيمة دقيقة|أقل من المدى|أعلى من المدى|ظهر اللون ثم اختفى|حفظ القراءة|إلغاء الاختبار|التنبيهات|إقرار|السجل|تصدير CSV|مسح البيانات|صحّح pH أولاً. لا تضف الكلور.|أعد القياس للتأكد. اتبع تعليمات المنتج وإجراءات المسبح.|لا توجد بيانات|ممتاز|للمراقبة|تدخل عاجل|غير مكتمل|ثانية مضت|الكلور الحر|الكلور الكلي|الكلور المتحد|تم الإقرار|المس مجدداً للتأكيد'};
const fresh=()=>({lang:"en",pool:0,op:"",rows:[],alerts:[],cfg:{},pending:{}});
let S=fresh();
let method='ph', errors=[], downloads=null;
const save=()=>{};
const t=i=>T[S.lang].split('|')[i];
const name=p=>({ph:'pH',freeChlorine:t(33),totalChlorine:t(34),combinedChlorine:t(35)})[p];
const show=r=>!r||r.kind==='invalid'?'—':(r.kind==='below'?'< ':r.kind==='above'?'> ':'')+Number(r.value.toFixed(2));
const last=p=>S.rows.findLast(r=>r.pool===S.pool&&r.param===p);
const color=s=>({COMPLIANT:'ok',WARNING:'warn',ALERT:'bad'})[s]||'';

function render(){
  document.documentElement.lang=S.lang; document.documentElement.dir=S.lang==='ar'?'rtl':'ltr';
  const st=Object.fromEntries(['ph','freeChlorine','totalChlorine','combinedChlorine'].map(p=>[p,last(p)?.status||'UNKNOWN']));
  const score={EXCELLENT:28,WATCH:29,URGENT:30,INCOMPLETE:31}[overall(st)];
  const pend=S.pending[S.pool], step=pend?.run?'run':pend?'dpd3':method;
  const m=pend?(pend.run?.method||'dpd3'):method, c=S.cfg[m]||{};
  const field=(id,label,type,val)=>`<label>${label}<input id="${id}" type="${type}" step="any" value="${esc(val)}"></label>`;
  $('#top').innerHTML=`
  <header><b>AquaSense</b><button id="theme">◐</button>
  <select id="lang">${['en','fr','ar'].map(l=>`<option ${l===S.lang?'selected':''}>${l}</option>`).join('')}</select></header>
  <nav>${[1,2,3].map((n,i)=>`<button data-pool="${i}" class="${i===S.pool?'on':''}">${t(n)}</button>`).join('')}</nav>
`;
  $('#app').innerHTML=`
  <p class="note">${t(0)}</p>
  <div class="rounds">${[8,14,20].map(h=>{const now=new Date(),done=S.rows.some(r=>{const d=new Date(r.at);return r.pool===S.pool&&d.toDateString()===now.toDateString()&&d.getHours()>=h-2&&d.getHours()<h+4});return `<span class="${done?'ok':now.getHours()>h?'bad':''}">${String(h).padStart(2,'0')}:00 ${done?'✓':now.getHours()>h?'!':'…'}</span>`}).join('')}</div>
  ${S.alerts.filter(a=>a.poolId===S.pool&&!a.resolved).map(a=>`<div class="alert ${a.acknowledged?'small':''}"><b>${name(a.param)}: ${show(last(a.param)?.reading)}</b>
   <div>${t(a.param!=='ph'&&!chlorineDosingAllowed(st.ph)?25:26)}</div>${a.acknowledged?t(36):`<button data-ack="${a.id}">${t(21)}</button>`}</div>`).join('')}
  <h2>${t(score)}</h2>
  <div class="grid">${['ph','freeChlorine','totalChlorine','combinedChlorine'].map(p=>`<div class="card ${color(st[p])}">${name(p)}<strong>${show(last(p)?.reading)}</strong><small>${p==='ph'?'':'mg/L '}${st[p]==='UNKNOWN'?t(27):st[p]}</small></div>`).join('')}</div>
  <section><h3>${t(4)}</h3>
  ${field('op',t(5),'text',S.op)}
  ${pend?`<p><b>${m.toUpperCase()}</b></p>`:`<label>${t(6)}<select id="method"><option value="ph" ${m==='ph'?'selected':''}>pH (Phenol Red)</option><option value="dpd1" ${m==='dpd1'?'selected':''}>DPD1 → DPD3</option></select></label>`}
  ${step!=='run'?`<p class="note">${t(11)}</p>${field('lot',t(7),'text',c.lot)}${field('exp',t(8),'date',c.exp)}${field('min',t(9),'number',c.min)}${field('max',t(10),'number',c.max)}<button id="start">${t(12)} (${m.toUpperCase()})</button>`
  :`<p id="clock"></p><label>${t(13)}<select id="kind"><option value="value">${t(14)}</option><option value="below">${t(15)}</option><option value="above">${t(16)}</option></select></label>${field('val',t(13),'number','')}<label class="row"><input id="bleach" type="checkbox">${t(17)}</label><button id="ok">${t(18)}</button>`}
  ${pend?`<button id="cancel">${t(19)}</button>`:''}
  <p class="err">${errors.join(' · ')}</p></section>
  <section><h3>${t(22)}</h3><div class="scroll"><table>${S.rows.filter(r=>r.pool===S.pool).reverse().map(r=>`<tr><td>${new Date(r.at).toLocaleString(S.lang)}</td><td>${name(r.param)}</td><td dir="ltr">${show(r.reading)}</td><td>${r.status}</td><td>${esc(r.op)}</td></tr>`).join('')}</table></div>
  <button id="csv">${t(23)}</button><button id="reset">${t(24)}</button></section>`;
}
function add(param,reading,at,extra){
  const row={id:crypto.randomUUID(),pool:S.pool,param,reading,at,status:classify(param,reading),...extra};
  S.rows.push(row);
  const meas={id:row.id,poolId:S.pool,param,reading,takenAt:at,valid:true,source:'MANUAL'};
  S.alerts=S.alerts.map(a=>applyMeasurement(a,meas));
  if(row.status==='ALERT'&&!S.alerts.some(a=>a.poolId===S.pool&&a.param===param&&!a.resolved))
    S.alerts.push({id:crypto.randomUUID(),poolId:S.pool,param,openedAt:at});
}
function submit(){
  const p=S.pending[S.pool], run=p.run, now=Date.now(), raw=$('#val').value, n=Number(raw);
  const reading=raw!==''&&n>=0?{kind:$('#kind').value,value:n}:{kind:'invalid'};
  const step={sampleId:p.sample,poolId:S.pool,operatorId:S.op.trim(),reading,reagent:run.reagent,addedAt:run.addedAt,readAt:now,bleachingSuspected:$('#bleach').checked};
  const extra={op:step.operatorId,sample:p.sample,lot:run.reagent.lot,method:run.method};
  if(run.method==='dpd3'){
    const r=completeSequence(p.dpd1,step); if(!r.ok){errors=r.errors;return}
    add('freeChlorine',r.free,p.dpd1.readAt,{...extra,op:p.dpd1.operatorId,lot:p.dpd1.reagent.lot,method:'dpd1'});
    add('totalChlorine',r.total,now,extra); add('combinedChlorine',r.combined,now,extra);
  }else{
    errors=checkStep(step); if(errors.length)return;
    if(run.method==='dpd1'){p.dpd1=step;delete p.run;return}
    add('ph',reading,now,extra);
  }
  delete S.pending[S.pool];
}
document.addEventListener('change',e=>{
  const {id,value}=e.target;
  if(id==='pool')S.pool=+value; else if(id==='lang')S.lang=value; else if(id==='method')method=value; else if(id==='op'){S.op=value;save();return} else return;
  errors=[];save();render();
});
let armed=false;
document.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b)return; errors=[];
  if(b.id==='reset'){if(!armed){armed=true;b.textContent=t(37);return}S={...fresh(),lang:S.lang}}
  armed=false;
  if(b.dataset.ack)S.alerts=S.alerts.map(a=>a.id===b.dataset.ack?acknowledge(a,S.op||'?',Date.now()):a);
  if(b.dataset.pool){S.pool=+b.dataset.pool;showPool(S.pool);enter()}
  if(b.id==='theme'){const d=document.documentElement,dark=d.dataset.theme?d.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;d.dataset.theme=dark?'light':'dark'}
  if(b.closest('#ble'))return;
  if(b.id==='cancel')delete S.pending[S.pool];
  if(b.id==='start'){
    const p=S.pending[S.pool]||{sample:crypto.randomUUID()}, m=p.dpd1?'dpd3':method;
    const c={lot:$('#lot').value.trim(),exp:$('#exp').value,min:$('#min').value,max:$('#max').value};
    if(!S.op.trim()||Object.values(c).includes(''))errors=['REQUIRED: '+[5,7,8,9,10].map(t).join(', ')];
    else{const reagent={lot:c.lot,expiresAt:Date.parse(c.exp+'T23:59:59'),minSeconds:+c.min,maxSeconds:+c.max};
      if(Date.now()>=reagent.expiresAt)errors=['REAGENT_EXPIRED'];
      else{S.cfg[m]=c;p.run={method:m,reagent,addedAt:Date.now()};S.pending[S.pool]=p}}
  }
  if(b.id==='ok')submit();
  if(b.id==='csv'){
    const q=x=>`"${String(x??'').replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')}"`;
    const rows=[['id','pool','time','parameter','range','value','status','operator','method','lot','sample','source'],
      ...S.rows.filter(r=>r.pool===S.pool).map(r=>[r.id,t(r.pool+1),new Date(r.at).toISOString(),r.param,r.reading.kind,S.lang==='en'?r.reading.value:String(r.reading.value??'').replace('.',','),r.status,r.op,r.method,r.lot,r.sample,'MANUAL_TEST'])];
    exportFile(`registre_hotel_${new Date().toISOString().slice(0,10)}.csv`,'\ufeff'+rows.map(r=>r.map(q).join(';')).join('\r\n'));
    return;
  }
  const keep=errors.length&&(b.id==='ok'||b.id==='start'); save(); if(!keep)render(); else $('.err').textContent=errors.join(' · ');
});
setInterval(()=>{const r=S.pending[S.pool]?.run,c=$('#clock');if(r&&c)c.textContent=Math.floor((Date.now()-r.addedAt)/1000)+' '+t(32)+` (${r.reagent.minSeconds}–${r.reagent.maxSeconds})`},500);
render();
async function exportFile(filename,data){
  if(typeof window.claude?.use==='function'){const d=await window.claude.use('downloads');if(d)return d.save({filename,data}).catch(()=>{})}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/csv'}));a.download=filename;a.click();
}
function enter(){const a=$('#app');a.classList.remove('enter');void a.offsetWidth;a.classList.add('enter')}
enter();
