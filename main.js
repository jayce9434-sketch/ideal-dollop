import {namedTasks,planGroup,buildGroup,outputName} from './update.js'
import {memoryCommand,changeNote,forModel,resumeCommand,resumeItem,initMemory,appendDraft} from './memory.js'
import {recover,snapshot,meshPlan,friendly,parseError} from './recovery.js'
import {unpack,focus,brief,historyText} from './context.js'
import {editContext,lineBlocks,applyBlocks,editIntent,fastEdit,chosenLines,lineNo,directReplace,target,stitch} from './edits.js'
import {protect} from './touch.js'
import {calculate,route,parseScripts,progress,plainAnswer} from './requests.js'
import {modes,voices,normalize,tune,levels,speeds} from './tuning.js'
import {media,guide,search,correct} from './research.js'
import {bytes,makeAsset,pack,inspect,htmlDoc,pythonDoc} from './forge.js'
import {design,edit} from './shape.js'
protect()
import {icon} from './icons.js'
import {viewport} from './view.js'
import {starter,legacy,validateRows,placeParts} from './geometry.js'

import {check} from './checks.js'
import * as ai from './inference.js'
const $=id=>document.getElementById(id), $$=s=>[...document.querySelectorAll(s)]
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const clean=name=>String(name).replace(/[^a-zA-Z0-9_ .-]/g,'').trim().slice(0,80)||'KodeAI'
const click=(id,fn)=>$(id).onclick=fn
const dialog=document.querySelector('dialog')
function modal(title,html){document.querySelector('h2').textContent=title;$('body').innerHTML=html;if(!dialog.open)dialog.showModal()}
function close(){dialog.close()}
click('close',close)
$$('i[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i))
let tid
function toast(text){clearTimeout(tid);$('toast').textContent=text;$('toast').hidden=false;tid=setTimeout(()=>$('toast').hidden=true,3600)}
function error(e){toast(friendly(e))}
function saveAs(data,name){
 const a=document.createElement('a')
 a.download=name;a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:'text/plain;charset=utf-8'}))
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function ask(title,info,button,action){
 modal(title,'<p>'+esc(info)+'</p><button id="confirm" class="primary">'+esc(button)+'</button>')
 click('confirm',()=>{close();action()})
}
const id=()=>crypto.randomUUID?.()||String(Math.random()).slice(2)
const newChat=()=>({title:'New chat',messages:[]})
const empty=()=>({version:1,prefs:normalize(),artifacts:[],artId:'',closed:true,name:'Untitled project',notes:'',chats:[newChat()],files:[],mesh:{...starter},previous:[],current:'',tab:'code'})
const key='kodeai-project-v1'
function restore(raw){
 const v=JSON.parse(raw)
 if(v.version!==1||typeof v.name!=='string'||typeof v.notes!=='string'||!Array.isArray(v.files)||!Array.isArray(v.chats)||!v.chats.length)throw Error('Choose a KodeAI project backup.')
 for(const f of v.files) {
   if(typeof f.name!=='string'||typeof f.source!=='string'||typeof f.id!=='string'||(f.recipe && typeof f.recipe!=='string'))throw Error('Invalid file record')
   f.result=null
 }
 if(!Array.isArray(v.previous))v.previous=[]
 for(const m of [v.mesh,...v.previous]){
   if(!m||!Number.isInteger(m.kind)||m.kind< -1||m.kind>=legacy.length||![0,1,2].includes(m.detail)||!(m.scale>=.25&&m.scale<=4)||![m.color,m.accent].every(c=>/^#[a-fA-F0-9]{6}$/.test(c)))throw Error('Invalid mesh settings')
   if(m.kind===-1&&!m.panels)validateRows(m.rows)
   if(m.panels&&(!Number.isInteger(m.panels.n)||m.panels.n<2||m.panels.n>16||![m.panels.w,m.panels.h,m.panels.d].every(x=>Number.isFinite(x)&&x>0&&x<=100)))throw Error('Invalid panel dimensions')
   if(m.edits&&(!Array.isArray(m.edits)||m.edits.some(e=>!e||typeof e.part!=='string'||typeof e.tool!=='string'||(e.stamps&&(!Array.isArray(e.stamps)||e.stamps.length>80||e.stamps.some(s=>![s.p,s.n].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))))))))throw Error('Invalid sculpt history')
 }
 for(const c of v.chats){
   if(typeof c.title!=='string'||!Array.isArray(c.messages)||!c.messages.every(m=>typeof m.content==='string'&&['assistant','user'].includes(m.role)&&(!m.files||Array.isArray(m.files)))) throw Error('Invalid chats')
 }
 if(!v.prefs&&v.mesh.kind===0&&v.mesh.color==='#13af99'&&!v.previous.length)v.mesh={...starter}
 for(const c of v.chats)for(const m of c.messages){
  if(Array.isArray(m.sources))m.sources=m.sources.filter(s=>s&&typeof s.name==='string'&&typeof s.url==='string'&&typeof s.snippet==='string')
  if(!Array.isArray(m.arts))delete m.arts
 }
 v.prefs=normalize(v.prefs)
 initMemory(v)
 v.artifacts??=[]
 if(!Array.isArray(v.artifacts)||v.artifacts.some(a=>typeof a?.name!=='string'||a.name!==clean(a.name)||typeof a.source!=='string'||typeof a.id!=='string'||a.binary&&!/^data:(image|audio)\/[\w-]+;base64,/.test(a.source)))throw Error('Invalid artifacts')
 if(!['code','checks','mesh','art'].includes(v.tab))v.tab='mesh'
 return v
}
let db=empty(),canSave=true,damaged='',recoveryMessage='',saveSequence=0
const safeMode=new URLSearchParams(location.search).has('safe')
let interrupted=false
try{interrupted=!!sessionStorage.getItem('kode-active')}catch{}
let rawLocal
try{rawLocal=localStorage.getItem(key)}catch{}
if(rawLocal){
 try{db=restore(rawLocal)}
 catch{
  const copy=await recover(restore)
  if(copy){db=copy;recoveryMessage='Recovered your saved project from the last readable backup.'}
  else{canSave=false;damaged=rawLocal;recoveryMessage='Saved data is unreadable. Export the damaged copy from Project or import a backup. Your saved data has not been overwritten.'}
 }
}else{
 const copy=await recover(restore)
 if(copy)db=copy
}
rawLocal=null
if(safeMode||interrupted){db.closed=true;db.tab='code'}
if(db.partialWork?.source&&typeof db.partialWork.source==='string'){
 const draft=db.partialWork
 const item={id:id(),name:'Draft-Recovered-'+(db.files.length+1)+'.lua',source:draft.source,request:String(draft.request||''),unfinished:true}
 db.files.push(item);db.current=item.id;db.lastWork={kind:'code',id:item.id}
 recoveryMessage='Recovered an unfinished script. Type “continue” to resume.'
 delete db.partialWork
}
initMemory(db)
let saveTimer
function queueSave(){clearTimeout(saveTimer);saveTimer=setTimeout(save,350)}
window.addEventListener('pagehide',()=>{if(saveTimer)save()})
function saved(){ $('saved').innerHTML=icon('circle-check',15)+'Saved locally' }
function unsaved(){ $('saved').textContent='Backup needed';toast('Autosave unavailable. Export a project backup.') }
function save(reset=false){
 clearTimeout(saveTimer);saveTimer=null
 $('title').textContent=db.name
 refreshMemory()
 if(!canSave){$('saved').textContent='Backup needed';return}
 const seq=++saveSequence,raw=JSON.stringify(db)
 let ok=false
 try{localStorage.setItem(key,raw);ok=true;saved()}catch{$('saved').textContent='Saving…'}
 snapshot(raw,reset===true).then(success=>{
  if(seq!==saveSequence||ok)return
  if(!success){unsaved();return}
  // An old localStorage entry would shadow the larger database save.
  try{localStorage.removeItem(key)}catch{}
  saved()
 })
}

