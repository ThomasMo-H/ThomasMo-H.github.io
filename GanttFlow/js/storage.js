const DB_NAME='ganttflow-db';
const DB_VERSION=2;
const PROJECTS='projects';
const BACKUPS='backups';
const META='meta';
let memoryFallback=null;

function openDB(){
  return new Promise((resolve,reject)=>{
    if(!('indexedDB' in window)){ reject(new Error('IndexedDB unavailable')); return; }
    const req=indexedDB.open(DB_NAME,DB_VERSION);
    req.onupgradeneeded=()=>{
      const db=req.result;
      if(!db.objectStoreNames.contains(PROJECTS)) db.createObjectStore(PROJECTS,{keyPath:'id'});
      if(!db.objectStoreNames.contains(BACKUPS)){
        const s=db.createObjectStore(BACKUPS,{keyPath:'backupId'});
        s.createIndex('projectId','projectId');
        s.createIndex('createdAt','createdAt');
      }
      if(!db.objectStoreNames.contains(META)) db.createObjectStore(META,{keyPath:'key'});
    };
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
function tx(db,store,mode='readonly'){return db.transaction(store,mode).objectStore(store)}
function request(req){return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function lsRead(){try{return JSON.parse(localStorage.getItem('ganttflow-fallback')||'{"projects":[],"backups":[],"meta":{}}')}catch{return {projects:[],backups:[],meta:{}}}}
function lsWrite(data){localStorage.setItem('ganttflow-fallback',JSON.stringify(data))}

export async function listProjects(){
  try{const db=await openDB();const all=await request(tx(db,PROJECTS).getAll());db.close();return all.sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||''));}
  catch{memoryFallback=lsRead();return memoryFallback.projects||[]}
}
export async function getProject(id){
  try{const db=await openDB();const v=await request(tx(db,PROJECTS).get(id));db.close();return v}
  catch{const d=memoryFallback||lsRead();return (d.projects||[]).find(p=>p.id===id)}
}
export async function putProject(project){
  const clean=structuredClone(project);
  try{const db=await openDB();await request(tx(db,PROJECTS,'readwrite').put(clean));db.close()}
  catch{const d=memoryFallback||lsRead();const i=(d.projects||[]).findIndex(p=>p.id===clean.id);if(i>=0)d.projects[i]=clean;else(d.projects||(d.projects=[])).push(clean);lsWrite(d);memoryFallback=d}
  return clean;
}
export async function deleteProject(id){
  try{const db=await openDB();await request(tx(db,PROJECTS,'readwrite').delete(id));db.close()}
  catch{const d=memoryFallback||lsRead();d.projects=(d.projects||[]).filter(p=>p.id!==id);lsWrite(d);memoryFallback=d}
}
export async function setMeta(key,value){
  try{const db=await openDB();await request(tx(db,META,'readwrite').put({key,value}));db.close()}
  catch{const d=memoryFallback||lsRead();d.meta=d.meta||{};d.meta[key]=value;lsWrite(d);memoryFallback=d}
}
export async function getMeta(key){
  try{const db=await openDB();const v=await request(tx(db,META).get(key));db.close();return v?.value}
  catch{const d=memoryFallback||lsRead();return d.meta?.[key]}
}
export async function createBackup(project,reason='automatic'){
  const backup={backupId:`${project.id}:${Date.now()}`,projectId:project.id,createdAt:new Date().toISOString(),reason,data:structuredClone(project)};
  try{
    const db=await openDB();await request(tx(db,BACKUPS,'readwrite').put(backup));
    const all=await request(tx(db,BACKUPS).index('projectId').getAll(project.id));
    const excess=all.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(20);
    if(excess.length){const store=tx(db,BACKUPS,'readwrite');for(const b of excess)store.delete(b.backupId);await new Promise(r=>store.transaction.oncomplete=r)}
    db.close();
  }catch{const d=memoryFallback||lsRead();d.backups=(d.backups||[]).filter(b=>b.projectId!==project.id).concat((d.backups||[]).filter(b=>b.projectId===project.id).concat(backup).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,20));lsWrite(d);memoryFallback=d}
  return backup;
}
export async function listBackups(projectId){
  try{const db=await openDB();const all=await request(tx(db,BACKUPS).index('projectId').getAll(projectId));db.close();return all.sort((a,b)=>b.createdAt.localeCompare(a.createdAt))}
  catch{const d=memoryFallback||lsRead();return (d.backups||[]).filter(b=>b.projectId===projectId).sort((a,b)=>b.createdAt.localeCompare(a.createdAt))}
}
export function storageAvailable(){return 'indexedDB' in window}
