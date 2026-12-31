import {focus,terms} from './context.js'

// Explicit preferences belong to a project. Resume links only point at existing
// files, so revisions never depend on a second, stale copy of the source.
export function initMemory(db){
 const state=db.memory
 db.memory={
   enabled:state?.enabled!==false,
   notes:Array.isArray(state?.notes)?state.notes.filter(x=>typeof x==='string'&&x.trim()).map(s=>s.slice(0,1200)).slice(-100):[]
 }
}
const clean=s=>s.trim().replace(/[.?!]+$/,'').trim().toLowerCase()
export function memoryCommand(raw){
 const s=raw.trim()
 if(s.length>4000)return
 if(/^(?:\/memory|(?:show|list|open) (?:my |your |project )?(?:memory|memories)|what do you remember(?: about (?:me|this project|my game))?)[.?!]*$/i.test(s))return {op:'show'}
 const match=s.match(/^(?:please\s+)?(\/?remember|\/?forget|save to memory|keep in mind)(?: that)?(?:\s*:\s*|\s+)([\s\S]+)$/i)
 if(!match||/^(?:to |how |when |where |what |why |our last |my last |the last )/i.test(match[2])||s.endsWith('?'))return
 return {op:/forget/i.test(match[1])?'forget':'add',value:match[2].trim()}
}
export function changeNote(db,cmd){
 const notes=db.memory.notes,key=clean(cmd.value)
 if(!key||cmd.value.length>1200)throw Error('Use a short project note of up to 1,200 characters.')
 const exact=notes.findIndex(n=>clean(n)===key)
 if(cmd.op==='forget'){
   const indexes=notes.flatMap((n,i)=>clean(n).includes(key)?[i]:[])
   if(exact===-1&&indexes.length!==1)throw Error('Choose the exact note to remove in Memory.')
   notes.splice(exact>=0?exact:indexes[0],1)
   return 'Removed from project memory.'
 }
 if(exact!==-1)return 'Already in project memory.'
 if(notes.length>=100)throw Error('Project memory has 100 notes. Remove an older note to make space.')
 notes.push(cmd.value)
 return 'Added to project memory.'+(db.memory.enabled?'':' Memory is currently paused.')
}
export function forModel(db,query){
 const parts=[]
 if(db.name&&db.name!=='Untitled project')parts.push('Project name: '+db.name)
 if(db.notes)parts.push(db.notes)
 if(db.memory.enabled&&db.memory.notes.length){
  const keys=terms(query).filter(k=>!/^(?:called|once|them|then|like|remember|someone|some|part|something|into|whose)$/.test(k))
  const rank=db.memory.notes.map((s,i)=>{
    const words=new Set(terms(s))
    const n=keys.filter(k=>words.has(k)||words.has(k.replace(/s$/,''))).length
    const preference=/^(?:always|never|i prefer|use |avoid |my preference|every |all (?:scripts|files)|do not |don't )/i.test(s.trim())
    return {s,i,n,preference}
  }).filter(note=>note.n||note.preference)
     .sort((a,b)=>b.n-a.n||b.i-a.i)
  const selected=[]
  let left=830
  for(const {s} of rank){
    if(left<45)break
    if(s.length>left&&selected.length)continue
    const text=focus(s,left,query)
    selected.push(text);left-=text.length+3
  }
  if(selected.length)parts.push('Relevant notes (new requests take priority):\n'+selected.join('\n'))
 }
 return parts.join('\n')
}
export function resumeCommand(s){
 if(s.length>5000)return
 const m=s.trim().match(/^(?:please |can you |could you )?(?:\/?continue|resume|keep going|pick up|finish (?:it|the draft|that script|the script))(?: working)?(?: (?:on |with )?(?:my |the |our )?(?:last |previous )?(?:project|script|file|draft|work|conversation|chat)| (?:from )?where (?:you|we|i) (?:left off|stopped))?(?:[.?! ]*$|(?:\s+(?:and |by |then )?|[,:;.]\s*)([\s\S]+))$/i)
 if(!m)return
 return {request:(m[1]||'').trim()}
}
export function resumeItem(db){
 const {kind,id}=db.lastWork||{}
 const item=kind==='art'?db.artifacts.find(a=>a.id===id&&!a.binary):kind==='code'?db.files.find(a=>a.id===id):undefined
 if(item)return {kind,item}
 if(kind==='mesh')return {kind,item:{name:db.mesh.title||'Current mesh'}}
 const script=db.files.find(a=>a.id===db.current)||db.files.at(-1)
 if(script)return {kind:'code',item:script}
 const a=db.artifacts.find(a=>a.id===db.artId&&!a.binary)||db.artifacts.filter(a=>!a.binary).at(-1)
 if(a)return {kind:'art',item:a}
}
// Keep completed lines exactly. Discard only a duplicated overlap, not lines
// such as "end" which can legitimately occur more than once.
export function appendDraft(source,addition){
 const eol=source.includes('\r\n')?'\r\n':'\n'
 const lines=source.replace(/\r\n/g,'\n').split('\n')
 const extra=addition.replace(/\r\n/g,'\n').split('\n')
 for(let n=Math.min(extra.length,lines.length,100);n>=1;n--){
  const a=lines.slice(-n).join('\n').trim()
  if(a.length>=14&&a===extra.slice(0,n).join('\n').trim()){
    extra.splice(0,n);break
  }
 }
 if(!extra.join('').trim())throw Error('The continuation repeated the existing draft. Original kept.')
 return source+(source.endsWith('\n')?'':eol)+extra.join(eol)
}