let view,usingArt=""
function setupView(){
 if(view)return
 view=viewport($('modelView'));sculptSetup()
 try{drawMesh()}catch(e){collapse();toast('Could not load mesh preview. Other tools are available.')}
}
let busy=false,stop=null,loading=false,attached=new Set(),tab,meshCount,wire=false
const file=()=>db.files.find(f=>f.id===db.current)
const chat=()=>db.chats[0]
function mobile(work){document.body.classList.toggle('work',work);$('showWork').classList.toggle('selected',work);$('showChat').classList.toggle('selected',!work)}
function panel(closed){
 db.closed=closed;document.body.classList.toggle('closed',closed);$('reopen').hidden=!closed
 if(closed){document.body.classList.remove('wide');$('wide').innerHTML=icon('maximize-2');mobile(false)}
}
function collapse(){panel(true);save()}
click('hideBench',collapse);click('showChat',collapse)
click('showWork',()=>openTab(db.tab));click('reopen',()=>openTab(db.tab))
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open&&!db.closed)collapse()})
function openTab(t,focus=true){
 tab=t;db.tab=t
 if(focus){panel(false);mobile(true)}
 $$('.page').forEach(el=>el.hidden=el.id!==t)
 $$('[data-tab]').forEach(b=>b.classList.toggle('selected',b.dataset.tab===t))
 if(t==='code')loadFile()
 if(t==='checks')results()
 if(t==='art')artPanel()
 if(t==='mesh'&&!db.closed&&$('bench').getClientRects().length){setupView();requestAnimationFrame(view.resize)}
 save()
}
$$('[data-tab]').forEach(b=>b.onclick=()=>openTab(b.dataset.tab))
click('wide',()=>{let wide=document.body.classList.toggle('wide');$('wide').innerHTML=icon(wide?'minimize-2':'maximize-2');$('wide').title=wide?'Show chat':'Expand workspace'})
const meshName=()=>db.mesh.title||legacy[db.mesh.kind]||'Custom model'
function drawMesh(keep=false){
 const m=db.mesh
 if(!view)return
 $('detail').value=m.detail
 for(let k of ['color','accent']){
   $(k).value=m[k];$(k).parentNode.style.setProperty('--c',m[k]);$(k).parentNode.dataset.hex=m[k].toUpperCase()
 }
 const was=$('target').value
 meshCount=view.update(m,keep)
 $('target').replaceChildren(...view.parts().map(n=>new Option(n,n)))
 if(view.parts().includes(was))$('target').value=was
 $('kindName').textContent=meshName()
 $('stats').textContent=meshCount.tri.toLocaleString('en-US')+' tris  /  '+meshCount.parts+' meshes'
 $('revert').disabled=!db.previous.length
}
function changeMesh(next,keep=false){
 db.previous.push(db.mesh)
 if(db.previous.length>25)db.previous.shift()
 const before=db.mesh
 db.mesh=next
 try{drawMesh(keep)}catch(e){db.mesh=before;db.previous.pop();throw e}
 db.lastWork={kind:'mesh'};save()
}
for(const k of ['detail','color','accent'])$(k).onchange=e=>changeMesh({...db.mesh,[k]:k==='detail'?+e.target.value:e.target.value},true)
click('revert',()=>{if(db.previous.length){db.mesh=db.previous.pop();drawMesh();save()}})
click('wire',()=>{wire=!wire;view.mode(wire);$('wire').classList.toggle('active',wire)})
click('reset',()=>view.reset())
click('export',async()=>{try{
 $('export').disabled=true
 const glb=await view.glb()
 saveAs(glb,clean(meshName()).replaceAll(' ','_')+'.glb')
 toast('GLB prepared. Check scale and materials in Studio’s 3D Importer.')
}catch(e){error(e)}finally{$('export').disabled=false}})
click('snap',async()=>{try{saveAs(await view.photo(),clean(meshName()).replaceAll(' ','_')+'.png')}catch{toast('Preview requires WebGL 2.')}})
function custom(rows){
 rows=validateRows(rows)
 return {...starter,title:'Custom mesh',organic:false,kind:-1,rows,color:rows[0][1],accent:rows[1]?.[1]||starter.accent}
}
click('editmesh',()=>{
 const m=db.mesh
 modal('Mesh details',`<p>${meshCount.solids} solids in ${meshCount.parts} mesh groups. Each group stays below 20,000 triangles. The exported model is centered at ground level.</p>
 <label>Shape command for the target part<input id="shapeEdit" placeholder="30% longer, twist 45, bend 12, paint red"></label><label>Scale from 0.25 to 4<input type="number" id="scale" step=".05" min=".25" max="4" value="${Number(m.scale)}"></label>
 <details ${m.rows?.length?'open':''}><summary>Custom shapes</summary>
 <p>Enter a JSON array of solid shapes to replace this design. Each row uses shape, hex color, X, Y, Z, width, height, depth, then optional X, Y, Z rotations in degrees. Y is up.</p>
 <small>box / orb / rod / cone / capsule / crystal / ring / bulb / arch / leaf / horn / spindle</small>
 <textarea spellcheck="false" id="rows" placeholder='[["orb","#3788ff",0,1,0,2,2,2]]'>${m.rows?.length?esc(JSON.stringify(m.rows).replaceAll('],[','],\n[')):''}</textarea></details>
 <small id="rowError" class="fail"></small><button class="primary" id="apply">Update preview</button>`)
 click('apply',()=>{try{
   const scale=+$('scale').value
   if(scale<.25||scale>4)throw Error('Choose a scale from 0.25 to 4.')
   let text=$('rows').value.trim()
   let next=text&&JSON.stringify(JSON.parse(text))!==JSON.stringify(m.rows)?custom(JSON.parse(text)):m
   if($('shapeEdit').value){let op=edit($('shapeEdit').value,view.parts(),$('target').value);if(!op)throw Error('Use a percentage, color or deformation.');next={...next,edits:[...(next.edits||[]),op]}}
   changeMesh({...next,scale});close()
 }catch(e){$('rowError').textContent=parseError(e)?'The shape list is incomplete. Check the quotation marks and closing brackets.':friendly(e)}})
})
// Script workspace
// Revision tools always work from a snapshot. No in-place changes to a user's script.
const selections=new Map()
const qty=n=>n.toLocaleString('en-US')
function attachmentRange(f){
 const record=selections.get(f.id)
 if(record&&record.source!==f.source)throw Error('The selected script changed. Select the lines again so the edit stays in the right place.')
 return record?.range
}
function selectionInfo(f){
 const a=$('source'),l=a.selectionStart,h=a.selectionEnd
 if(l===h)return
 // Textarea normalizes CRLF. Convert browser offsets back to source offsets.
 const position=x=>f.source.includes('\r\n')?x+(a.value.slice(0,x).match(/\n/g)||[]).length:x
 return chosenLines(f.source,position(l),position(h))
}
function attachCurrent(){
 const f=file()
 if(!f||busy)return
 const range=selectionInfo(f)
 if(range)selections.set(f.id,{range,source:f.source})
 else selections.delete(f.id)
 attached.add(f.id);db.prefs.mode='Code';status();attachments()
 mobile(false);document.body.classList.remove('wide');$('prompt').focus()
}
const timeLabel=ms=>ms<1000?Math.round(ms)+' ms':(ms/1000).toFixed(1)+' s'
function revisionName(name){return name.replace(/(?:[_-]\d+)?(\.(?:client\.|server\.)?luau?)$/i,'$1')}
async function keepRevision(doc,changed,request,signal){
 if(!changed||changed.source===doc.source)throw Error('No text changed. The original is intact.')
 const f={name:revisionName(doc.name),source:changed.source,deep:true,request:request.slice(0,1500)}
 const result=await check(f)
 signal?.throwIfAborted()
 if(!result.ok){
   const preview=addArt({name:'Edit-Draft.txt',source:changed.source})
   return {draft:preview.id,message:'The revised file failed the Luau check. Original kept. '+result.message.slice(0,275)}
 }
 const line=lineNo(f.source,changed.first)
 const item=add({...f,result,changeLine:line,origin:doc.origin||doc.id,originalName:doc.originalName||doc.name})
 return {item,message:qty(changed.count)+' edit'+(changed.count===1?'':'s')+' · '+qty(f.source.length)+' characters · line '+qty(line)+'\nSyntax passed'+(result.warnings.length?' · '+result.warnings.length+' review notes':'')+'. Original kept.'}
}
function goToEdit(f){
 if(!f.changeLine)return
 requestAnimationFrame(()=>{
   const editor=$('source'),height=parseFloat(getComputedStyle(editor).lineHeight)
   editor.scrollTop=Math.max(0,(f.changeLine-4)*height);scrollEditor()
 })
}
click('fastEdit',()=>{
 if(!file()||busy)return
 const f={...file()},range=selectionInfo(f)
 modal('Quick edit','<p>'+esc(f.name)+' · '+qty(f.source.length)+' characters</p><small>Replace exact text without waiting for AI. A separate copy is compiled and saved.</small><label>Find<textarea id="needle" spellcheck="false" autocapitalize="off" placeholder="Text or several lines"></textarea></label><label>Replace with<textarea id="replacement" spellcheck="false" autocapitalize="off" placeholder="Leave empty to remove"></textarea></label><label><input id="every" type="checkbox"> Every match</label><small id="matches"></small><button class="primary" id="revise">Create edited copy</button>')
 if(range)$('needle').value=f.source.slice(range.start,range.end)
 if(range){
   const label=document.createElement('label')
   label.innerHTML='<input type="checkbox" id="withinSelection" checked> Selected lines only'
   $('matches').before(label)
 }
 const scope=()=>$('withinSelection')?.checked?range:undefined
 const count=()=>{
   let n=$('needle').value
   const limits=scope()
   const haystack=limits?f.source.slice(limits.start,limits.end):f.source
   const total=n?haystack.replace(/\r\n/g,'\n').split(n).length-1:0
   $('matches').textContent=qty(total)+' matches · '+($('every').checked?'Replace all':'First match only')
   $('revise').disabled=!total
 }
 if(range)$('withinSelection').onchange=count
 $('every').onchange=count;$('needle').oninput=count;count()
 click('revise',async()=>{
   try{
    $('revise').disabled=true
    const format=s=>f.source.includes('\r\n')?s.replace(/\n/g,'\r\n'):s
    const edit=directReplace(f.source,format($('needle').value),format($('replacement').value),$('every').checked,scope())
    const r=await keepRevision(f,edit,'')
    if(r.draft){save();openTab('art');close();toast(r.message);return}
    close();openTab('code');results();toast(r.message)
   }catch(e){if($('matches')){$('matches').textContent=e.message;$('revise').disabled=false}}
 })
})
function recentScript(q){
 if(!/^(?:(?:can you|please|now|also|just)\s+)*(?:(?:update|edit|change|modify|fix|extend|optimize|refactor|improve|rewrite|add .{1,65} to)\s+(?:it|that|this|the script|the file|the code|my script)\b|(?:set|rename|replace|change)\s+\S+(?:\s+from .+?)?\s+(?:to|with)\s+)/i.test(q))return
 const ids=chat().messages.at(-1)?.files
 if(ids?.length===1)return db.files.find(f=>f.id===ids[0])
}
function promptMeter(){
 const s=$('prompt'),n=s.value.length
 $('inputCount').textContent=n>=1000?qty(n)+' chars':''
 $('inputCount').hidden=n<1000
 if(n>5000)s.style.height='120px'
 else{s.style.height='auto';s.style.height=Math.min(130,s.scrollHeight)+'px'}
}
function intro(message){
 if(message.length<=900)return document.createTextNode(message)
 const el=document.createElement('div'),head=document.createElement('div'),toggle=document.createElement('button')
 head.textContent=message.slice(0,180)+' … '+message.slice(-145)
 toggle.className='text'
 toggle.textContent='View full prompt · '+qty(message.length)+' characters'
 toggle.onclick=()=>{
  modal('Full prompt','<textarea aria-label="Full prompt" spellcheck="false" readonly id="longPrompt"></textarea><button id="reuse" class="primary">Use again</button>')
  $('longPrompt').value=message
  click('reuse',()=>{$('prompt').value=message;promptMeter();close();$('prompt').focus()})
 }
 el.append(head,toggle);return el
}

