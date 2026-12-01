const DAY=86400000;
export const COLORS=['#6d5bd0','#4b89dc','#36a269','#e18d35','#b55aa5','#4a9a9a','#d05b5b'];
export function uid(prefix='p'){return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`}
export function isoDate(value=new Date()){
  if(typeof value==='string') return value.slice(0,10);
  const d=new Date(value);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
export function parseDate(s){const [y,m,d]=isoDate(s).split('-').map(Number);return new Date(y,m-1,d,12,0,0,0)}
export function cmpDate(a,b){return isoDate(a).localeCompare(isoDate(b))}
export function calendarDays(a,b){return Math.round((parseDate(b)-parseDate(a))/DAY)}
export function isWorkingDay(date,settings={}){
  const d=parseDate(date);if(settings.skipWeekends!==false&&[0,6].includes(d.getDay()))return false;
  return !(settings.holidays||[]).includes(isoDate(d));
}
export function moveToWorking(date,settings={},direction=1){let d=parseDate(date),guard=0;while(!isWorkingDay(d,settings)&&guard++<370)d=new Date(d.getTime()+direction*DAY);return isoDate(d)}
export function addWorkdays(date,amount,settings={}){
  let d=parseDate(moveToWorking(date,settings,amount<0?-1:1));let n=Math.abs(Math.trunc(amount)),dir=amount<0?-1:1,guard=0;
  while(n>0&&guard++<10000){d=new Date(d.getTime()+dir*DAY);if(isWorkingDay(d,settings))n--}
  return isoDate(d);
}
export function workdayDistance(a,b,settings={}){
  if(cmpDate(a,b)===0)return 0;const dir=cmpDate(a,b)<0?1:-1;let d=parseDate(a),count=0,guard=0;
  while(isoDate(d)!==isoDate(b)&&guard++<10000){d=new Date(d.getTime()+dir*DAY);if(isWorkingDay(d,settings))count+=dir}
  return count;
}
export function parseDuration(value){
  if(typeof value==='number')return Math.max(0,Math.round(value));
  const s=String(value||'').trim().toLowerCase().replace(',','.');const n=parseFloat(s);if(!Number.isFinite(n))return 1;
  if(/mo|month|mois/.test(s))return Math.max(1,Math.round(n*20));
  if(/w|week|sem/.test(s))return Math.max(1,Math.round(n*5));
  if(/h|hour|heure/.test(s))return Math.max(1,Math.ceil(n/8));
  return Math.max(0,Math.round(n));
}
export function taskEnd(task,settings={}){const d=task.type==='milestone'?0:Math.max(1,Number(task.duration)||1);return d===0?task.start:addWorkdays(task.start,d-1,settings)}
export function taskCode(task,index){return task.code||`T${index+1}`}

export function newProject(locale='fr',title){
  return {schemaVersion:2,id:uid('project'),title:title||(locale==='fr'?'Nouveau planning':'New plan'),locale,theme:'system',scale:'week',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),settings:{skipWeekends:true,holidays:[],capacities:{},weekStart:1,dateFormat:'short'},tasks:[],baselineAt:null};
}
function cleanTask(raw,index,settings={}){
  const type=raw.type==='stream'?'phase':(['phase','milestone','task'].includes(raw.type)?raw.type:'task');
  const start=moveToWorking(raw.start||new Date(),settings);
  let duration=raw.duration;
  if(duration==null&&raw.end)duration=Math.max(1,workdayDistance(start,isoDate(raw.end),settings)+1);
  if(type==='milestone')duration=0;
  return {id:String(raw.id||uid('task')),code:String(raw.code||`T${index+1}`),type,name:String(raw.name||raw.title||`Task ${index+1}`),parentId:raw.parentId||null,start,duration:parseDuration(duration??1),progress:Math.min(100,Math.max(0,Number(raw.progress)||0)),resource:String(raw.resource||raw.resources||''),units:Math.max(0,Number(raw.units??1)||0),buffer:Math.max(0,Math.round(Number(raw.buffer)||0)),color:raw.color||COLORS[index%COLORS.length],predecessors:Array.isArray(raw.predecessors)?raw.predecessors.map(p=>typeof p==='string'?{id:p,type:'FS',lag:0}:{id:String(p.id||p.taskId||''),type:p.type==='SS'?'SS':'FS',lag:Number(p.lag)||0}).filter(p=>p.id):[],notes:String(raw.notes||''),deadline:raw.deadline?isoDate(raw.deadline):'',constraintDate:raw.constraintDate?isoDate(raw.constraintDate):'',autoScheduled:raw.autoScheduled!==false,collapsed:!!raw.collapsed,baselineStart:raw.baselineStart?isoDate(raw.baselineStart):'',baselineEnd:raw.baselineEnd?isoDate(raw.baselineEnd):''};
}
export function normalizeProject(input,locale='fr'){
  const p={...newProject(locale),...(input||{})};p.id=String(p.id||uid('project'));p.schemaVersion=2;p.title=String(p.title||'Untitled');p.settings={...newProject(locale).settings,...(p.settings||{})};p.tasks=(Array.isArray(input?.tasks)?input.tasks:[]).map((t,i)=>cleanTask(t,i,p.settings));
  const ids=new Set(p.tasks.map(t=>t.id));p.tasks.forEach((t,i)=>{if(t.parentId&&!ids.has(t.parentId))t.parentId=null;if(!t.code)t.code=`T${i+1}`});
  return scheduleProject(p).project;
}
function descendants(tasks,parentId){const out=[];for(const t of tasks.filter(x=>x.parentId===parentId)){out.push(t,...descendants(tasks,t.id))}return out}
export function hasCircularDependency(tasks,sourceId,targetId){
  if(sourceId===targetId)return true;const successors=new Map();tasks.forEach(t=>(t.predecessors||[]).forEach(p=>{if(!successors.has(p.id))successors.set(p.id,[]);successors.get(p.id).push(t.id)}));
  const stack=[targetId],seen=new Set();while(stack.length){const id=stack.pop();if(id===sourceId)return true;if(seen.has(id))continue;seen.add(id);stack.push(...(successors.get(id)||[]))}return false;
}
export function scheduleProject(project){
  const p=project;const tasks=p.tasks;const settings=p.settings||{};const byId=new Map(tasks.map(t=>[t.id,t]));const warnings=[];
  for(const t of tasks){t.start=moveToWorking(t.start||new Date(),settings);t.duration=t.type==='milestone'?0:Math.max(1,parseDuration(t.duration));t.predecessors=(t.predecessors||[]).filter(d=>byId.has(d.id)&&d.id!==t.id)}
  const indeg=new Map(tasks.map(t=>[t.id,0])),succ=new Map(tasks.map(t=>[t.id,[]]));
  for(const t of tasks){for(const dep of t.predecessors){indeg.set(t.id,(indeg.get(t.id)||0)+1);succ.get(dep.id).push(t.id)}}
  const queue=tasks.filter(t=>!indeg.get(t.id));const order=[];while(queue.length){const t=queue.shift();order.push(t);for(const sid of succ.get(t.id)||[]){indeg.set(sid,indeg.get(sid)-1);if(indeg.get(sid)===0)queue.push(byId.get(sid))}}
  if(order.length<tasks.length){warnings.push('cycle');for(const t of tasks)if(!order.includes(t)){t.predecessors=[];order.push(t)}}
  for(const t of order){
    if(t.type==='phase'&&tasks.some(x=>x.parentId===t.id))continue;
    let candidate=t.start;
    if(t.autoScheduled!==false){for(const dep of t.predecessors){const pred=byId.get(dep.id);if(!pred)continue;const lag=Number(dep.lag)||0;const d=dep.type==='SS'?addWorkdays(pred.start,lag,settings):addWorkdays(taskEnd(pred,settings),lag+1+(Number(pred.buffer)||0),settings);if(cmpDate(d,candidate)>0)candidate=d}}
    if(t.constraintDate&&cmpDate(t.constraintDate,candidate)>0)candidate=moveToWorking(t.constraintDate,settings);
    t.start=candidate;t.end=taskEnd(t,settings);
  }
  const phaseDepth=(t)=>{let n=0,pid=t.parentId,guard=0;while(pid&&guard++<20){n++;pid=byId.get(pid)?.parentId}return n};
  [...tasks].sort((a,b)=>phaseDepth(b)-phaseDepth(a)).forEach(t=>{if(t.type!=='phase')return;const kids=tasks.filter(x=>x.parentId===t.id);if(kids.length){t.start=kids.map(x=>x.start).sort()[0];t.end=kids.map(x=>taskEnd(x,settings)).sort().at(-1);t.duration=Math.max(1,workdayDistance(t.start,t.end,settings)+1);const total=kids.reduce((s,x)=>s+Math.max(1,x.duration),0);t.progress=Math.round(kids.reduce((s,x)=>s+x.progress*Math.max(1,x.duration),0)/total)}});
  for(const t of tasks)t.end=taskEnd(t,settings);
  const leaves=tasks.filter(t=>!(t.type==='phase'&&tasks.some(x=>x.parentId===t.id)));const finish=leaves.length?leaves.map(t=>t.end).sort().at(-1):isoDate(new Date());
  for(const t of leaves){let slack=Math.max(0,workdayDistance(t.end,finish,settings));const direct=leaves.filter(x=>(x.predecessors||[]).some(d=>d.id===t.id));for(const s of direct){const dep=s.predecessors.find(d=>d.id===t.id);let allowed=dep.type==='SS'?addWorkdays(s.start,-(Number(dep.lag)||0),settings):addWorkdays(s.start,-((Number(dep.lag)||0)-0)-1,settings);let val=dep.type==='SS'?workdayDistance(t.start,allowed,settings):workdayDistance(t.end,allowed,settings);slack=Math.min(slack,Math.max(0,val)+(s._slack||0))}t._slack=slack;t._critical=slack===0}
  for(const t of tasks.filter(x=>x.type==='phase')){const kids=descendants(tasks,t.id).filter(x=>x.type!=='phase');t._critical=kids.some(x=>x._critical);t._slack=kids.length?Math.min(...kids.map(x=>x._slack||0)):0}
  p.updatedAt=new Date().toISOString();return {project:p,warnings,finish};
}
export function visibleTasks(project,query=''){
  const tasks=project.tasks,byId=new Map(tasks.map(t=>[t.id,t])),q=query.trim().toLocaleLowerCase(project.locale||'fr');
  return tasks.filter(t=>{let pid=t.parentId,guard=0;while(pid&&guard++<30){const par=byId.get(pid);if(par?.collapsed)return false;pid=par?.parentId}if(!q)return true;return [t.name,t.resource,t.code,t.notes].join(' ').toLocaleLowerCase(project.locale||'fr').includes(q)});
}
export function taskDepth(task,tasks){const byId=new Map(tasks.map(t=>[t.id,t]));let d=0,p=task.parentId,guard=0;while(p&&guard++<20){d++;p=byId.get(p)?.parentId}return d}
export function parsePredecessors(text,tasks,currentId){
  const aliases=new Map();tasks.forEach((t,i)=>{aliases.set(t.id.toLowerCase(),t.id);aliases.set(taskCode(t,i).toLowerCase(),t.id)});const out=[];
  for(const token of String(text||'').split(/[;,]+/).map(s=>s.trim()).filter(Boolean)){const m=token.match(/^(.+?)(FS|SS)?\s*([+-]\s*\d+)?$/i);if(!m)continue;const id=aliases.get(m[1].trim().toLowerCase());if(!id||id===currentId)continue;out.push({id,type:(m[2]||'FS').toUpperCase(),lag:Number((m[3]||'0').replace(/\s/g,''))||0})}
  return out;
}
export function formatPredecessors(task,tasks){const byId=new Map(tasks.map((t,i)=>[t.id,taskCode(t,i)]));return (task.predecessors||[]).map(p=>`${byId.get(p.id)||p.id}${p.type||'FS'}${p.lag?`${p.lag>0?'+':''}${p.lag}`:''}`).join(', ')}
export function saveBaseline(project){for(const t of project.tasks){t.baselineStart=t.start;t.baselineEnd=taskEnd(t,project.settings)}project.baselineAt=new Date().toISOString();return project}
export function projectBounds(project,padding=7){if(!project.tasks.length){const now=isoDate(new Date());return {start:addWorkdays(now,-padding,project.settings),end:addWorkdays(now,padding*4,project.settings)}}const starts=project.tasks.map(t=>t.start).sort(),ends=project.tasks.map(t=>taskEnd(t,project.settings)).sort();return {start:isoDate(new Date(parseDate(starts[0]).getTime()-padding*DAY)),end:isoDate(new Date(parseDate(ends.at(-1)).getTime()+padding*DAY))}}

function quoteCsv(v,sep=';'){const s=String(v??'');return /["\r\n;,]/.test(s)?`"${s.replaceAll('"','""')}"`:s}
export function exportCSV(project){const sep=project.locale==='fr'?';':',';const heads=['ID','Type','Name','Parent','Start','Duration','Progress','Resource','Units','Predecessors','Deadline','Notes'];const rows=project.tasks.map((t,i)=>{const pi=project.tasks.findIndex(p=>p.id===t.parentId);return [taskCode(t,i),t.type,t.name,pi>=0?taskCode(project.tasks[pi],pi):'',t.start,t.duration,t.progress,t.resource,t.units,formatPredecessors(t,project.tasks),t.deadline||'',t.notes]});return '\ufeff'+[heads,...rows].map(r=>r.map(v=>quoteCsv(v,sep)).join(sep)).join('\r\n')}
function parseCSVRows(text){const first=(text.split(/\r?\n/)[0]||'');const sep=(first.match(/;/g)||[]).length>(first.match(/,/g)||[]).length?';':',';const rows=[];let row=[],cell='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted}else if(c===sep&&!quoted){row.push(cell);cell=''}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x!==''))rows.push(row);row=[];cell=''}else cell+=c}row.push(cell);if(row.some(x=>x!==''))rows.push(row);return rows}
export function importCSV(text,locale='fr'){
  const rows=parseCSVRows(text.replace(/^\ufeff/,''));if(rows.length<2)throw new Error('Empty CSV');const headers=rows.shift().map(h=>h.trim().toLowerCase());const find=(...names)=>names.map(n=>headers.indexOf(n)).find(i=>i>=0);const p=newProject(locale);p.title=locale==='fr'?'Planning importé':'Imported plan';
  const idMap=new Map();p.tasks=rows.map((r,i)=>{const sourceId=r[find('id','#')??-1]||`T${i+1}`;const task=cleanTask({id:uid('task'),code:sourceId,type:r[find('type')??-1]||'task',name:r[find('name','nom','task','tâche')??-1]||`Task ${i+1}`,start:r[find('start','début','debut')??-1]||isoDate(new Date()),duration:r[find('duration','durée','duree')??-1]||1,progress:r[find('progress','avancement','%')??-1]||0,resource:r[find('resource','ressource','resources','ressources')??-1]||'',units:r[find('units','effectif','people')??-1]||1,deadline:r[find('deadline','échéance','echeance')??-1]||'',notes:r[find('notes')??-1]||''},i,p.settings);task._predText=r[find('predecessors','prédécesseurs','predecesseurs')??-1]||'';task._parentText=r[find('parent')??-1]||'';idMap.set(sourceId,task.id);return task});
  p.tasks.forEach(t=>{t.predecessors=parsePredecessors(t._predText,p.tasks,t.id);t.parentId=idMap.get(t._parentText)||null;delete t._predText;delete t._parentText});return normalizeProject(p,locale);
}
function x(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))}
export function exportProjectXML(project){
  const start=project.tasks.length?project.tasks.map(t=>t.start).sort()[0]:isoDate(new Date());const taskXml=project.tasks.map((t,i)=>`<Task><UID>${i+1}</UID><ID>${i+1}</ID><Name>${x(t.name)}</Name><Type>1</Type><IsNull>0</IsNull><CreateDate>${new Date().toISOString().slice(0,19)}</CreateDate><WBS>${x(taskCode(t,i))}</WBS><OutlineLevel>${taskDepth(t,project.tasks)+1}</OutlineLevel><Priority>500</Priority><Start>${t.start}T08:00:00</Start><Finish>${taskEnd(t,project.settings)}T17:00:00</Finish><Duration>PT${Math.max(0,t.duration)*8}H0M0S</Duration><Milestone>${t.type==='milestone'?1:0}</Milestone><Summary>${t.type==='phase'?1:0}</Summary><PercentComplete>${t.progress}</PercentComplete>${(t.predecessors||[]).map(p=>{const pi=project.tasks.findIndex(z=>z.id===p.id)+1;return pi?`<PredecessorLink><PredecessorUID>${pi}</PredecessorUID><Type>${p.type==='SS'?3:1}</Type><LinkLag>${(p.lag||0)*4800}</LinkLag></PredecessorLink>`:''}).join('')}</Task>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?><Project xmlns="http://schemas.microsoft.com/project"><Name>${x(project.title)}</Name><Title>${x(project.title)}</Title><ScheduleFromStart>1</ScheduleFromStart><StartDate>${start}T08:00:00</StartDate><CalendarUID>1</CalendarUID><Tasks>${taskXml}</Tasks></Project>`;
}
export function importProjectXML(text,locale='fr'){
  const doc=new DOMParser().parseFromString(text,'application/xml');if(doc.querySelector('parsererror'))throw new Error('Invalid XML');const nodes=[...doc.getElementsByTagNameNS('*','Task')];if(!nodes.length)throw new Error('No tasks');const get=(node,name)=>node.getElementsByTagNameNS('*',name)[0]?.textContent||'';const p=newProject(locale,get(doc.documentElement,'Name')||get(doc.documentElement,'Title')||undefined);const uidMap=new Map();
  p.tasks=nodes.filter(n=>get(n,'Name')).map((n,i)=>{const uidValue=get(n,'UID')||String(i+1);const hours=Number((get(n,'Duration').match(/PT([\d.]+)H/)||[])[1]);const task=cleanTask({id:uid('task'),code:get(n,'WBS')||`T${i+1}`,name:get(n,'Name'),type:get(n,'Milestone')==='1'?'milestone':(get(n,'Summary')==='1'?'phase':'task'),start:get(n,'Start')||new Date(),duration:Number.isFinite(hours)?Math.ceil(hours/8):1,progress:get(n,'PercentComplete')||0},i,p.settings);task._node=n;task._level=Math.max(1,Number(get(n,'OutlineLevel'))||1);uidMap.set(uidValue,task.id);return task});
  const stack=[];p.tasks.forEach(t=>{while(stack.length>=t._level)stack.pop();t.parentId=stack.at(-1)?.id||null;t.predecessors=[...t._node.getElementsByTagNameNS('*','PredecessorLink')].map(n=>({id:uidMap.get(get(n,'PredecessorUID')),type:get(n,'Type')==='3'?'SS':'FS',lag:Math.round(Number(get(n,'LinkLag')||0)/4800)})).filter(d=>d.id);if(t.type==='phase')stack[t._level-1]=t;delete t._node;delete t._level});return normalizeProject(p,locale);
}
export function templates(locale='fr'){
  const base=moveToWorking(isoDate(new Date()),{skipWeekends:true});const mk=(title,defs)=>{const p=newProject(locale,title);const ids=defs.map(()=>uid('task'));p.tasks=defs.map((d,i)=>cleanTask({...d,id:ids[i],parentId:d.parent==null?null:ids[d.parent],predecessors:(d.pred||[]).map(v=>({id:ids[v],type:'FS',lag:0})),start:addWorkdays(base,d.offset||0,p.settings)},i,p.settings));return normalizeProject(p,locale)};
  return {
    blank:newProject(locale),
    construction:mk(locale==='fr'?'Construction simple':'Simple construction',[{type:'phase',name:locale==='fr'?'Préparation':'Preparation',duration:5,color:COLORS[0]},{name:locale==='fr'?'Relevé du site':'Site survey',duration:2,parent:0,resource:locale==='fr'?'Géomètre':'Surveyor'},{name:locale==='fr'?'Plans et validation':'Plans and approval',duration:4,parent:0,pred:[1],resource:locale==='fr'?'Architecte':'Architect'},{type:'milestone',name:locale==='fr'?'Contrat signé':'Contract signed',parent:0,pred:[2]},{type:'phase',name:locale==='fr'?'Travaux':'Works',duration:10,offset:8,color:COLORS[1]},{name:locale==='fr'?'Installation du chantier':'Site setup',duration:2,parent:4,pred:[3],resource:locale==='fr'?'Équipe chantier':'Site crew',units:3},{name:locale==='fr'?'Travaux principaux':'Main works',duration:8,parent:4,pred:[5],resource:locale==='fr'?'Équipe chantier':'Site crew',units:5},{type:'milestone',name:locale==='fr'?'Réception':'Handover',parent:4,pred:[6]}]),
    officeMove:mk(locale==='fr'?'Déménagement de bureau':'Office move',[{type:'phase',name:locale==='fr'?'Préparation':'Preparation',duration:10},{name:locale==='fr'?'Inventaire':'Inventory',duration:3,parent:0,resource:locale==='fr'?'Services généraux':'Facilities'},{name:locale==='fr'?'Plan d’implantation':'Floor plan',duration:4,parent:0,pred:[1],resource:locale==='fr'?'Services généraux':'Facilities'},{name:locale==='fr'?'Préparer les postes':'Prepare workstations',duration:5,parent:0,pred:[2],resource:'IT',units:2},{type:'milestone',name:locale==='fr'?'Site prêt':'Site ready',parent:0,pred:[3]},{name:locale==='fr'?'Déménagement':'Move',duration:2,pred:[4],resource:locale==='fr'?'Logistique':'Logistics',units:5},{name:locale==='fr'?'Vérifications':'Checks',duration:2,pred:[5],resource:'IT',units:2},{type:'milestone',name:locale==='fr'?'Ouverture':'Open',pred:[6]}]),
    productLaunch:mk(locale==='fr'?'Lancement produit':'Product launch',[{type:'phase',name:locale==='fr'?'Conception':'Design',duration:10},{name:locale==='fr'?'Cadrage':'Scoping',duration:3,parent:0,resource:locale==='fr'?'Produit':'Product'},{name:locale==='fr'?'Conception détaillée':'Detailed design',duration:5,parent:0,pred:[1],resource:'Design',units:2},{type:'phase',name:locale==='fr'?'Préparation':'Preparation',duration:10,offset:8},{name:locale==='fr'?'Production':'Production',duration:7,parent:3,pred:[2],resource:locale==='fr'?'Équipe':'Team',units:4},{name:locale==='fr'?'Campagne':'Campaign',duration:5,parent:3,pred:[2],resource:'Marketing',units:2},{name:locale==='fr'?'Validation finale':'Final review',duration:2,parent:3,pred:[4,5]},{type:'milestone',name:locale==='fr'?'Mise en ligne':'Go live',pred:[6]}])
  }
}
