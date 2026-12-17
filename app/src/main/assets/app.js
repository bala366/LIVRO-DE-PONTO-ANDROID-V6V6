const STORE='livroPontoDataV1';
const now=()=>new Date();
const ymd=d=>{const x=new Date(d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
const hm=d=>new Date(d).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const minsToHM=m=>`${String(Math.floor(Math.max(0,m)/60)).padStart(2,'0')}:${String(Math.round(Math.max(0,m)%60)).padStart(2,'0')}`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));

let data=startup()||{
  company:'Empresa Local',defaultHours:8,
  employees:[],
  punches:[],activeEmployeeId:null
};
if(!data.activeEmployeeId&&data.employees[0])data.activeEmployeeId=data.employees[0].id;
const save=persist;
const toast=t=>{const e=document.querySelector('#toast');e.textContent=t;e.style.display='block';setTimeout(()=>e.style.display='none',2600)};
const employee=id=>data.employees.find(e=>e.id===id);
const today=()=>ymd(new Date());
const dayPunches=(empId,date=today())=>data.punches.filter(p=>p.employeeId===empId&&p.date===date).sort((a,b)=>a.time.localeCompare(b.time));
const typeLabel={entrada:'Entrada',almoco_saida:'Saída Almoço',almoco_retorno:'Retorno Almoço',saida:'Saída',extra:'Hora Extra'};

