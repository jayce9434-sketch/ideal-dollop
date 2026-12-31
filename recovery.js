// Autosave keeps an independent recovery copy in IndexedDB. Each write and
// rotation happens in a single transaction, including when localStorage is full.
let connection
function snapshots(){
 if(!connection)connection=new Promise((resolve,reject)=>{
  const req=indexedDB.open('kodeai-backup-'+location.pathname.replace(/index\.html$/,''),1)
  req.onupgradeneeded=()=>req.result.createObjectStore('projects')
  req.onsuccess=()=>resolve(req.result)
  req.onerror=req.onblocked=()=>reject(Error('Backup storage unavailable'))
 })
 return connection
}
let last=''
export async function snapshot(raw,reset=false){
 if(!reset&&last===raw)return true
 try{
  const db=await snapshots()
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('projects','readwrite'),s=tx.objectStore('projects')
   tx.oncomplete=resolve;tx.onerror=tx.onabort=reject
   const r=s.get('latest')
   r.onsuccess=()=>{
    if(reset)s.clear()
    else if(r.result&&r.result!==raw)s.put(r.result,'previous')
    s.put(raw,'latest')
   }
  })
  last=raw;return true
 }catch{return false}
}
export async function recover(parse){
 try{
  const db=await Promise.race([snapshots(),new Promise((_,reject)=>setTimeout(reject,2200))])
  for(const key of ['latest','previous']){
   let raw=await new Promise((resolve,reject)=>{
    const r=db.transaction('projects').objectStore('projects').get(key)
    r.onsuccess=()=>resolve(r.result);r.onerror=reject
   })
   if(raw)try{return parse(raw)}catch{}
  }
 }catch{}
}
const sets=[
 null,
 'box orb rod ring crystal cone capsule bulb horn leaf spindle arch',
 'body base top handle feet sides front back band crown eyes rim',
 'silver black green red white blue orange gold purple pink bronze yellow teal brown lime gray',
 'tall wide round thin small large'
].map(s=>s&&new Set(s.split(' ')))
const isRow=row=>Array.isArray(row)&&row.length===5&&row.every((x,i)=>typeof x==='string'&&(i===0?/^[a-z][a-z0-9 _-]{0,40}$/i.test(x):sets[i].has(x)))
export function meshPlan(raw){
 const str=String(raw||'').trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,'')
 let rows=[],partial=false
 try{
  const json=JSON.parse(str)
  if(Array.isArray(json))rows=json
 }catch{
  // Never supply guessed geometry or guess the missing characters in a string.
  // Accept the contiguous, fully closed rows of a cut-off outer array.
  partial=true
  let tail=str.startsWith('[')?str.slice(1).trimStart():''
  while(tail.startsWith('[')&&rows.length<14){
    const end=tail.indexOf(']')
    if(end<0)break
    let row
    try{row=JSON.parse(tail.slice(0,end+1))}catch{break}
    if(!isRow(row))break
    rows.push(row)
    tail=tail.slice(end+1).trimStart()
    if(!tail.startsWith(','))break
    tail=tail.slice(1).trimStart()
  }
 }
 if(rows.length<2||rows.length>14||!rows.every(isRow)||rows[0][2]!=='body')
  throw Error('The mesh plan stopped before a valid body and parts were ready. Your mesh is unchanged. Retry with fewer parts.')
 return {rows,partial}
}
export const parseError=e=>/JSON|unterminated string|unexpected end of (?:input|data)|unexpected token.*position/i.test(String(e?.message||e))
export function friendly(e){
 const s=String(e?.message||e)
 if(parseError(e))return 'An incomplete response was interrupted. Your project is still open. Retry the request.'
 if(/out of memory|memory access|allocation failed|unreachable|wasm memory|terminated|worker failed|array buffer/i.test(s))return 'The model stopped or ran out of memory. Close unused tabs or select a smaller model, then retry.'
 return s.slice(0,360)
}