function unique(raw){
 let name=clean(raw)
 if(name.length>70){const ext=name.match(/(?:\.(?:server|client))?\.luau?$/i)?.[0]||'.lua';name=name.slice(0,57)+ext}
 if(!/\.luau?$/i.test(name))name+='.lua'
 let candidate=name,i=2
 while(db.files.some(f=>f.name===candidate))candidate=name.replace(/(\.(?:(?:server|client)\.)?luau?)$/i,'_'+(i++)+'$1')
 return candidate
}
function add(f){
 const item={...f,name:unique(f.name),id:id()}
 db.files.push(item);db.current=item.id;db.lastWork={kind:'code',id:item.id};return item
}
let lineCount=0
function highlight(){
 const val=$('source').value
 const count=1+(val.match(/\n/g)||[]).length
 if(count!==lineCount){
   lineCount=count
   $('numbers').textContent=count>20000?'':Array.from({length:count},(_,i)=>i+1).join('\n')
 }
 // Let the browser paint large scripts once, without an extra syntax layer.
 const large=val.length>38000
 $('source').classList.toggle('largeSource',large)
 if(large){$('highlight').textContent='';scrollEditor();return}
 const token=/(--[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(local|function|if|then|else|elseif|end|for|in|do|while|repeat|until|return|true|false|nil|and|or|not|continue|break|export|type)\b|(\b\d+(?:\.\d+)?\b)|([a-zA-Z_]\w*(?=\s*\())/g
 let last=0,out=''
 for(let m of val.matchAll(token)){
   const c=m[1]?'comment':m[2]?'str':m[3]?'kw':m[4]?'num':'fn'
   out+=esc(val.slice(last,m.index))+'<span class="'+c+'">'+esc(m[0])+'</span>';last=m.index+m[0].length
 }
 $('highlight').innerHTML=out+esc(val.slice(last))+'\n'
 scrollEditor()
}
function scrollEditor(){
 $('highlight').scrollTop=$('numbers').scrollTop=$('source').scrollTop
 $('highlight').scrollLeft=$('source').scrollLeft
}
$('source').onscroll=scrollEditor
function loadFile(){
 if(!file())db.current=db.files[0]?.id||''
 $('files').replaceChildren(...db.files.map(f=>new Option(f.name,f.id)))
 if(!file())$('files').add(new Option('New script',''))
 $('files').value=db.current
 $('source').value=file()?.source||''
 $('previewUI').hidden=true
 $('source').placeholder='-- Type or paste Luau here'
 for(const k of ['fastEdit','copy','download','linkScript','run','check','fileMenu'])$(k).disabled=!file()
 $('linkScript').classList.toggle('active',attached.has(db.current))
 highlight();if(file())goToEdit(file())
}
$('files').onchange=e=>{db.current=e.target.value;loadFile();save()}
$('source').oninput=()=>{
 if(!file()) {const caret=$('source').selectionStart;add({name:'Script.server.lua',source:$('source').value});loadFile();$('source').setSelectionRange(caret,caret)}
 db.lastWork={kind:'code',id:file().id};file().source=$('source').value;$('previewUI').hidden=true;delete file().result;$('statusDot').textContent='';highlight();queueSave()
}
$('source').onkeydown=e=>{if(e.key==='Tab'){e.preventDefault();const t=e.target;t.setRangeText('    ',t.selectionStart,t.selectionEnd,'end');t.oninput()}}
click('newfile',()=>{
 modal('New script','<label>Filename<input id="fname" value="Script.server.lua"></label><small>Use .client.lua for a LocalScript, .server.lua for a Script or .lua for a ModuleScript.</small><button class="primary" id="createfile">Create</button>')
 click('createfile',()=>{add({name:$('fname').value,source:''});loadFile();save();close();$('source').focus()})
})
click('fileMenu',()=>{
 const f=file()
 modal('Script settings',`<label>Filename<input id="fname" value="${esc(f.name)}"></label><button class="primary" id="rename">Rename</button><button id="duplicate">Duplicate</button><button class="fail" id="remove">Remove script</button>`)
 click('rename',()=>{if(f.name!==$('fname').value){f.name=unique($('fname').value);delete f.result}loadFile();attachments();save();close()})
 click('duplicate',()=>{add({...f});loadFile();save();close()})
 click('remove',()=>ask('Remove script?',f.name+' will be removed from this project.','Remove',()=>{db.files=db.files.filter(x=>x!==f);attached.delete(f.id);selections.delete(f.id);attachments();loadFile();save()}))
})
click('copy',async()=>{try{await navigator.clipboard.writeText(file().source);toast('Code copied')}catch{$('source').focus();$('source').select();toast('Select Copy on your device.')}})
click('download',()=>saveAs(file().source,clean(file().name)))
function chooseScripts(){
 const chosen=new Set(attached)
 modal('Update game scripts','<p>Select the scripts you want to change. Apply one instruction to all of them or give each file its own instruction.</p><div class="line"><button id="groupUpload">'+icon('upload')+'Import scripts</button><button id="latest">Latest versions</button></div><div id="pickScripts"></div><button class="primary" id="useGroup">Attach scripts</button>')
 const rows=$('pickScripts')
 const list=[...db.files].reverse()
 function refresh(){
  $('useGroup').disabled=!chosen.size
  $('useGroup').textContent='Attach '+chosen.size+' script'+(chosen.size===1?'':'s')
 }
 function draw(){
  rows.replaceChildren()
  if(!list.length)rows.textContent='Your saved Luau scripts will appear here.'
  for(const f of list){
   const label=document.createElement('label')
   label.innerHTML='<input type="checkbox"><span class="clip">'+esc(f.name)+'</span><small>'+qty(f.source.length)+'</small>'
   const input=label.querySelector('input')
   input.checked=chosen.has(f.id)
   input.onchange=()=>{if(input.checked)chosen.add(f.id);else chosen.delete(f.id);refresh()}
   rows.append(label)
  }
  refresh()
 }
 draw()
 click('latest',()=>{
  chosen.clear();const used=new Set()
  for(const f of list){
   const origin=f.origin||f.id
   if(used.has(origin)||f.unfinished||/^Draft-/i.test(f.name))continue
   chosen.add(f.id);used.add(origin)
  }
  draw()
 })
 click('groupUpload',()=>{close();db.prefs.mode='Code';status();$('upload').click()})
 click('useGroup',()=>{
   attached.clear();selections.clear()
   for(const id of chosen)attached.add(id)
   db.prefs.mode='Code';usingArt='';status();attachments();mobile(false);close();$('prompt').focus();save()
 })
}
function groupButtons(el,m){
 const files=m.files.map(id=>db.files.find(f=>f.id===id)).filter(Boolean)
 if(files.length!==m.files.length||!files.length)return
 const zip=document.createElement('button'),reuse=document.createElement('button')
 zip.className='green';zip.innerHTML=icon('download')+'Save update ZIP'
 zip.onclick=()=>{
  try{
   const entries=files.map(f=>({name:outputName(f),source:f.source}))
   if(new Set(entries.map(e=>e.name.toLowerCase())).size!==entries.length)throw Error('Two scripts have the same filename.')
   saveAs(pack(entries),clean(db.name)+'-Update.zip')
  }catch(e){error(e)}
 }
 reuse.textContent='Edit these again'
 reuse.onclick=()=>{
   if(busy)return
   attached.clear();selections.clear()
   for(const f of files)if(db.files.includes(f))attached.add(f.id)
   db.prefs.mode='Code';status();attachments();mobile(false);$('prompt').focus()
 }
 const row=document.createElement('div');row.className='line groupActions';row.append(zip,reuse);el.append(row)
}


function attachments(){
 const el=$('attached');el.replaceChildren()
 for(const f of db.files.filter(f=>attached.has(f.id))){
   const b=document.createElement('button'),sel=selections.get(f.id)
   b.innerHTML=icon('file-code-2',14)+'<span class="clip">'+esc(f.name)+(sel?' · selection':' · '+qty(f.source.length))+'</span>'+icon('x',14)
   b.onclick=()=>{attached.delete(f.id);selections.delete(f.id);attachments()};el.append(b)
 }
 $('groupHint').hidden=attached.size<2
 el.hidden=!el.childElementCount;$('linkScript').classList.toggle('active',attached.has(db.current))
}
click('linkScript',attachCurrent)
click('attach',()=>$('upload').click())
$('upload').onchange=async e=>{
 for(const blob of e.target.files) {
   if(blob.size>500000||!/\.(?:luau?|txt)$/i.test(blob.name)){toast('Choose a .lua, .luau or .txt file under 500 KB.');continue}
   const f=add({name:blob.name.replace(/\.txt$/i,'.lua'),source:await blob.text()})
   attached.add(f.id)
 }
 e.target.value='';attachments();openTab('code',false)
}
function results(){
 const nodes=$('results');nodes.replaceChildren()
 const tested=db.files.filter(f=>f.result)
 $('statusDot').textContent=tested.length?'●':''
 $('statusDot').className=tested.some(f=>!f.result.ok)?'fail':'pass'
 if(!db.files.length) nodes.innerHTML='<p>Open a script, paste Luau or try the sliding door to start checking code.</p>'
 for(const f of [...db.files].reverse()){
   const el=document.createElement('div'),r=f.result
   el.className='result'
   el.innerHTML='<h3>'+esc(f.name)+'</h3>'+(r?`<div class="${r.ok?'pass':'fail'}">${r.ok?'Passed':'Failed'} · ${esc(r.phase||'Luau')}</div><p>${esc(r.message)}</p>${r.simulation?'<p>'+esc(r.simulation)+'</p>':''}${r.output?'<pre>'+esc(r.output)+'</pre>':''}${r.warnings.map(w=>'<small class="warn">'+esc(w)+'</small>').join('')}`:'<p>Needs a check</p>')+(f.guide?'<small>'+esc(f.guide)+'</small>':'')+'<div class="line"><button>Open script</button>'+(r&&!r.ok?'<button class="green">Fix with AI</button>':'')+'</div>'
   el.querySelector('button').onclick=()=>{db.current=f.id;openTab('code')}
   const fix=el.querySelectorAll('button')[1]
   if(fix)fix.onclick=()=>{attached.add(f.id);attachments();$('prompt').value='Fix this Luau error and preserve the existing behavior. '+r.message;mobile(false);document.body.classList.remove('wide');$('prompt').focus()}
   nodes.append(el)
 }
 nodes.insertAdjacentHTML('beforeend','<small>Compilation checks syntax. Test live gameplay, replication, assets and UI in Studio.</small>')
}
async function test(f,run=false){
 const src=f.source,name=f.name,r=await check(f,run)
 if(f.source===src&&f.name===name){f.result=r;results();save()}
 return r
}
click('check',async()=>{const f=file();await test(f);openTab('checks')})
click('all',async()=>{$('all').disabled=true;try{for(const f of [...db.files])await test(f)}finally{$('all').disabled=false}})
click('run',()=>{
 const f=file()
 
 ask('Run plain Luau?','Only run code you trust. This runs in a browser worker for up to 8 seconds. The Roblox engine and its services are unavailable here. Use Check for Studio scripts.','Run Luau',async()=>{await test(f,true);openTab('checks')})
})


const model=()=>ai.models[db.prefs.model],effort=()=>tune(db.prefs,model().weight)
function status(){
 const p=db.prefs
 $('model').textContent=model().label
 $('mode').value=p.mode
 $('web').textContent=p.web?'Web on':'Web off'
 $('web').classList.toggle('active',p.web)
 $('tuner').innerHTML=icon('sliders-horizontal',14)+levels[p.level][0]+' · '+speeds[p.speed][0]+' · '+effort().score+'×'
 $('hint').textContent=p.web?'Web uses public keywords · Files stay local':'Private mode · Web lookup off'
 $('prompt').placeholder=({Chat:'Ask KodeAI anything…',Code:'Describe a Roblox system or attach Luau…',Mesh:'Describe a model or change a part…',Learn:'What do you want to learn?',Creation:'Describe a game, website, Python file or asset…'})[p.mode]
}
function setup(){
 const p=db.prefs
 const sel=(id,name,opts,n)=>'<label>'+name+'<select id="'+id+'">'+opts.map((k,i)=>'<option value="'+i+'" '+(i===n?'selected':'')+'>'+esc(k)+'</option>').join('')+'</select></label>'
 modal('Settings',sel('choice','Model',ai.models.map(m=>m.label+' · '+m.weight+'×'),p.model)+'<small id="real"></small><div class="line">'+sel('level','Intelligence',levels.map(([s,x])=>s+' · '+x+'×'),p.level)+sel('speed','Speed',speeds.map(([s,x])=>s+' · '+x+'×'),p.speed)+'</div><div class="box">Effort score <b id="score"></b><small id="method"></small></div><small>Scores guide token budgets, reviews and repairs. Actual speed and quality depend on your device and model.</small>'+sel('codeStyle','New scripts',['Auto · match the task','Compact · minimal code','Standard · full structure'],['auto','compact','expanded'].indexOf(p.codeStyle))+'<small>Compact keeps the requested behavior and checks. Ask for comments or a specific format whenever you need them.</small>'+sel('persona','Personality',voices,p.persona)+'<label>Custom instructions<textarea id="voice" maxlength="900" placeholder="Keep it casual and preserve my object names.">'+esc(p.voice)+'</textarea></label>'+sel('gpu','Acceleration',['Auto · try hardware WebGPU','CPU only','Prefer WebGPU'],p.gpu===false?1:p.gpu===true?2:0)+'<small>Auto falls back to CPU. Select CPU only if graphics are unstable. Performance depends on your device.</small><button id="unload">Release model memory</button><button class="primary" id="keep">Save settings</button>')
 const read=()=>normalize({...p,model:+$('choice').value,level:+$('level').value,speed:+$('speed').value,codeStyle:['auto','compact','expanded'][+$('codeStyle').value],persona:+$('persona').value,voice:$('voice').value,gpu:['auto',false,true][+$('gpu').value]})
 function show(){
   const x=read(),m=ai.models[x.model],t=tune(x,m.weight)
   $('real').textContent=m.base+' · '+m.size+(x.model?' automatically fetched on first use. Needs free memory and storage.':' bundled with this site.')
   $('score').textContent=t.score+'×'
   $('method').textContent='Up to '+t.repairs+' repair passes · '+(t.review?'Deep checks · repair on findings':'Checks on generated code')+' · '+speeds[x.speed][2]+'× speed effort'
 }
 for(const k of ['choice','level','speed'])$(k).onchange=show
 show()
 click('unload',async()=>{await ai.release();$('unload').textContent='Model unloaded'})
 click('keep',()=>{db.prefs=read();status();save();close()})
}
for(const k of ['ai','settings','tuner'])click(k,setup)
click('web',()=>{db.prefs.web=!db.prefs.web;status();save()})
$('mode').onchange=()=>{db.prefs.mode=$('mode').value;status();save()}
async function ready(update,signal){
 const p=db.prefs
 await ai.load(p.model,safeMode?false:p.gpu,signal,update)
}
const menu=(act,ico,title,desc='')=>`<button class="menurow" data-act="${esc(act)}">${icon(ico)}<span><b>${esc(title)}</b>${desc?'<small>'+esc(desc)+'</small>':''}</span><i>${icon('chevron-right',16)}</i></button>`
click('project',()=>{
 modal('Project',`<label>Project name<input id="pname" maxlength="52" value="${esc(db.name)}"></label>
 <label>Instructions for the AI<textarea id="notes" maxlength="4000" placeholder="Use my current object names. Keep UI touch-friendly.">${esc(db.notes)}</textarea></label>
 <small>Saved on this browser. Export a backup to move your chats, instructions, scripts and mesh to another device. Model weights stay separate.</small>
 <button class="primary" id="applyProject">Save changes</button>
 <div class="line"><button id="backup">${icon('download')}Export backup</button><button id="import">${icon('upload')}Import</button></div>
 <button id="clear" class="text fail">Reset project</button>`)
 if(damaged){
  const b=document.createElement('button')
  b.textContent='Export unreadable save'
  b.onclick=()=>saveAs(damaged,'KodeAI-recovery.txt')
  $('body').prepend(b)
 }
 function apply(){db.name=$('pname').value.trim()||'Untitled project';db.notes=$('notes').value;save()}
 click('applyProject',()=>{apply();close()})
 click('backup',()=>{apply();saveAs(JSON.stringify(db,null,2),clean(db.name)+'.kodeai.json')})
 click('import',()=>$('restore').click())
 click('clear',()=>ask('Reset project?','All local chats, files, notes and mesh changes in this project will be cleared. Export a backup first if needed.','Reset project',()=>swap(empty())))
})
function swap(next){
 if(busy){toast('Stop generation before changing projects.');return}
 db=next;initMemory(db);canSave=true;damaged='';usingArt='';attached.clear();selections.clear();$('prompt').value='';promptMeter();start();save(true)
}
$('restore').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return
 try{
   const next=restore(await f.text())
   ask('Import '+next.name+'?','This replaces your active project. Export your current project first to keep a copy.','Import project',()=>swap(next))
 }catch{modal('Import failed','<p>Choose a valid KodeAI JSON backup. Your current project is unchanged.</p>')}
}
click('help',()=>modal('Using KodeAI','<p>For a game update, select Tools → Update game scripts. Try “Set Cooldown to 3 in both scripts” or put “Door.server.lua: Set Delay to 3” and “HUD.client.lua: Set Duration to 3” on separate lines. Use Save update ZIP for the complete revised files. For small new scripts, Auto keeps simple requests short.</p><p>Try “Remember that Door1 is in the Colony”. Use Memory to see or forget notes. Type “continue” to reopen the latest file or finish an interrupted script. Try “continue and change Cooldown to 4”. “Resume our last chat” brings back the previous conversation.</p><p>Code defaults to Roblox. Attach Luau or paste it with an instruction. Try “change Cooldown from 5 to 2” or “rename OldDoor to EastDoor”. Quick edit replaces literal text in a new copy. To update several sections, attach the file and put a Luau code block below each “Replace lines 3-7” or “Insert after line 12” instruction. For a focused AI change, highlight lines and tap Use in chat.</p><p>Long prompts are scanned locally. The model receives selected excerpts. A 100,000-character prompt can include a full script. Chat handles questions. Learn looks up sources. Creation builds editable games and files. Mesh creates or sculpts GLBs.</p><div class="box">Your first request loads the included Qwen weights. Choose another model under Settings. Turn off Web for private work.</div><p>Open a file card to edit it or tap Save to download directly. X closes the workspace. Use the project menu to back up your work.</p><small>AI can make mistakes. Only preview trusted files and test gameplay in Studio.</small>'))
const artifact=()=>db.artifacts.find(f=>f.id===db.artId)
function addArt(a){
 let name=clean(a.name),base=name.replace(/\.[^.]+$/,''),ext=name.slice(base.length),i=1
 while(db.artifacts.some(x=>x.name===name))name=base.slice(0,68)+'_'+(++i)+ext
 let f={...a,name,id:id()}
 db.artifacts.push(f);db.artId=f.id;if(!f.binary)db.lastWork={kind:'art',id:f.id};return f
}
function downloadArt(a){saveAs(new Blob([bytes(a)]),a.name)}
function artPanel(){
 $('liveart').replaceChildren()
 if(!artifact())db.artId=db.artifacts.at(-1)?.id||''
 const a=artifact()
 $('arts').replaceChildren(...db.artifacts.map(x=>new Option(x.name,x.id)))
 $('arts').value=db.artId
 for(const key of ['adown','arm','azip','ause','aedit','arun'])$(key).disabled=!a
 $('asrc').hidden=!!a?.binary;$('asrc').disabled=!a
 $('asrc').value=a&&!a.binary?a.source:''
 $('liveart').hidden=!a?.binary
 $('arun').textContent=a?.name.endsWith('.py')?'Run Python':'Preview'
 $('arun').disabled=!a||!/\.(html|svg|py)$/i.test(a.name)
 $('ause').disabled=$('aedit').disabled=!a||!!a.binary
 if(a?.binary){const el=document.createElement(a.source.startsWith('data:image')?'img':'audio');el.controls=true;el.src=a.source;$('liveart').append(el)}
}
$('arts').onchange=e=>{db.artId=e.target.value;artPanel();save()}
$('asrc').oninput=e=>{db.lastWork={kind:'art',id:db.artId};artifact().source=e.target.value;queueSave()}
click('ause',()=>{usingArt=artifact().id;db.prefs.mode='Creation';status();collapse();$('prompt').focus();toast('Attached '+artifact().name+' to the next request.')})
click('aedit',artPanel)
click('adown',()=>downloadArt(artifact()))
click('arm',()=>ask('Remove file?',artifact().name+' will be removed.','Remove',()=>{db.artifacts=db.artifacts.filter(a=>a.id!==db.artId);artPanel();render();save()}))
click('anew',()=>{modal('New file','<label>Filename<input id="newArt" value="index.html"></label><button class="primary" id="createArt">Create</button>');click('createArt',()=>{addArt({name:$('newArt').value,source:''});artPanel();save();close()})})
click('arun',async()=>{
 const a=artifact(),frame=document.createElement('iframe')
 frame.setAttribute('sandbox','allow-scripts');frame.title='Local preview'
 try{
  frame.srcdoc=a.name.endsWith('.py')?await pythonDoc(a.source):htmlDoc(a.source,db.artifacts)
  if(artifact()!==a)return
  $('liveart').replaceChildren(frame);$('asrc').hidden=true;$('liveart').hidden=false
 }catch(e){error(e)}
})
click('azip',async()=>{
 const files=[...db.artifacts]
 try{
  for(const f of db.artifacts)if(f.name.endsWith('.py')){
   files.push({name:f.name+'.html',source:await pythonDoc(f.source)})
   if(!files.some(a=>a.name==='MicroPython-LICENSE.txt'))files.push({name:'MicroPython-LICENSE.txt',source:await fetch('./MicroPython-LICENSE.txt').then(r=>r.text())})
  }
  saveAs(pack(files),clean(db.name)+'-files.zip')
 }catch(e){error(e)}
})
click('tools',()=>{
 modal('Project tools',menu('group','file-code-2','Update game scripts','Select multiple Luau files for one update')+menu('files','panels-top-left','Artifacts','Edit, preview and export project files')+menu('add','upload','Import a file','Image, sound, text or code up to 1.5 MB')+'<label>Asset description<input id="assetQ" placeholder="Oak grain or a jump sound"></label><div class="line"><button id="texture">Make texture</button><button id="fx">Make SFX</button></div><label>Search Openverse<select id="assetType"><option value="images">Images</option><option value="sound_effect">Sound effects</option><option value="music">Music listings</option></select></label><button id="findMedia">Find CC0 sources</button><small>Search sends your asset keywords. Verify the license on the original page before use.</small><div id="found"></div>')
 document.querySelector('[data-act=group]').onclick=chooseScripts
 document.querySelector('[data-act=files]').onclick=()=>{close();openTab('art')}
 document.querySelector('[data-act=add]').onclick=()=>$('mediaInput').click()
 for(const k of ['texture','fx'])click(k,()=>{addArt(makeAsset($('assetQ').value,k));close();openTab('art')})
 click('findMedia',async()=>{
  const d=$('found');d.textContent='Looking up license data…'
  try{
   const hits=await media($('assetQ').value,$('assetType').value)
   d.innerHTML=hits.map(i=>'<p><a target="_blank" rel="noopener noreferrer" href="'+esc(i.foreign_landing_url)+'">'+esc(i.title)+' · '+esc(i.creator)+'</a> · <a target="_blank" rel="noopener noreferrer" href="'+esc(i.license_url)+'">CC0</a></p>').join('')||'No verified CC0 listings returned.'
  }catch{d.textContent='Openverse unavailable. Try another search later.'}
 })
})
$('mediaInput').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return
 if(f.size>1500000)return toast('Choose a file below 1.5 MB.')
 const binary=/^(image\/(png|jpeg)|audio\/(wav|x-wav|mpeg))$/.test(f.type)
 const source=binary?await new Promise((ok,fail)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=fail;r.readAsDataURL(f)}):await f.text()
 addArt({name:f.name,source,binary});close();openTab('art')
}

