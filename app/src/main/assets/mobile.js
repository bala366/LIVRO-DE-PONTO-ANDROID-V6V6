function startup(){
 const value=Ponto.load(false);
 try{return value?JSON.parse(value):null}catch(e){document.body.textContent='Falha ao ler os dados locais. Não desinstale o aplicativo.';throw e}
}
function persist(){
 if(!Ponto.save(JSON.stringify(data),false)){alert('O registro não foi salvo. Verifique o espaço livre.');location.reload();throw Error('Falha na gravação')}
}
function checkBackup(d){
 const id=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(v);
 const valid=p=>p&&id(p.id)&&id(p.employeeId)&&validDate(p.date)&&validTime(p.time)&&Object.hasOwn(typeLabel,p.type)&&typeof p.createdAt==='string';
 const unique=a=>new Set(a.map(x=>x.id)).size===a.length;
 if(!d||!Array.isArray(d.employees)||!Array.isArray(d.punches)||!d.employees.every(e=>e&&id(e.id)&&typeof e.name==='string'&&typeof e.code==='string'&&typeof e.hours==='number'&&e.hours>0&&e.hours<=24)||!d.punches.every(valid)||!unique(d.employees)||!unique(d.punches)||typeof d.defaultHours!=='number'||typeof d.company!=='string'||(d.adjustments!==undefined&&(!Array.isArray(d.adjustments)||!d.adjustments.every(a=>a&&(!a.before||valid(a.before))&&(!a.after||valid(a.after))))))throw Error('Backup incompatível');
 if(!d.employees.some(e=>e.id===d.activeEmployeeId))d.activeEmployeeId=d.employees[0]?.id||null;
 return d
}
function receiveBackup(raw){
 let next;
 try{next=checkBackup(JSON.parse(raw.replace(/^\uFEFF/,'')))}catch(e){alert('Arquivo inválido. Escolha um backup JSON da V06. Nada foi alterado.');return}
 if(!confirm('Importar '+next.employees.length+' funcionário(s) e '+next.punches.length+' registro(s)? Isso substitui todos os dados deste tablet. Não há mesclagem.'))return;
 if(!Ponto.save(JSON.stringify(data),true)){alert('Não foi possível criar a cópia de segurança. Importação cancelada.');return}
 data=next;persist();location.reload()
}
function mobileBack(){
 const dlg=document.querySelector('dialog[open]');if(dlg){dlg.close();return true}
 if(!document.querySelector('#dashboard').classList.contains('active')){showView('dashboard');return true}return false
}
