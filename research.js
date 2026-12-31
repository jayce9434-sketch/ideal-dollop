import {events} from './api-events.js'
import {api,docs} from './index-data.js'
export function audit(source,deep){
 const out=[],types=inferTypes(source)
 for(const m of source.matchAll(/\b(?:(\w+)\s*=\s*)?(?:game:GetService|Instance\.new)\s*\(\s*["'](\w+)["']/g)){
  if(!Object.hasOwn(api,m[2]))out.push('Unknown Roblox type in local index · '+m[2])
  else if(m[1])types.set(m[1],m[2])
 }
 for(const m of source.matchAll(/\b(\w+)[.:](\w+)/g)){
  const t=types.get(m[1])
  if(!t)continue
  let n=t
  while(Object.hasOwn(api,n)&&!api[n][1].includes(m[2]))n=api[n][0]
  if(events[n]?.includes(m[2])&&/^\s*=[^=]/.test(source.slice(m.index+m[0].length)))out.push('Check event assignment. Use '+m[0]+':Connect(function(...) ... end).')
  if(!Object.hasOwn(api,n)&&(deep||m[2].startsWith('On')||/^\s*[=(]/.test(source.slice(m.index+m[0].length))))out.push('Check '+m[2]+' against '+t+' in Studio. It may be a child object.')
 }
 return [...new Set(out)].slice(0,5)
}
const extra=[[/door|tween|slide/i,'TweenService ProximityPrompt TweenInfo'],[/inventory|tool/i,'Backpack Tool Humanoid'],[/walk|sprint|jump/i,'Humanoid UserInputService'],[/button|ui\b|gui|hud/i,'ScreenGui TextButton GuiButton UICorner'],[/save|leaderstat/i,'DataStoreService Player'],[/replicate|remote/i,'RemoteEvent ReplicatedStorage'],[/pathfind|chase|npc/i,'PathfindingService Humanoid'],[/respawn|spawn|checkpoint/i,'SpawnLocation Player']]
const words=q=>(q.split(/\n|\x60{3}/)[0].replace(/https?:\S+|\S+@\S+|\S{30,}|\d{4,}|["'][^"']+["']/g,' ').match(/[A-Za-z][a-zA-Z-]{2,}/g)||[]).filter(x=>! /^(make|give|the|this|that|and|for|can|you|please|create|how|what|why|does|write|with|build|script|code|need|about|would|from|where|should|using|roblox|luau|want|mesh|into|system|realistic|detailed|like|tell|turn|explain|show|have|when|very|your|its|look|file)$/i.test(x)).slice(0,7)
const terms=q=>[...new Set([...words(q),...extra.filter(([r])=>r.test(q)).flatMap(([,v])=>v.split(' '))].map(x=>x.toLowerCase()))]
export function guide(q,deep){
 const rules=[]
 if(/\btouch(?:es|ed|ing)?\b/i.test(q)){
   rules.push('An unnamed part means script.Parent. Touched passes a BasePart. Detect players using Players:GetPlayerFromCharacter(hit.Parent).')
   if(/\b(?:debounce|cooldown|seconds?|restore)\b/i.test(q))rules.push('Keep debounce state outside the handler. Set it before yielding. Restore the old state and clear the guard after the delay.')
 }
 if(/proximity\s?prompt/i.test(q))rules.push('Use workspace:WaitForChild("name") for an existing part. Connect prompt.Triggered:Connect(function(player) ... end) to server logic. Tween the part, not the prompt. Avoid extra remotes unless requested.')
 if(/tween/i.test(q))rules.push('TweenService:Create(instance, TweenInfo.new(seconds), goal):Play().')
 if(/player|remoteevent/i.test(q))rules.push('LocalPlayer is client-only. Never trust client data in OnServerEvent.')
 if(!deep)return rules.join(' ')

 const keys=terms(q)
 return rules.join(' ')+' '+Object.keys(api).filter(n=>keys.includes(n.toLowerCase())).slice(0,4).map(n=>n+' members: '+api[n][1].slice(0,18).join(', ')).join('\n')
}
async function request(url,signal,plain=false){
 const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),4200)
 const cancel=()=>abort.abort()
 signal?.addEventListener('abort',cancel,{once:true})
 try{
  const r=await fetch(url,{signal:abort.signal,credentials:'omit',referrerPolicy:'no-referrer'})
  if(!r.ok)throw Error('Lookup failed.')
  return await (plain?r.text():r.json())
 }finally{clearTimeout(timeout);signal?.removeEventListener('abort',cancel)}
}
const trim=s=>String(s||'').replace(/<[^>]+>|[#*\x60]|Class\./g,'').replace(/\s+/g,' ').trim().slice(0,500)
export async function search(q,mode,depth,signal){
 const k=words(q).join(' '),res=[]
 if(!k)return res
 const topic=/\bpython\b/i.test(k)?'Python programming language':/\bjavascript\b/i.test(k)?'JavaScript programming language':k
 const query=encodeURIComponent(topic),jobs=[]
 if(mode==='Code'||/\broblox|luau|studio\b/i.test(q)){
  const keys=terms(q)
  const paths=docs.map(p=>{
   const name=p.split('/').pop().replace(/\.(md|yaml)$/,'').toLowerCase()
   return [p,keys.reduce((n,w)=>n+(name===w?14:name.includes(w)?3:0),0)]
  }).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).slice(0,Math.min(4,depth))
  for(const [p] of paths)jobs.push((async()=>{
    const url='https://raw.githubusercontent.com/Roblox/creator-docs/main/content/en-us/'+p
    const content=await request(url,signal,true)
    const snippet=trim((content.split(/\n(?:description|summary):/)[1]||content).replace(/^---[\s\S]*?---/,''))
    if(snippet)res.push({name:'Roblox Creator Docs · '+p.split('/').pop().split('.')[0],url:'https://create.roblox.com/docs/'+p.replace(/\.(yaml|md)$/,'').replace(/\/index$/,''),snippet})
  })())
 }
 if(mode!=='Code'||!jobs.length){
   jobs.push((async()=>{
    const url='https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch='+query+'&gsrlimit='+Math.min(depth,3)+'&prop=extracts&exintro=1&explaintext=1&exchars=500'
    for(const p of Object.values((await request(url,signal)).query?.pages||{}))if(p.extract)res.push({name:'Wikipedia · '+p.title,url:'https://en.wikipedia.org/?curid='+p.pageid,snippet:trim(p.extract)})
   })())
   jobs.push((async()=>{
    const r=await request('https://api.duckduckgo.com/?q='+query+'&format=json&no_html=1&skip_disambig=1',signal)
    if(r.AbstractText&&/^https:\/\//.test(r.AbstractURL))res.push({name:r.Heading,url:r.AbstractURL,snippet:trim(r.AbstractText)})
   })())
 }
 await Promise.allSettled(jobs)
 const match=v=>v.name.toLowerCase().includes(topic.toLowerCase().split(' ')[0])?1:0
 return res.sort((a,b)=>match(b)-match(a)).slice(0,5)
}
export async function media(q,type){
 const url='https://api.openverse.org/v1/'+(type==='images'?'images':'audio')+'/?license=cc0&page_size=8&q='+encodeURIComponent(q+(type==='music'?' music':type==='sound_effect'?' sound effect':''))
 return (await request(url)).results.filter(i=>i.license==='cc0'&&/^https:\/\/creativecommons.org\/publicdomain\/zero\//i.test(i.license_url)&&/^https:\/\//.test(i.foreign_landing_url))
}
// Local type inference for objects fetched by their canonical class name.
function inferTypes(src){
 const types=new Map()
 for(const m of src.matchAll(/\b(\w+)\s*=\s*(?:[\w.]+:)?(?:WaitForChild|FindFirstChild|FindFirstChildOfClass|FindFirstChildWhichIsA|GetService|Instance\.new)\(\s*["'](\w+)["']/g)){
  if(Object.hasOwn(api,m[2]))types.set(m[1],m[2])
 }
 return types
}
// Only correct a single, unambiguous top-level touch callback. Leave per-player
// maps and other event handlers intact. The caller compiles every suggestion.
function touchFix(src,q){
 if(!/\btouch(?:es|ed|ing)?\b/i.test(q)||!/\bdebounce\b/i.test(q)||/\b(?:own|each|per|without|no|avoid|remove|disable)\b/i.test(q))return src
 const links=[...src.matchAll(/^([\w.]+)\.Touched:Connect\(\s*(\w+)\s*\)\s*$/gm)]
 if(links.length!==1||src.match(/\bTouched\s*:/g)?.length!==1)return src
 const [,owner,handler]=links[0]
 const fn=new RegExp('^local function '+handler+'\\(\\s*(\\w+)\\s*\\)[ \\t]*\\r?\\n([\\s\\S]*?)^end[ \\t]*\\r?$','m')
 const match=src.match(fn)
 if(!match||match.index>links[0].index)return src
 const [original,hit,body]=match
 let replacement=original
 // When the character is already resolved via GetPlayerFromCharacter, the
 // same Model cannot be the colored BasePart.
 if(owner==='script.Parent'&&/\bpart\b/i.test(q)&&!/\b(?:character|avatar|skin|body|limbs?|other part|their|player's)\b/i.test(q)&&body.includes('GetPlayerFromCharacter('+hit+'.Parent)')){
   const alias=new RegExp('^([ \\t]+local[ \\t]+(\\w+)[ \\t]*=[ \\t]*)'+hit+'\\.Parent[ \\t]*\\r?$','m')
   const m=body.match(alias)
   if(m&&new RegExp('\\b'+m[2]+'\\.(?:Color|BrickColor)\\s*=').test(body)&&
      !new RegExp('\\b'+m[2]+'\\b(?!\\.(?:Color|BrickColor)\\b)').test(body.replace(alias,'')))
     replacement=replacement.replace(alias,'$1'+owner)
 }
 const guard=body.match(/^[ \t]+local[ \t]+(debounce|busy)[ \t]*=[ \t]*false[ \t]*\r?\n/m)
 if(guard){
   const id=guard[1]
   if(!new RegExp('\\b'+id+'\\b').test(src.replace(original,''))&&
      new RegExp('\\bif\\s+'+id+'\\s+then\\s+return\\s+end\\b[\\s\\S]*?\\b'+id+'\\s*=\\s*true\\b[\\s\\S]*?\\b'+id+'\\s*=\\s*false\\b').test(body.slice(guard.index+guard[0].length))){
     replacement=guard[0].trimStart()+replacement.replace(guard[0],'')
   }
 }
 return src.slice(0,match.index)+replacement+src.slice(match.index+original.length)
}


export function correct(src,request,compiler){
 src=touchFix(src,request)
 // A colon cannot read a child. Touch only the assignment diagnosed by
 // the compiler, never text in comments or valid method calls.
 if(compiler?.phase==='Syntax'&&/Expected function call arguments/i.test(compiler.message)){
   const row=Number(compiler.message.match(/\]:(\d+):/)?.[1])-1
   const lines=src.split('\n')
   if(lines[row])lines[row]=lines[row].replace(/^([ \t]*local[ \t]+\w+[ \t]*=[ \t]*(?:game\.)?[Ww]orkspace):([A-Za-z_]\w*)([ \t]*(?:--.*)?\r?)$/,'$1.$2$3')
   src=lines.join('\n')
 }
 const types=inferTypes(src)
 const targets=[...src.matchAll(/\blocal\s+(\w+)\s*=\s*(?:game\.)?[Ww]orkspace(?:\.\w+|:(?:WaitForChild|FindFirstChild)\(\s*["']\w+["']\s*\))/g)].map(m=>m[1]).filter(n=>request.toLowerCase().includes(n.toLowerCase()))
 // Change only an unambiguous, single-line event callback or a complete
 // block whose closing end is aligned. Recompile the candidate separately.
 let code=src.replace(/^(\s*)(\w+)\.(\w+)\s*=\s*(function\s*\([^)]*\)[^\n]*?\bend|function\s*\([^)]*\)[\s\S]*?^\1end)[ \t]*$/gm,(s,indent,obj,key,cb)=>{
   const choices=events[types.get(obj)]||[]
   const names=choices.filter(n=>n===key||n.toLowerCase().replace(/ed$/,'')===key.replace(/^On/,'').toLowerCase().replace(/ed$/,''))
   return names.length===1?indent+obj+'.'+names[0]+':Connect('+cb+')':s
 })
 if(targets.length===1)code=code.replace(/^([ \t]*)(\w+)\.(\w+)(\s*=[^=])/gm,(s,ws,obj,key,eq)=>{
   const t=types.get(obj)
   return t&&t!=='BasePart'&&!api[t][1].includes(key)&&api.BasePart[1].includes(key)&&request.toLowerCase().includes(key.toLowerCase())?ws+targets[0]+'.'+key+eq:s
 })
 // Repair a single unguarded property write only when the event,
 // target, property, and value have all been supplied. Preserve the model's code.
 const body=code.replace(/--[^\n]*/g,'')
 if(targets.length===1&&/\bproximity\s?prompt\b/i.test(request)&&/\btrigger(?:s|ed)?\b/i.test(request)&&!/\b(?:no|without|remove|delete)\b/i.test(request)&&!/\bfunction\b|:Connect\s*\(|\.Triggered|\bif\b|\bfor\b|\bwhile\b/.test(body)){
   const writes=[...body.matchAll(/^([a-zA-Z_]\w*)\.(\w+)\s*=\s*(.+)$/gm)]
   if(writes.length===1){
     const [statement,instance,member]=writes[0]
     if(instance===targets[0]&&api.BasePart[1].includes(member)&&request.toLowerCase().includes(member.toLowerCase())){
       const prompt=[...types.entries()].find(([key,t])=>t==='ProximityPrompt')?.[0]
       const get=prompt?'':'local interaction = '+instance+':FindFirstChildOfClass("ProximityPrompt")\nif not interaction then\n    interaction = Instance.new("ProximityPrompt")\n    interaction.Parent = '+instance+'\nend\n'
       const wrap=get+(prompt||'interaction')+'.Triggered:Connect(function(player)\n    '+statement.trim()+'\nend)'
       code=code.split('\n').map(line=>line.trim()===statement.trim()?wrap:line).join('\n')
     }
   }
 }

 return code
}