function refreshMemory(){
 const target=resumeItem(db)
 const total=db.memory.notes.length
 $('memory').textContent='Memory'+(total?' · '+total:'')
 $('memory').classList.toggle('active',!!total&&db.memory.enabled)
 $('resumeLast').hidden=!target
 $('resumeName').textContent=target?target.item.name:''
}
function memoryPanel(){
 const live=resumeItem(db)
 const list=db.memory.notes.map((s,i)=>'<div class="memoryNote"><span>'+esc(s)+'</span><button class="text" data-editnote="'+i+'">Edit</button><button class="text fail" data-forget="'+i+'">Forget</button></div>').join('')
 modal('Project memory','<p>Notes stay on this browser and follow the project in its backup. New requests take priority.</p>'+
  '<label><input id="enableNotes" type="checkbox" '+(db.memory.enabled?'checked':'')+'> Use saved notes in new requests</label>'+
  (live?'<button class="menurow" id="resumeProject">'+icon('history')+'<span class="clip"><b>Resume last work</b><small>'+esc(live.item.name)+'</small></span></button>':'')+
  '<label>New note<textarea id="memText" maxlength="1200" placeholder="Use Door1 and Button1 in the Colony."></textarea></label><small id="noteStatus">You can also type “Remember that…” in chat.</small><button id="saveNote" class="primary">Remember</button>'+
  '<div id="noteList">'+(list||'<small>Nothing saved yet.</small>')+'</div>')
 let editing=-1
 $('enableNotes').onchange=e=>{db.memory.enabled=e.target.checked;save()}
 if(live)click('resumeProject',()=>{close();resumeWork()})
 for(const b of $$('[data-forget]'))b.onclick=()=>{db.memory.notes.splice(+b.dataset.forget,1);save(true);memoryPanel()}
 for(const b of $$('[data-editnote]'))b.onclick=()=>{editing=+b.dataset.editnote;$('memText').value=db.memory.notes[editing];$('saveNote').textContent='Save changes';$('memText').focus()}
 click('saveNote',()=>{
  try{
    const value=$('memText').value.trim()
    if(editing<0)changeNote(db,{op:'add',value})
    else if(value)db.memory.notes[editing]=value
    else throw Error('Enter a note first.')
    save(editing>=0);memoryPanel()
  }catch(e){$('noteStatus').textContent=friendly(e)}
 })
}
function resumeWork(last=resumeItem(db),show=true){
 if(!last||busy)return false
 const {item,kind}=last
 attached.clear();selections.clear();usingArt=''
 if(kind==='code'){
   db.current=item.id;db.prefs.mode='Code';attached.add(item.id)
 }else if(kind==='art'){
   db.artId=usingArt=item.id;db.prefs.mode='Creation'
 }else db.prefs.mode='Mesh'
 status();attachments()
 if(show){
   openTab(kind);mobile(false)
   toast((kind==='code'&&item.unfinished?'Type “continue” to finish ':'Resumed ')+item.name)
   $('prompt').focus()
 }
 return true
}
click('memory',memoryPanel)
click('resumeLast',()=>resumeWork())
function localRequest(raw){
 const cmd=memoryCommand(raw)
 if(!cmd)return false
 if(cmd.op==='show'){memoryPanel();$('prompt').value='';promptMeter();return true}
 try{
   const note=changeNote(db,cmd)
   $('prompt').value='';promptMeter()
   save(cmd.op==='forget')
   toast(note)
 }catch(e){toast(friendly(e))}
 return true
}
function resumeChat(){
 const index=db.chats.findIndex((c,i)=>i>0&&c.messages.length)
 if(index<0)return toast('There is no earlier chat in this project.')
 switchChat(index);toast('Resumed '+chat().title)
}


