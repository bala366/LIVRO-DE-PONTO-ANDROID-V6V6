const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root='app/src/main/assets/',html=fs.readFileSync(root+'index.html','utf8'),nodes={};
for(const [,id] of html.matchAll(/id="([^"]+)"/g))nodes[id]={value:'',style:{},addEventListener(){},showModal(){},close(){},focus(){},classList:{contains(){return false}}};
const get=id=>{assert.ok(nodes[id],id);return nodes[id]};
const db=['',''];let alerts=0;
const ctx=vm.createContext({Ponto:{load:i=>db[+i],save:(s,i)=>{db[+i]=s;return true}},location:{reload(){}},alert(){alerts++},confirm:()=>true,crypto,setTimeout(){},setInterval(){},document:{querySelector:s=>get(s.slice(1)),getElementById:get,addEventListener(){}}});
const run=s=>vm.runInContext(s,ctx);
for(let file of ['mobile.js','app.js'])run(fs.readFileSync(root+file,'utf8'));
assert.equal(run('data.employees.length'),0);
let base={employees:[{id:'abc',name:'Teste',hours:8,code:'001',role:'Teste'}],activeEmployeeId:'abc',company:'Teste',defaultHours:8,punches:[{id:'p',type:'entrada',employeeId:'abc',time:'09:00',date:'2024-01-02',createdAt:'2024-01-02T12:00:00Z'}]};
ctx.raw=JSON.stringify(base);run('receiveBackup(raw)');assert.deepEqual(JSON.parse(db[0]),base);
for(const [type,time] of [['saida','18:00'],['almoco_saida','12:00'],['almoco_retorno','13:00']]){
run('openPunchDialog(null,data.punches[0])');get('adjustType').value=type;get('adjustTime').value=time;get('adjustReason').value='Esquecimento';run('submitAdjustment({preventDefault(){}})')}
assert.equal(run("calcDay('abc','2024-01-02').worked"),480);
run('openPunchDialog(data.punches[0])');get('adjustTime').value='08:55';get('adjustReason').value='Correção';run('submitAdjustment({preventDefault(){}})');
assert.equal(run("calcDay('abc','2024-01-02').extra"),5);assert.equal(JSON.parse(db[0]).adjustments[3].before.time,'09:00');
const corrected=db[0];run("receiveBackup('{}')");assert.equal(alerts,1);assert.equal(db[0],corrected);
run('receiveBackup(raw)');assert.equal(db[1],corrected);run('receiveBackup(Ponto.load(true))');assert.equal(db[0],corrected);
console.log('OK: base vazia, backup V06, batidas, ajuste, intervalo, horas extras, histórico, arquivo inválido e recuperação.');