function calcDay(empId,date){
  const p=dayPunches(empId,date); const get=t=>p.filter(x=>x.type===t).at(-1);
  const a=get('entrada'),b=get('almoco_saida'),c=get('almoco_retorno'),d=get('saida');
  const diff=(x,y)=>x&&y?Math.max(0,(new Date(`${date}T${y.time}`)-new Date(`${date}T${x.time}`))/60000):0;
  const current=date===today()?{time:hm(now())}:null;
  // Count recorded intervals; never invent a one-hour lunch or an exit.
  let worked=0;
  if(!b&&!c) worked=diff(a,d||current);
  else {
    worked=diff(a,b);
    if(b&&c&&c.time>=b.time) worked+=diff(c,d||current);
  }
  const emp=employee(empId); const goal=(emp?.hours||data.defaultHours||8)*60; const extra=Math.max(0,worked-goal);
  return {worked,extra,total:worked};
}
function registerPunch(empId,type,date=today(),time=hm(now())){
  if(!empId)return toast('Cadastre ou selecione um funcionário.');
  if(!validDate(date)||!validTime(time))return toast('Informe uma data e um horário válidos.');
  if(type!=='extra'&&dayPunches(empId,date).some(p=>p.type===type))return toast('Batida existente. Use Registros > Editar.');
  data.punches.push({id:crypto.randomUUID(),employeeId:empId,type,date,time,createdAt:new Date().toISOString()});data.activeEmployeeId=empId;save();renderAll();toast(`${typeLabel[type]} registrada às ${time}.`);
}
function renderHeader(){const d=new Date();document.querySelector('#todayDate').textContent=d.toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'});document.querySelector('#todayWeek').textContent=d.toLocaleDateString('pt-BR',{weekday:'long'});document.querySelector('#monthLabel').textContent=d.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});}
function renderDashboard(){
  document.querySelector('#statEmployees').textContent=data.employees.length;
  const present=new Set(data.punches.filter(p=>p.date===today()&&p.type==='entrada').map(p=>p.employeeId));document.querySelector('#statPresent').textContent=present.size;
  let total=0,extra=0; data.employees.forEach(e=>{const c=calcDay(e.id,today());total+=c.worked;extra+=c.extra});document.querySelector('#statHours').textContent=minsToHM(total);document.querySelector('#statExtra').textContent=minsToHM(extra);
  const emp=employee(data.activeEmployeeId);document.querySelector('#activeName').textContent=emp?.name||'Nenhum funcionário selecionado';document.querySelector('#activeMeta').textContent=emp?`Código: ${emp.code} • Cargo: ${emp.role}`:'Selecione um funcionário';
  const ps=emp?dayPunches(emp.id):[]; const last=t=>ps.filter(p=>p.type===t).at(-1)?.time||'--:--';document.querySelector('#timeEntrada').textContent=last('entrada');document.querySelector('#timeAlmocoSaida').textContent=last('almoco_saida');document.querySelector('#timeAlmocoRetorno').textContent=last('almoco_retorno');document.querySelector('#timeSaida').textContent=last('saida');
  const c=emp?calcDay(emp.id,today()):{worked:0,extra:0,total:0};document.querySelector('#journeyHours').textContent=minsToHM(c.worked);document.querySelector('#journeyExtra').textContent=minsToHM(c.extra);document.querySelector('#journeyTotal').textContent=minsToHM(c.total);document.querySelector('#workStatus').textContent=ps.some(p=>p.type==='entrada')&&!ps.some(p=>p.type==='saida')?'Em andamento':'Aguardando';
  const latest=[...data.punches].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,6);document.querySelector('#latestRecords').innerHTML=latest.length?latest.map(p=>`<div class="record-item"><i class="dot"></i><div><b>${esc(employee(p.employeeId)?.name||'Excluído')}</b><small>${typeLabel[p.type]} • ${new Date(p.date+'T12:00').toLocaleDateString('pt-BR')}</small></div><b>${p.time}</b></div>`).join(''):'<p>Nenhum registro ainda.</p>';
  const month=today().slice(0,7);const dates=[...new Set(data.punches.filter(p=>p.date.startsWith(month)&&p.type==='entrada').map(p=>`${p.employeeId}|${p.date}`))];let mw=0,me=0;dates.forEach(k=>{const [id,dt]=k.split('|'),cc=calcDay(id,dt);mw+=cc.worked;me+=cc.extra});document.querySelector('#monthDays').textContent=new Set(dates.map(x=>x.split('|')[1])).size;document.querySelector('#monthHours').textContent=minsToHM(mw);document.querySelector('#monthExtra').textContent=minsToHM(me);
}
function renderEmployees(){const sel=document.querySelector('#punchEmployee');sel.innerHTML=data.employees.map(e=>`<option value="${e.id}" ${e.id===data.activeEmployeeId?'selected':''}>${esc(e.code)} - ${esc(e.name)}</option>`).join('');document.querySelector('#employeeList').innerHTML=`<table class="data-table"><thead><tr><th>Código</th><th>Nome</th><th>Cargo</th><th>Jornada</th><th>Ações</th></tr></thead><tbody>${data.employees.map(e=>`<tr><td>${esc(e.code)}</td><td>${esc(e.name)}</td><td>${esc(e.role)}</td><td>${e.hours}h</td><td><button class="edit" data-edit="${e.id}">Editar</button> <button class="delete" data-del="${e.id}">Excluir</button></td></tr>`).join('')}</tbody></table>`;}
function renderRecords(){const q=(document.querySelector('#recordSearch')?.value||'').toLowerCase();let arr=[...data.punches].sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));if(q)arr=arr.filter(p=>`${employee(p.employeeId)?.name} ${p.date} ${new Date(p.date+'T12:00').toLocaleDateString('pt-BR')} ${typeLabel[p.type]}`.toLowerCase().includes(q));document.querySelector('#recordsTable').innerHTML=`<table class="data-table"><thead><tr><th>Data</th><th>Hora</th><th>Funcionário</th><th>Tipo</th><th>Ação</th></tr></thead><tbody>${arr.map(p=>`<tr><td>${new Date(p.date+'T12:00').toLocaleDateString('pt-BR')}</td><td>${esc(p.time)}${p.adjustedAt?'<small class="adjusted-mark">Ajustado</small>':''}</td><td>${esc(employee(p.employeeId)?.name||'Excluído')}</td><td>${typeLabel[p.type]}</td><td><button class="delete" data-del-punch="${p.id}">Excluir</button> <button class="edit" data-edit-punch="${p.id}">Editar</button> <button class="ghost" data-complete-punch="${p.id}">Completar dia</button></td></tr>`).join('')}</tbody></table>`;}
const validTime=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(new Date(d+'T12:00'))&&ymd(d+'T12:00')===d;
const standardTypes=['entrada','almoco_saida','almoco_retorno','saida'];
const field=id=>document.getElementById(id);
let editingPunchId=null;
function openPunchDialog(record=null,source=null){
  if(!data.employees.length)return toast('Cadastre um funcionário primeiro.');
  editingPunchId=record?.id||null;
  const empId=record?.employeeId||source?.employeeId||data.activeEmployeeId||data.employees[0].id;
  const date=record?.date||source?.date||today();
  const selected=employee(empId);
  field('adjustEmployee').innerHTML=data.employees.map(e=>`<option value="${esc(e.id)}">${esc(e.code)} - ${esc(e.name)}</option>`).join('');
  if(!selected&&record)field('adjustEmployee').insertAdjacentHTML('beforeend',`<option value="${esc(empId)}">Funcionário excluído</option>`);
  field('adjustEmployee').value=empId;
  field('adjustDate').value=date;
  field('adjustDate').max=today();
  field('adjustType').innerHTML=Object.entries(typeLabel).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
  const existing=dayPunches(empId,date);
  field('adjustType').value=record?.type||(existing.some(p=>p.type==='entrada')&&!existing.some(p=>p.type==='saida')?'saida':standardTypes.find(t=>!existing.some(p=>p.type===t)))||'extra';
  field('adjustTime').value=record?.time||'';
  field('adjustReason').value='';
  field('adjustError').textContent='';
  field('adjustTitle').textContent=record?'Editar registro':'Incluir batida esquecida';
  field('adjustContext').textContent=record?`Original: ${record.date.split('-').reverse().join('/')} • ${record.time} • ${typeLabel[record.type]}`:'Informe a hora em que o funcionário realmente registraria o ponto.';
  field('punchDialog').showModal();
  field('adjustTime').focus();
}
function adjustmentError(msg){field('adjustError').textContent=msg;}
function auditChange(action,before,after,reason){
  if(!Array.isArray(data.adjustments))data.adjustments=[];
  data.adjustments.push({id:crypto.randomUUID(),action,at:new Date().toISOString(),reason,before:before?{...before}:null,after:after?{...after}:null,employeeName:employee((after||before).employeeId)?.name||'Funcionário excluído'});
}
function submitAdjustment(e){
  e.preventDefault();
  const employeeId=field('adjustEmployee').value,date=field('adjustDate').value,time=field('adjustTime').value,type=field('adjustType').value,reason=field('adjustReason').value.trim();
  const old=editingPunchId?data.punches.find(p=>p.id===editingPunchId):null;
  if(editingPunchId&&!old)return adjustmentError('Registro não encontrado. Feche e tente novamente.');
  if(!(employee(employeeId)||old?.employeeId===employeeId)||!validDate(date)||date>today()||!validTime(time)||!Object.hasOwn(typeLabel,type)||!reason)return adjustmentError('Preencha funcionário, data, tipo, horário real e motivo.');
  if(date===today()&&time>hm(now()))return adjustmentError('O horário não pode estar no futuro.');
  const peers=dayPunches(employeeId,date).filter(p=>p.id!==editingPunchId);
  if(peers.some(p=>p.type===type)&&(!old||old.employeeId!==employeeId||old.date!==date||old.type!==type))return adjustmentError('Já existe uma batida desse tipo neste dia. Use Editar no registro existente.');
  const idx=standardTypes.indexOf(type);
  if(idx>=0&&peers.some(p=>{const i=standardTypes.indexOf(p.type);return i>=0&&((i<idx&&p.time>time)||(i>idx&&p.time<time));}))return adjustmentError('Confira a sequência: entrada, saída para almoço, retorno e saída final.');
  if(old&&old.employeeId===employeeId&&old.date===date&&old.time===time&&old.type===type)return adjustmentError('Nenhuma alteração no registro.');
  const stamp=new Date().toISOString();
  const updated={...(old||{id:crypto.randomUUID(),createdAt:stamp}),employeeId,date,time,type,adjustedAt:stamp};
  auditChange(old?'Edição':'Inclusão manual',old,updated,reason);
  if(old)data.punches[data.punches.findIndex(p=>p.id===old.id)]=updated;else data.punches.push(updated);
  save();field('punchDialog').close();renderAll();toast('Ajuste salvo com histórico.');
}
function renderAudit(){
  const format=p=>p?`${esc(p.date.split('-').reverse().join('/'))} • ${esc(p.time)} • ${esc(typeLabel[p.type]||p.type)} • ${esc(employee(p.employeeId)?.name||'Funcionário excluído')}`:'—';
  const rows=[...(data.adjustments||[])].reverse();
  field('auditList').innerHTML=rows.length?`<table class="data-table"><thead><tr><th>Quando</th><th>Ação</th><th>Original</th><th>Ajustado</th><th>Motivo</th></tr></thead><tbody>${rows.map(a=>`<tr><td>${esc(new Date(a.at).toLocaleString('pt-BR'))}</td><td>${esc(a.action)}</td><td>${format(a.before)}</td><td>${format(a.after)}</td><td>${esc(a.reason)}</td></tr>`).join('')}</tbody></table>`:'<p>Nenhum ajuste registrado.</p>';
}
field('punchEditForm').addEventListener('submit',submitAdjustment);
field('cancelPunch').addEventListener('click',()=>field('punchDialog').close());
field('cancelPunchTop').addEventListener('click',()=>field('punchDialog').close());
field('closeAudit').addEventListener('click',()=>field('auditDialog').close());
function monthlyRows(month){return data.employees.map(e=>{const dates=[...new Set(data.punches.filter(p=>p.employeeId===e.id&&p.date.startsWith(month)&&p.type==='entrada').map(p=>p.date))];let w=0,x=0;dates.forEach(d=>{const c=calcDay(e.id,d);w+=c.worked;x+=c.extra});return {e,days:dates.length,worked:w,extra:x,bank:w-dates.length*(e.hours||data.defaultHours)*60};});}
function renderReport(){const m=document.querySelector('#reportMonth').value||today().slice(0,7);const rows=monthlyRows(m);const days=new Set(data.punches.filter(p=>p.date.startsWith(m)&&p.type==='entrada').map(p=>p.date)).size;const w=rows.reduce((s,r)=>s+r.worked,0),x=rows.reduce((s,r)=>s+r.extra,0);document.querySelector('#reportSummary').innerHTML=`<div>Dias com registros<b>${days}</b></div><div>Funcionários<b>${data.employees.length}</b></div><div>Horas Trabalhadas<b>${minsToHM(w)}</b></div><div>Horas Extras<b>${minsToHM(x)}</b></div>`;document.querySelector('#reportTable').innerHTML=`<table class="data-table"><thead><tr><th>Código</th><th>Funcionário</th><th>Dias</th><th>Horas</th><th>Extras</th><th>Banco</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.e.code)}</td><td>${esc(r.e.name)}</td><td>${r.days}</td><td>${minsToHM(r.worked)}</td><td>${minsToHM(r.extra)}</td><td>${r.bank<0?'-':''}${minsToHM(Math.abs(r.bank))}</td></tr>`).join('')}</tbody></table>`;}
function renderExtrasBank(){const month=(document.querySelector('#reportMonth').value||today().slice(0,7));const rows=monthlyRows(month);document.querySelector('#extraTable').innerHTML=`<table class="data-table"><thead><tr><th>Funcionário</th><th>Horas extras no mês</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.e.name)}</td><td>${minsToHM(r.extra)}</td></tr>`).join('')}</tbody></table>`;document.querySelector('#bankTable').innerHTML=`<table class="data-table"><thead><tr><th>Funcionário</th><th>Banco de horas</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.e.name)}</td><td>${r.bank<0?'-':''}${minsToHM(Math.abs(r.bank))}</td></tr>`).join('')}</tbody></table>`;}
function renderConfig(){document.querySelector('#companyName').value=data.company||'';document.querySelector('#defaultHours').value=data.defaultHours||8;}
function renderAll(){renderHeader();renderEmployees();field("currentEmp").innerHTML=field("punchEmployee").innerHTML;renderDashboard();renderRecords();renderReport();renderExtrasBank();renderConfig();}
function showView(id){document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===id));document.querySelectorAll('.nav[data-view]').forEach(n=>n.classList.toggle('active',n.dataset.view===id));if(id==='ponto'){field('punchTime').value=hm(now());field('punchDate').value=today()}if(id==='relatorios')renderReport();window.scrollTo(0,0);}

document.addEventListener('click',async e=>{
  const nav=e.target.closest('[data-view]');if(nav){showView(nav.dataset.view);return}
  const jump=e.target.closest('[data-view-jump]');if(jump){showView(jump.dataset.viewJump);return}
  const quick=e.target.closest('.punch[data-punch]');if(quick){registerPunch(data.activeEmployeeId,quick.dataset.punch);return}
  const manual=e.target.closest('[data-manual-punch]');if(manual){registerPunch(document.querySelector('#punchEmployee').value,manual.dataset.manualPunch,document.querySelector('#punchDate').value,document.querySelector('#punchTime').value);return}
  if(e.target.matches('#saveEmployeeBtn')){const id=document.querySelector('#employeeId').value;const obj={id:id||crypto.randomUUID(),name:document.querySelector('#employeeName').value.trim(),code:document.querySelector('#employeeCode').value.trim(),role:document.querySelector('#employeeRole').value.trim(),hours:Number(document.querySelector('#employeeHours').value||8)};if(!(obj.hours>0&&obj.hours<=24))return toast('Jornada inválida.');if(!obj.name||!obj.code)return toast('Informe nome e código.');if(id){data.employees[data.employees.findIndex(x=>x.id===id)]=obj}else{data.employees.push(obj);data.activeEmployeeId=obj.id}save();['employeeId','employeeName','employeeCode','employeeRole'].forEach(id=>document.querySelector('#'+id).value='');document.querySelector('#employeeHours').value=data.defaultHours;renderAll();toast('Funcionário salvo.');return}
  const edit=e.target.closest('[data-edit]');if(edit){const x=employee(edit.dataset.edit);document.querySelector('#employeeId').value=x.id;document.querySelector('#employeeName').value=x.name;document.querySelector('#employeeCode').value=x.code;document.querySelector('#employeeRole').value=x.role;document.querySelector('#employeeHours').value=x.hours;return}
  const del=e.target.closest('[data-del]');if(del&&confirm('Excluir funcionário?')){data.employees=data.employees.filter(x=>x.id!==del.dataset.del);if(data.activeEmployeeId===del.dataset.del)data.activeEmployeeId=data.employees[0]?.id||null;save();renderAll();return}
  if(e.target.matches('#addPunchBtn')){openPunchDialog();return}
  if(e.target.matches('#auditBtn')){renderAudit();field('auditDialog').showModal();return}
  const ep=e.target.closest('[data-edit-punch]');if(ep){const p=data.punches.find(x=>x.id===ep.dataset.editPunch);if(p)openPunchDialog(p);return}
  const cp=e.target.closest('[data-complete-punch]');if(cp){const p=data.punches.find(x=>x.id===cp.dataset.completePunch);if(p)openPunchDialog(null,p);return}
  const dp=e.target.closest('[data-del-punch]');if(dp&&confirm('Excluir este registro?')){const original=data.punches.find(x=>x.id===dp.dataset.delPunch);const reason=prompt('Motivo da exclusão:');if(!reason?.trim())return;if(original)auditChange('Exclusão',original,null,reason.trim());data.punches=data.punches.filter(x=>x.id!==dp.dataset.delPunch);save();renderAll();return}
  if(e.target.matches('#finalizeBtn')){registerPunch(data.activeEmployeeId,'saida');return}
  if(e.target.closest('#backupBtn,#backupQuick')){Ponto.exportFile(JSON.stringify(data,null,2),false);return}
  if(e.target.matches('#restoreBtn')){Ponto.importFile();return}
  if(e.target.matches('#undoBackup')){const raw=Ponto.load(true);if(raw)receiveBackup(raw);else toast('Sem restauração anterior.');return}
  if(e.target.matches('#saveConfig')){data.company=document.querySelector('#companyName').value.trim();data.defaultHours=Number(document.querySelector('#defaultHours').value||8);save();renderAll();toast('Configurações salvas.');return}
  if(e.target.matches('#pdfBtn')){Ponto.printReport();return}
  if(e.target.matches('#csvBtn')){const m=document.querySelector('#reportMonth').value;const rows=monthlyRows(m);const csv=['Código;Funcionário;Dias;Horas;Extras;Banco',...rows.map(r=>`${r.e.code};${r.e.name};${r.days};${minsToHM(r.worked)};${minsToHM(r.extra)};${r.bank<0?'-':''}${minsToHM(Math.abs(r.bank))}`)].join('\n');Ponto.exportFile('\uFEFF'+csv,true);return}
});
document.querySelector('#punchEmployee').addEventListener('change',e=>{data.activeEmployeeId=e.target.value;save();renderAll()});
document.querySelector('#recordSearch').addEventListener('input',renderRecords);document.querySelector('#reportMonth').addEventListener('change',()=>{renderReport();renderExtrasBank()});
field('currentEmp').onchange=e=>{data.activeEmployeeId=e.target.value;save();renderAll()};
const d=new Date();document.querySelector('#punchDate').value=today();document.querySelector('#punchTime').value=hm(d);document.querySelector('#reportMonth').value=today().slice(0,7);renderAll();setInterval(()=>{if(!field('ponto').classList.contains('active'))document.querySelector('#punchTime').value=hm(new Date());renderDashboard()},60000);