function switchChat(i){
 if(busy){toast('Stop the current reply first.');return}
 if(i<0){if(chat().messages.length)db.chats.unshift(newChat())}
 else db.chats.unshift(...db.chats.splice(i,1))
 close();usingArt='';attached.clear();selections.clear();$('prompt').value='';promptMeter();attachments();render();save();mobile(false)
}
click('fresh',()=>switchChat(-1))
click('history',()=>{
 modal('Chat history',db.chats.map((c,i)=>menu(i,'message-square',c.title,c.messages.length+' messages')).join(''))
 $$('[data-act]').forEach(b=>b.onclick=()=>switchChat(+b.dataset.act))
})
function scroll(){const feed=$('feed');feed.scrollTop=feed.scrollHeight}
function bubble(m){
 const el=document.createElement('article')
 el.className='bubble '+m.role
 if(m.role==='user')el.append(intro(m.content))
 else{
   el.innerHTML='<div class="who"><img src="mark.svg" alt="">KodeAI<small>'+esc(m.label||'')+'</small></div>'
   const text=document.createElement('div');text.className='answer';text.textContent=m.content;el.append(text)
   if(Array.isArray(m.sources)){
    const list=document.createElement('details');list.innerHTML='<summary>'+(m.sources.length?m.sources.length+' web references':'No live references found')+'</summary>'
    for(const r of m.sources)if(/^https:\/\//.test(r.url)){const a=document.createElement('a');a.href=r.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=r.name;const sn=document.createElement('small');sn.textContent=r.snippet;list.append(a,sn)}
    el.append(list)
   }
   const card=(name,open,download)=>{
    const row=document.createElement('div');row.className='filecard'
    row.innerHTML='<button>'+icon('file-code-2')+'<span class="clip">'+esc(name)+'</span></button><button title="Download file" aria-label="Download '+esc(name)+'">'+icon('download')+'Save</button>'
    row.firstChild.onclick=open;row.lastChild.onclick=download;el.append(row)
   }
   if(!m.files?.length&&!m.arts?.length&&/(?:\x60{3}(?:lua|roblox)|\n\s*(?:local\s+\w|function\s+\w|game:GetService|print\())/i.test(m.content)){
    const recovered=parseScripts(m.content)
    if(recovered.length){
      text.textContent='Earlier reply · recovered Luau. Check it before use.'
      for(const f of recovered)card(f.name,()=>{const item=add(f);openTab('code');test(item)},()=>saveAs(f.source,clean(f.name)))
      const details=document.createElement('details')
      details.innerHTML='<summary>Original response</summary>'
      details.ontoggle=()=>{if(details.open){let raw=document.createElement('pre');raw.textContent=m.content;details.append(raw)}else details.querySelector('pre')?.remove()}
      el.append(details)
    }
   }
   for(const aid of Array.isArray(m.arts)?m.arts:[]){let a=db.artifacts.find(a=>a.id===aid);if(a)card(a.name,()=>{db.artId=aid;openTab('art')},()=>downloadArt(a))}
   for(const fid of m.files||[]){
     const f=db.files.find(x=>x.id===fid);if(!f)continue
     card(f.name,()=>{db.current=f.id;openTab('code')},()=>saveAs(f.source,clean(f.name)))
   }
   if(m.group&&Array.isArray(m.files))groupButtons(el,m)
   if(m.mesh||m.action){
     const b=document.createElement('button')
     b.innerHTML=m.mesh?icon('box')+'Open mesh lab':icon('cpu')+'Set up AI'
     b.onclick=m.mesh?()=>openTab('mesh'):setup;el.append(b)
   }
 }
 $('messages').append(el);return el
}
function render(){
 $('messages').replaceChildren();$('welcome').hidden=!!chat().messages.length
 chat().messages.forEach(bubble);scroll()
}
function addMessage(m){
 if(!chat().messages.length)chat().title=m.content.slice(0,61)
 chat().messages.push(m);$('welcome').hidden=true;bubble(m);scroll();save()
}
function setBusy(value){
 busy=value
 $('send').innerHTML=icon(value?'square':'arrow-up')
 $('send').setAttribute('aria-label',value?'Stop':'Send')
 for(const name of ['mode','tuner','web','settings','fresh','history','project','memory','resumeLast','tools','attach','ai'])$(name).disabled=value
}
async function send(){
 if(busy){stop?.abort();return}
 const raw=$('prompt').value;if(!raw.trim())return
 if(localRequest(raw))return
 const resume=resumeCommand(raw)
 let finishing
 if(resume){
   const list=db.files.filter(f=>attached.has(f.id))
   const target=list.length===1?{kind:'code',item:list[0]}:resumeItem(db)
   if(!target||/^(?:resume|continue|pick up)(?: (?:our|the|my|last|previous))* (?:chat|conversation)[.!?]*$/i.test(raw.trim())){
     $('prompt').value='';promptMeter();resumeChat();return
   }
   if(!resume.request&&target.kind==='code'&&target.item.unfinished){
     finishing=target.item
     resumeWork(target,false)
   }else if(!resume.request){
     $('prompt').value='';promptMeter();resumeWork(target);return
   }else resumeWork(target,false)
 }
 const requestText=resume?.request||raw
 const blocks=attached.size&&db.prefs.mode==='Code'?lineBlocks(requestText):undefined
 const grouped=attached.size&&db.prefs.mode==='Code'&&/^(?:[-*]\s+)?(?:in\s+)?[\x60"']?[\w .-]+\.luau?[\x60"']?\s*[:,]/i.test(requestText.trim())
 const started=performance.now(),input=blocks||grouped?{q:requestText}:unpack(requestText)
 const request=input.q,q=brief(request),p=db.prefs
 const notes=forModel(db,q)

 const prior=!input.doc&&!attached.size&&p.mode==='Code'?recentScript(q):null
 const docs=input.doc?[input.doc]:prior?[prior]:db.files.filter(f=>attached.has(f.id))
 const mode=docs.length&&p.mode==='Code'&&!/\b(?:convert|port|rewrite)\b.*\b(?:python|javascript|html)\b/i.test(q)?'Code':route(p.mode,q,docs.length>0),task=mode.toLowerCase(),t=effort()
 const history=chat().messages.slice(-t.pairs*2).map(m=>({role:m.role,content:historyText(m)}))
 let context=docs.map(f=>f.name+'\n'+f.source).join('\n')
 const currentArt=db.artifacts.find(a=>a.id===usingArt)
 if(mode==='Creation'&&currentArt)context+=currentArt.name+'\n'+currentArt.source
 const signal=(stop=new AbortController()).signal
 try{sessionStorage.setItem('kode-active',String(Date.now()))}catch{}
 setBusy(true);$('prompt').value='';$('prompt').style.height=''
 promptMeter();addMessage({role:'user',content:raw})
 const live=bubble({role:'assistant',label:mode,content:'Preparing…'})
 scroll()
 let sources,label=model().label+' · '+mode
 const answer=live.querySelector('.answer')
 let draft='',quickSave,lastCheckpoint=0
 if(mode==='Code'){
  quickSave=document.createElement('button');quickSave.hidden=true
  quickSave.innerHTML=icon('download')+'Save unfinished draft'
  quickSave.onclick=()=>{
    const files=parseScripts(draft,q)
    if(files.length===1)saveAs(files[0].source,'Draft-'+clean(files[0].name))
    else if(files.length>1)saveAs(pack(files.map((f,i)=>({...f,name:(i+1)+'-'+f.name}))),'Draft.zip')
    else saveAs(draft,'Draft.txt')
  }
  live.append(quickSave)
 }
 const update=s=>{answer.textContent=s}
 let lastTick=-1e5
 let firstWord=0,firstCount=0,firstStage='',writingSpeed=0
 const counter=(n,stage)=>{
   const now=performance.now()
   if(now-lastTick<285)return
   lastTick=now
   if(n&&(!firstWord||n<firstCount||firstStage!==stage)){firstWord=now;firstCount=n;firstStage=stage}
   const writing=firstWord?(now-firstWord)/1000:0
   const sec=(now-started)/1000
   const rate=writing>=1?(n-firstCount)/writing:0
   if(rate>0)writingSpeed=rate
   update(stage+' · '+qty(n)+' characters · '+Math.floor(sec)+'s'+(rate>0?' · '+rate.toFixed(1)+' chars/s':'')+(writing>3&&rate>0?' · 6K at this rate ≈ '+timeLabel(6000000/rate):''))
 }
 const respond=(content,extra={})=>{delete db.partialWork;live.remove();addMessage({role:'assistant',content,label,sources,...extra})}
 const show=t=>{if(!db.closed&&$('bench').getClientRects().length)openTab(t,false)}
 const meshReply=(m,what)=>{
   setupView();changeMesh(m);show('mesh')
   respond(what+' · '+meshCount.tri.toLocaleString('en-US')+' triangles. Use Undo to compare.',{mesh:true})
 }
 try{
  if(finishing){
    label=model().label+' · Continue'
    await ready(update,signal)
    const text=finishing.source,original=focus(finishing.request||'',480)
    const last=text.split('\n').at(-1)
    const split=!!last.trim()&&/(?:[=+\-*/^%.:,({\[]|\b(?:and|or|not))$/.test(last.trim())
    const kept=split?text.slice(0,text.length-last.length):text
    const prefix=(text.length>2200?text.slice(0,360)+'\n-- [middle omitted]\n':'')+kept.slice(-1750)
    const prompt='Complete the unfinished Roblox Luau script. Output only new lines after the provided prefix, in one lua fence. Never repeat the prefix. Finish the current block and remaining work.\nOriginal request: '+original+(split?'\nComplete the last partial line starting with: '+last.slice(0,320):'')
    const r=await ai.generate({task:'continue',prompt,notes,t,context:prefix,history:[],signal,update:s=>{draft=s;counter(s.length,'Continuing script')}})
    signal.throwIfAborted()
    const block=r.text.match(/(?:\x60{3}|~{3})[^\n]*\n([\s\S]*?)(?:\x60{3}|~{3}|$)/)
    const addition=block?.[1]||parseScripts(r.text)[0]?.source
    if(!addition?.trim())throw Error('No complete continuation was returned. Your draft is unchanged.')
    const replacement=addition.trimEnd()
    const repeats=last.trim().length>3&&replacement.trimStart().startsWith(last.trim())
    let source=appendDraft(repeats?text.slice(0,text.length-last.length):kept,replacement)
    const name=finishing.name.replace(/^Draft-/i,'')
    let result=await check({name,source,deep:true,request:original})
    if(!result.ok&&last.trim()&&!repeats){
      // Some models finish the last token while others replace the entire line.
      const alternative=split?text+replacement:text.slice(0,text.length-last.length)+replacement
      const checkAlt=await check({name,source:alternative,deep:true,request:original})
      if(checkAlt.ok&&(split||replacement.trimStart().startsWith(last.trim().split(/\s+/)[0]))){
        source=alternative;result=checkAlt
      }
    }
    signal.throwIfAborted()
    const unfinished=!result.ok||r.truncated
    const f=add({name:(unfinished?'Draft-':'')+name,source,result,request:original,unfinished})
    attached.clear();selections.clear();attachments();show('code');results()
    respond((unfinished?'Continuation saved as a draft. Open Checks.':'Continued · syntax passed.')+' Original kept. '+qty(source.length)+' characters.',{files:[f.id]})
    return
  }

  if(mode==='Code'&&docs.length&&(grouped||editIntent(q)||docs.some(f=>selections.has(f.id)))){
    const named=grouped?namedTasks(docs,request):null
    const one=docs.filter(f=>request.toLowerCase().includes(f.name.toLowerCase()))
    const targets=named?named.map(j=>j.doc):one.length?one:docs
    const complete=async (doc,r,how)=>{
      signal.throwIfAborted();update('Compiling all '+qty(r.source.length)+' characters…')
      const result=await keepRevision(doc,r,q,signal)
      if(result.draft){respond(result.message,{arts:[result.draft]});return}
      const f=result.item
      attached.clear();selections.clear();attachments();show('code')
      results()
      respond(how+' · '+timeLabel(performance.now()-started)+'\n'+result.message,{files:[f.id]})
    }
    const large=targets.some(f=>f.source.length>4900)
    if(named||targets.length>1){
      const jobs=planGroup(targets,request,named,attachmentRange)
      const runs=jobs.some(j=>j.parts?.some(p=>p.text===undefined))
      const generate=async({prompt,context,step})=>{
        await ready(update,signal);signal.throwIfAborted()
        update('Updating '+step)
        return ai.generate({task:'patch',prompt,context,notes,history:[],signal,t,update:s=>counter(s.length,step)})
      }
      const pending=await buildGroup(jobs,{check,signal,generate,progress:update})
      // The editor can remain open during inference. Never commit a stale snapshot.
      signal.throwIfAborted()
      if(jobs.some(({doc})=>!db.files.some(f=>f.id===doc.id&&f.source===doc.source&&f.name===doc.name)))
        throw Error('A source changed while the update ran. Your changes are safe. Send again with the latest versions.')
      const saved=pending.map(f=>add(f))
      db.current=saved[0].id
      attached.clear();selections.clear();attachments()
      results();show('code')
      const total=saved.reduce((n,f)=>n+f.source.length,0)
      const warnings=saved.reduce((n,f)=>n+f.result.warnings.length,0)
      const summary=saved.map(f=>f.originalName+(f.changeLines?.length>1?' · original lines '+f.changeLines.map(qty).join(', '):' · line '+qty(f.changeLine))).join('\n')
      label=(runs?model().label+' · ':'')+'Game update'
      respond(saved.length+' script'+(saved.length===1?'':'s')+' updated · '+qty(total)+' characters · '+timeLabel(performance.now()-started)+'\n'+summary+'\nSyntax passed. Originals kept.'+(warnings?' '+warnings+' review notes in Checks.':''),{files:saved.map(f=>f.id),group:true})
      return
    }

    if(targets.length===1){
      const doc={...targets[0]},range=attachmentRange(doc)
      if(blocks&&range)throw Error('Line numbers refer to the full file. Clear the line selection and attach the whole script.')
      const direct=blocks?applyBlocks(doc.source,blocks):fastEdit(doc.source,request,range)
      if(direct){label='Quick edit';await complete(doc,direct,'Exact change');return}
      if(large||range||/\blines? \d+/.test(q)||doc.source.length>1600&&/\bfunction\b/.test(q)){
        const section=target(doc.source,q,range)
        if(!section)throw Error('I couldn’t identify the target. Name a function, give a line range, or select lines in Luau and tap Use in chat.')
        const old=doc.source.slice(section.start,section.end),line=lineNo(doc.source,section.start),end=lineNo(doc.source,section.end)
        if(old.length>3100||!old.trim())throw Error('Select a smaller, nonempty block for the AI edit. Quick edit can replace a longer block directly.')
        const action=focus(request,930,old.slice(0,185))
        const region=line===end?'line '+line:'lines '+line+'–'+end
        const regionContext=editContext(doc.source,section,q)
        await ready(update,signal);signal.throwIfAborted()
        update('Editing '+region+' · preserving the rest…')
        const out=await ai.generate({task:'patch',prompt:action+'\nSection to replace:\n'+old+'\nReturn only the replacement in one lua block.',notes,t,context:regionContext,history:[],signal,update:s=>{draft=s;counter(s.length,'Editing '+region)}})
        signal.throwIfAborted()
        const parts=parseScripts(out.text)
        if(out.truncated||parts.length!==1){
          const a=addArt({name:'Section-Draft.txt',source:out.text})
          respond('The model did not return one complete section. Original kept. Review this draft.',{arts:[a.id]});return
        }
        const replacement=parts[0].source
        if(old.length>300&&replacement.length<old.length*.32&&!/\b(remove|delete|simplify|shorten|reduce)\b/i.test(q)){
          const a=addArt({name:'Section-Draft.txt',source:replacement})
          respond('The replacement omitted most of the target. I kept your original and saved the proposed section.',{arts:[a.id]});return
        }
        const edit=stitch(doc.source,section,replacement,q)
        label=model().label+' · Focused edit'
        await complete(doc,edit,'Revised '+region+(request.length>action.length?' with selected prompt excerpts':''));return
      }
    }
  }

  if(mode==='Chat'||mode==='Learn'){
    const result=calculate(q)
    if(result!==undefined){label='Calculator';respond(String(result));return}
  }
  if(mode==='Mesh'){
   if(q.startsWith('[[')){
     let rows
     try{rows=JSON.parse(request)}catch{throw Error('The shape data is incomplete. Check the quotes and closing brackets. The mesh is unchanged.')}
     label='Geometry data';meshReply(custom(rows),'Built the supplied geometry');return
   }
   setupView()
   const op=edit(q,view.parts())
   if(op){label='Sculpt tools';meshReply({...db.mesh,edits:[...(db.mesh.edits||[]),op]},'Updated '+op.part+' · '+op.tool+' '+op.value);return}
  }
  const asset=mode==='Creation'&&!/game|script|site|html/i.test(q)&&(/\btexture\b/i.test(q)?'texture':/sfx|sound effect|\.wav/i.test(q)?'fx':'')
  const allowWeb=p.web&&(!input.doc||mode==='Learn')&&(request.length<3000||mode==='Learn')
  const web=allowWeb?search(q.slice(0,420),mode,t.depth,signal):Promise.resolve(undefined)
  if(asset){
    sources=await web;signal.throwIfAborted()
    const f=addArt(makeAsset(q,asset));label='Procedural asset';show('art');respond('Created locally.',{arts:[f.id]});return
  }
  if(mode==='Learn'&&p.web){
   update('Checking public sources…');sources=await web;signal.throwIfAborted()
   if(!sources.length){label='Reference check';respond('I couldn’t verify this online. Try a shorter topic or turn Web off for an unverified answer.');return}
  }
  await ready(update,signal)
  sources=await web
  signal.throwIfAborted()
  const snippets=sources?.slice(0,t.depth).map((s,i)=>'['+(i+1)+'] '+s.name+' · '+s.snippet.slice(0,340)).join('\n')||''
  const kind=/python|\.py\b/i.test(q)||currentArt?.name.endsWith('.py')?'python':/web|html|game|playable/i.test(q)?'html':'txt'
  const goal=kind==='python'?'Return only a fenced python block with complete Python code using built-ins and math.'+(/game|graphical/i.test(q)?' Define frame(x,y,pressed,dt) returning a list of ["circle",x,y,radius,0,"#rrggbb"], ["rect",x,y,width,height,"#rrggbb"] or ["text",x,y,string,fontSize,"#rrggbb"] for a 480x300 canvas. No imports beyond math, random. No pygame.':''):kind==='html'?'Return only a complete single fenced HTML document with inline CSS and JavaScript. No external libraries. Include touch and keyboard controls. For games use Canvas, score, goal, restart and sound effects after interaction.':'Give the requested complete file in a fenced code block. Include a language and filename.'
  const instruction=mode==='Creation'?goal:mode==='Learn'?(p.web?'Teach using only the supplied excerpts, citing [1] etc. State if the evidence is insufficient.':'Teach clearly. Explain uncertainty. No live lookup available.'):'Chat naturally and directly. Use relevant evidence if provided.'
  const generate=(opts={})=>ai.generate({task,prompt:request,notes,t,instruction:mode==='Code'?guide(q,t.deep&&(q.length>250||/system|multiple|detailed|architecture/i.test(q))):instruction,context,history:mode==='Mesh'||mode==='Creation'?[]:history,signal,sources:snippets,update:s=>{if(quickSave){draft=s
      if(mode==='Code'&&s.length>70&&performance.now()-lastCheckpoint>5000){
       lastCheckpoint=performance.now()
       const partial=parseScripts(s,q).at(-1)
       if(partial){db.partialWork={source:partial.source,request:q};save()}
      }
      if(s.length>=36&&quickSave.hidden)quickSave.hidden=false}counter(s.length,mode==='Mesh'?'Designing geometry':mode==='Code'?'Writing Luau':mode==='Creation'?'Writing files':'Composing reply')},...opts})
  update('Starting '+mode+' · '+ai.backend+'…')
  let result=await generate()
  if(result.packed)label+=' · selected excerpts'
  signal.throwIfAborted()
  if(mode==='Mesh'){
    const parsed=meshPlan(result.text),m=design(q,parsed.rows,t.detail)
    meshReply(m,(parsed.partial?'Recovered the complete parts of ':'Built ')+m.title+(m.panels?' with '+m.panels.n+' planks per face':''));return
  }
  if(mode==='Creation'){
    let r=await inspect(result.text,kind)
    for(let i=0;i<t.repairs&&r.errors.length;i++){
     update('Repairing file · pass '+(i+1))
     try{
      const fixed=await generate({history:[],sources:'',context:'',prompt:q+'\nFix these errors in the previous draft using '+kind+': '+r.errors.join(' ').slice(0,400)+'\n'+result.text.slice(0,4700)})
      const revised=await inspect(fixed.text,kind)
      if(revised.errors.length<=r.errors.length){r=revised;result=fixed}
     }catch{signal.throwIfAborted();break}
    }
    signal.throwIfAborted()
    if(/game|playable/i.test(q)&&!/silent|no sound|no audio/i.test(q)&&!db.artifacts.some(a=>/\.wav$/.test(a.name))&&!/AudioContext/.test(result.text))r.items.push(makeAsset('pickup','fx'))
    const files=r.items.map(addArt)
    if(!files.length){respond('No file was returned. Try a shorter request.');return}
    usingArt='';db.artId=files[0].id;show('art')
    respond((r.errors.length?'Draft needs a fix. '+r.errors.join(' ').slice(0,380):'Saved to Artifacts. Review the source before running it.')+(result.truncated?' Output cut short.':'')+(files.some(f=>f.binary)?' Sound supplied separately.':''),{arts:files.map(a=>a.id)})
    return
  }
  let drafts=mode==='Code'||/\x60{3}(?:lua|roblox)/i.test(result.text)?parseScripts(result.text,q):[]
  if(mode!=='Code'&&!drafts.length){
   const msg=plainAnswer(result.text)
   let arts=[]
   if(result.text.includes('\x60\x60\x60')){
    let r=await inspect(result.text,'txt')
    arts=r.items.map(a=>addArt(a).id)
   }
   respond((mode==='Learn'&&!p.web?'Offline · unverified\n\n':'')+(msg||'Saved to Artifacts.')+(result.truncated?'\n\nResponse cut short.':''),{arts});return
  }
  if(!drafts.length&&t.repairs){
   update('Requesting complete Luau source…')
   try{
    const redo=await generate({task:'code',prompt:q+'\nOnly give complete runnable Roblox Luau code. Start with a lua fence.',history:[],sources:''})
    drafts=parseScripts(redo.text,q)
    if(drafts.length)result=redo
   }catch{signal.throwIfAborted()}
  }
  if(!drafts.length){
   const f=addArt({name:'Response.txt',source:result.text})
   respond('No valid Luau block detected. I kept the full response as a text file.',{arts:[f.id]});return
  }
  const files=[],summary=[]
  for(const f of drafts){
    signal.throwIfAborted();update('Compiling '+f.name+'…')
    f.request=q;f.deep=t.deep
    let r=await check(f),reviewed=false
    const improved=correct(f.source,q,r)
    if(improved!==f.source){
      const v=await check({...f,source:improved})
      if(v.ok&&(!r.ok||v.warnings.length<r.warnings.length)){f.source=improved;r=v;reviewed=true}
    }
    for(let i=0;i<Math.max(t.repairs,+t.review);i++){
      // Run deep checks on the full script. Only pay for a repair with a concrete finding.
      if(r.ok&&!r.warnings.some(s=>/Unknown Roblox|Request review|duplicate|event assignment|LocalPlayer needs|server-only/.test(s)))break
      if(result.truncated||f.source.length>4800)break
      update('Reviewing '+f.name+' · pass '+(i+1))
      try{
       const out=await generate({task:'code',prompt:'Return ONE corrected complete script. Preserve behavior and review edge cases. Original request: '+q+'\nCompiler and review: '+r.message+' '+r.warnings.join(' '),history:[],sources:'',context:f.source})
       const candidate=parseScripts(out.text,q)[0]
       if(candidate&&!out.truncated&&candidate.source.length>=f.source.length*.45){
        const v=await check({...f,source:candidate.source})
        if(v.ok&&(!r.ok||v.warnings.length<r.warnings.length)){f.source=candidate.source;r=v;reviewed=true}
        else break
       }
      }catch{signal.throwIfAborted();break}
    }
    signal.throwIfAborted()
    f.unfinished=result.truncated&&f===drafts.at(-1)&&!reviewed
    if((!r.ok||f.unfinished)&&!/^Draft-/i.test(f.name))f.name='Draft-'+f.name
    const stored=add({...f,result:r});files.push(stored.id)
    summary.push((r.ok?'Syntax passed':'Syntax error')+(reviewed?' · reviewed':'')+(r.warnings.length?' · '+r.warnings.length+' warnings':''))
  }
  db.current=files[0];db.lastWork={kind:'code',id:db.current};attached.clear();attachments();show('code')
  const counts=files.length+' Luau file'+(files.length>1?'s':'')
  const note=files.length===1?summary[0]+' · '+qty(drafts[0].source.length)+' characters':counts+' · '+summary.filter(s=>s.includes('passed')).length+' compiled'
  respond(note+' · '+timeLabel(performance.now()-started)+(writingSpeed?' · '+writingSpeed.toFixed(1)+' chars/s while writing':'')+'. '+(drafts.some(f=>f.unfinished)?'Output cut short. Last file saved as a draft.':summary.some(s=>/error/.test(s))?'Saved unfinished code as a draft. Open Checks for details.':summary.some(s=>/warnings/.test(s))?'Open Checks for details.':'Test gameplay in Studio.'),{files})
 }catch(e){
   if((signal.aborted||parseError(e)||/worker|interrupted|memory/i.test(e.message))&&draft.trim()){
    const reason=signal.aborted?'Stopped.':'Generation interrupted.'
    const drafts=parseScripts(draft,q)
    if(drafts.length)respond(reason+' Kept unfinished code. Type “continue” to finish the draft.',{files:drafts.map(f=>add({...f,request:q,unfinished:true,name:'Draft-'+f.name}).id)})
    else respond(reason+' Kept the partial response.',{arts:[addArt({name:'Draft.txt',source:draft}).id]})
   }else respond(signal.aborted?'Stopped.':friendly(e)+($('saved').textContent==='Backup needed'?' Export a backup before closing.':''))
  if(!$('prompt').value&&!signal.aborted&&!draft.trim()){$('prompt').value=raw;promptMeter()}
 }finally{
   try{sessionStorage.removeItem('kode-active')}catch{}
   delete db.partialWork
   stop=null;setBusy(false);save()
 }
}

click('send',()=>send())
$('prompt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&(!navigator.maxTouchPoints||e.ctrlKey||e.metaKey)){e.preventDefault();if(!busy)send()}}
$('prompt').oninput=promptMeter
// Bulk insertion avoids browser editing work for each pasted newline.
function insertBlock(e,text){
 if(!e.cancelable||!text||text.length<3500||e.isComposing)return
 const el=e.currentTarget
 e.preventDefault()
 el.setRangeText(text,el.selectionStart,el.selectionEnd,'end')
 el.dispatchEvent(new Event('input',{bubbles:true}))
}
for(const id of ['prompt','source','asrc']){
 $(id).addEventListener('paste',e=>insertBlock(e,e.clipboardData?.getData('text/plain')))
 $(id).addEventListener('beforeinput',e=>{if(e.inputType==='insertText'||e.inputType==='insertFromPaste')insertBlock(e,e.data)})
}
$$('[data-demo]').forEach(b=>b.onclick=()=>{
 const mode=b.dataset.demo
 db.prefs.mode=mode;status()
 $('prompt').value=({Code:'Write a Luau script to slide Door1 up 12 studs over 2 seconds with TweenService and a ProximityPrompt.',Mesh:'Make a wooden crate with 7 oak planks per face and cross braces.',Creation:'Create a playable HTML game where I tap moving fireflies to score points. Add a timer and restart button.'})[mode]
 $('prompt').oninput({target:$('prompt')});$('prompt').focus()
})
function sculptSetup(){
 view.listen(()=>{
   if($('sculptBar').hidden)return
   return {tool:$('brushType').value,part:$('target').value,radius:+$('radius').value/100,power:+$('power').value/100,mirror:$('mirror').checked,stamps:[]}
 },op=>{changeMesh({...db.mesh,edits:[...(db.mesh.edits||[]),op]},true)})
}
click('brush',()=>{
 $('sculptBar').hidden=!$('sculptBar').hidden
 $('brush').classList.toggle('active',!$('sculptBar').hidden)
 document.querySelector('.guide').textContent=$('sculptBar').hidden?'Drag to rotate · Pinch or scroll to zoom':'Drag to sculpt · Turn Sculpt off to rotate'
})
click('clay',()=>{changeMesh({...custom([['orb','#998677',0,0,0,2,2,2]]),clay:true,title:'Clay'});if($('sculptBar').hidden)$('brush').click()})
function start(){
 panel(!!db.closed);if(view)drawMesh()
 loadFile();attachments();status();render();results();mobile(false);openTab(db.tab,false)
}
start()
if(recoveryMessage||interrupted||safeMode)toast(recoveryMessage||(safeMode?'Opened with 3D closed and CPU only.':'An earlier request was interrupted. The 3D panel is closed.'))
try{sessionStorage.removeItem('kode-active')}catch{}
if('serviceWorker' in navigator){
 let touched=false
 for(const ev of ['input','pointerdown','keydown'])addEventListener(ev,()=>{touched=true},{once:true,capture:true})
 const accelerate=()=>{
  if(safeMode||interrupted||globalThis.crossOriginIsolated||!navigator.serviceWorker.controller||!isSecureContext||window.top!==window)return
  try{
   if(sessionStorage.getItem('kode-accel-3'))return
   if(touched||busy||$('prompt').value||dialog.open||attached.size){
    $('activateCpu').hidden=false;return
   }
   if($('saved').textContent.trim()!=='Saved locally')return
   sessionStorage.setItem('kode-accel-3','1')
   location.reload()
  }catch{}
 }
 click('activateCpu',()=>{if(busy||$('prompt').value||attached.size||dialog.open)return toast('Finish the current request first.');save();if($('saved').textContent==='Backup needed')return;location.reload()})
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(accelerate).catch(()=>toast('Offline setup failed. Reopen the hosted page online.'))
 navigator.serviceWorker.addEventListener('controllerchange',accelerate)
}
