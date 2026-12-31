import {fastEdit,editContext,applyBlocks,lineBlocks,lineNo,stitch,target} from './edits.js'
import {focus} from './context.js'
import {parseScripts} from './requests.js'

// Project paths refer to the original scripts. The editor keeps each version
// under its own name and the bundle restores the source names for Studio.
export function outputName(f){
 const n=f.originalName||f.name
 if(!/^[\w .-]+\.luau?$/i.test(n)||n.includes('..'))throw Error('Choose a plain Luau filename for '+f.name+'.')
 return n
}
export function namedTasks(docs,raw){
 const lines=raw.trim().split(/\r?\n/),jobs=[]
 const head=/^(?:[-*]\s+)?(?:in\s+)?[\x60"']?([\w .-]+\.luau?)[\x60"']?\s*[:,]\s*(.*)$/i
 if(!head.test(lines[0]))return
 let fenced=false
 for(const line of lines){
  if(/^\s*(?:\x60{3}|~{3})/.test(line))fenced=!fenced
  const m=!fenced&&line.match(head)
  if(!m){jobs.at(-1).request+='\n'+line;continue}
  const name=m[1].trim().toLowerCase()
  const exact=docs.filter(f=>f.name.toLowerCase()===name)
  const candidates=exact.length?exact:docs.filter(f=>f.originalName?.toLowerCase()===name)
  if(candidates.length!==1)throw Error('Attach one version of '+m[1]+' before editing it.')
  const doc=candidates[0]
  jobs.push({doc,request:m[2]})
 }
 for(const j of jobs){
  j.request=j.request.trim()
  if(!j.request)throw Error('Add an instruction after '+j.doc.name+'.')
 }
 const grouped=new Map()
 for(const {doc,request} of jobs){
   if(!grouped.has(doc))grouped.set(doc,[])
   grouped.get(doc).push(request)
 }
 return Array.from(grouped,([doc,requests])=>({doc,requests,request:requests.join('\n')}))
}
export function planGroup(docs,raw,explicit,selection){
 const shared=raw.replace(/^(?:in |across |for )(?:all|both|every)(?: (?:the|my))?(?: attached)? (?:scripts?|files?)[:,]?\s+/i,'').replace(/\s+(?:in|across|for) (?:all|both|every)(?: (?:the|my))?(?: attached)? (?:scripts?|files?)[.!?]?$/i,'')
 const actions=explicit||docs.map(doc=>({doc,request:shared}))
 const names=new Set()
 return actions.map(({doc,request,requests=[request]})=>{
   const name=outputName(doc)
   if(names.has(name.toLowerCase()))throw Error('Choose just one version of '+name+'.')
   names.add(name.toLowerCase())
   try{
    const range=selection(doc),blocks=lineBlocks(request)
    if(blocks&&range)throw Error('Clear the current line selection to apply numbered blocks.')
    const edit=blocks?applyBlocks(doc.source,blocks):fastEdit(doc.source,request,range)
    const item={doc:{...doc},request,name}
    if(edit)return {...item,edit}
    // Resolve everything against the original text, then patch from the end.
    // This keeps every target stable when an earlier block grows or shrinks.
    const parts=requests.map(task=>{
      if(requests.length>1){
        const blocks=lineBlocks(task)
        if(blocks&&range)throw Error('Clear the current line selection before editing numbered blocks.')
        const exact=blocks?applyBlocks(doc.source,blocks):fastEdit(doc.source,task,range)
        if(exact){
          // Keep one encompassing range for an exact operation. Refuse
          // overlapping instructions instead of overwriting an earlier edit.
          let end=doc.source.length,stop=exact.source.length
          while(end>exact.first&&stop>exact.first&&doc.source[end-1]===exact.source[stop-1]){end--;stop--}
          return {section:{start:exact.first,end},text:exact.source.slice(exact.first,stop)}
        }
      }
      const section=target(doc.source,task,range)
      if(!section)throw Error('Name the function or select its lines.')
      const old=doc.source.slice(section.start,section.end)
      if(!old.trim()||old.length>3100)throw Error('Name a smaller function or supply exact replacement lines.')
      return {section,old,task}
    }).sort((a,b)=>b.section.start-a.section.start)
    if(parts.some((p,i)=>i&&(p.section.end>parts[i-1].section.start||p.section.start===parts[i-1].section.start)))throw Error('These edits overlap. Combine them into one instruction or specify distinct line ranges.')
    return {...item,parts}
   }catch(e){throw Error(doc.name+' · '+e.message)}
 })
}
// Inference is serial to share one model across all of the scripts. No edits
// are committed while another section is still generating or being checked.
export async function buildGroup(jobs,{generate,check,signal,progress}){
 const related=jobs.map(j=>j.name).join(', ').slice(0,360)
 const results=[]
 for(const [i,j] of jobs.entries()){
  signal.throwIfAborted()
  const {doc,request,name,parts}=j
  let edit=j.edit
  const step=(i+1)+'/'+jobs.length+' · '+name
  for(const {task,section,old,text} of parts||[]){
   signal.throwIfAborted()
   if(text!==undefined){
     const s=edit?.source??doc.source
     edit={source:s.slice(0,section.start)+text+s.slice(section.end),first:section.start}
     continue
   }
   const line=lineNo(doc.source,section.start)
   const prompt='Update '+name+' in this group: '+related+'.\n'+focus(task,860,old.slice(0,150))+'\nSection to replace:\n'+old+'\nReturn only the replacement in one lua block.'
   const context=editContext(doc.source,section,task)
   const r=await generate({prompt,context,step:step+' · line '+line})
   signal.throwIfAborted()
   const pieces=parseScripts(r.text)
   if(r.truncated||pieces.length!==1)throw Error(name+' · incomplete replacement. No files changed.')
   const next=pieces[0].source
   if(old.length>300&&next.length<old.length*.32&&!/\b(remove|delete|simplify|shorten|reduce)\b/i.test(task))throw Error(name+' · the model dropped too much code. No files changed.')
   edit=stitch(edit?.source??doc.source,section,next,task)
  }
  if(edit.source===doc.source)continue
  const changeLines=parts?.map(p=>lineNo(doc.source,p.section.start)).reverse()
  const item={source:edit.source,name,changeLines,originalName:name,origin:doc.origin||doc.id,changeLine:lineNo(edit.source,edit.first),request:request.slice(0,1500),deep:true}
  progress('Checking '+step)
  const result=await check(item)
  signal.throwIfAborted()
  if(!result.ok)throw Error(name+' · '+result.message.slice(0,180)+'\nNo revisions were applied.')
  results.push({...item,result})
 }
 if(!results.length)throw Error('The requested values are already in place.')
 return results
}

