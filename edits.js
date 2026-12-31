import {terms} from './context.js'
const esc=s=>s.replace(/[.*+?^$\{}()|[\]\\]/g,'\\$&')
const quoted=s=>/^(['"\x60])[\s\S]*\1$/.test(s.trim())
const literal=s=>quoted(s)?s.trim().slice(1,-1):s.trim()
export const editIntent=q=>/\b(?:change|set|tweak|adjust|modify|edit|add|improve|optimize|fix|debug|repair|rename|update|rewrite|replace|refactor|remove|delete|insert|append|prepend|make|switch|increase|decrease|reduce|turn|implement|move|extend|correct|enable|disable)\b/i.test(q)&&!/^(?:how |why |explain |what |when |where |tell me |can i )/i.test(q)
const linesTo=(s,n)=>1+(s.slice(0,n).match(/\n/g)||[]).length
export function lineNo(source,index){return linesTo(source,index)}
export function rangeByLines(s,first,last=first){
 const a=s.split('\n')
 if(!Number.isInteger(first)||!Number.isInteger(last)||first<1||last<first||last>a.length)throw Error('Choose an existing line range from 1 to '+a.length+'.')
 const start=first===1?0:a.slice(0,first-1).join('\n').length+1
 let end=start+a.slice(first-1,last).join('\n').length
 if(s[end-1]==='\r')end--
 return {start,end}
}
export function chosenLines(s,a,b){
 const start=a?s.lastIndexOf('\n',a-1)+1:0
 let end=s.indexOf('\n',Math.max(a,b-1))
 if(end>0&&s[end-1]==='\r')end--
 return {start,end:end<0?s.length:end}
}
export function directReplace(source,find,replacement,all=false,range){
 if(!find)throw Error('Choose text to replace first.')
 const {start,end}=range||{start:0,end:source.length}
 const body=source.slice(start,end)
 const first=body.indexOf(find)
 if(first<0)throw Error('No exact match. The original file is unchanged.')
 const count=all?body.split(find).length-1:1
 if(source.length+count*(replacement.length-find.length)>1500000)throw Error('That would produce a file over 1.5 million characters.')
 const output=all?body.split(find).join(replacement):body.slice(0,first)+replacement+body.slice(first+find.length)
 return {source:source.slice(0,start)+output+source.slice(end),count,first:start+first}
}
// Work on Luau tokens. Leave quoted strings, long strings and comments intact.
function masked(s){
 const token=/--\[(=*)\[|--[^\n]*|\[(=*)\[|"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|\x60(?:\\[\s\S]|[^\x60\\])*\x60/g
 const chunks=[]
 let pos=0,m
 while((m=token.exec(s))){
   chunks.push(s.slice(pos,m.index))
   const eq=m[1]??m[2]
   if(eq!==undefined){
    const marker=']'+eq+']',i=s.indexOf(marker,token.lastIndex)
    token.lastIndex=i<0?s.length:i+marker.length
   }
   pos=token.lastIndex;chunks.push(s.slice(m.index,pos).replace(/[^\r\n]/g,' '))
 }
 return chunks.join('')+s.slice(pos)
}
function replaceMany(s,edits){
 let at=0,out=[]
 for(const e of edits){
   if(e.at<at)throw Error('Overlapping edits. Choose separate targets.')
   out.push(s.slice(at,e.at),e.text)
   at=e.at+e.len
 }
 out.push(s.slice(at))
 return {source:out.join(''),count:edits.length,first:edits[0]?.at}
}
function exactOne(s,instruction){
 const q=instruction.trim().replace(/^(?:(?:please|pls|can you|could you|now|just|in (?:this|the|my) (?:file|script))[ ,:]+)+/i,'')
  .replace(/(?:[ ,]+(?:throughout|everywhere|globally|in (?:the|this|my)(?: entire| whole)? (?:script|file|code)|and (?:leave|keep) (?:everything|the rest)(?: else)? (?:the same|unchanged|as is)|please))*(?:[.!?])?$/i,'')
 let m
 if((m=q.match(/^(?:replace|change|swap)\s+(?:(all|every)(?: occurrences?| instances?)?(?: of)?\s+)?(.+?)\s+(?:with|to|for|by|->)\s+(.+)$/i))&&(quoted(m[2])&&quoted(m[3])||/^(?:replace|swap)\b/i.test(q)&&/^[\w.:-]+$/.test(m[2])&&/^[\w.:-]+$/.test(m[3]))){
   const find=literal(m[2]),to=literal(m[3])
   if(!find)throw Error('The search text is empty.')
   if(!s.includes(find))throw Error('No match for “'+find.slice(0,70)+'”. The original is unchanged.')
   const all=!!m[1]||/everywhere|globally|throughout|all occurrences/i.test(instruction)
   if(!all&&s.indexOf(find)!==s.lastIndexOf(find))throw Error('More than one match. Say “replace all” or select the section to edit.')
   return directReplace(s,find,to,all)
 }
 if((m=q.match(/^rename\s+(?:the\s+)?(?:(?:variable|function|identifier|parameter)\s+)?[\x60"']?([a-zA-Z_]\w*)[\x60"']?\s+(?:to|as|->)\s+[\x60"']?([a-zA-Z_]\w*)[\x60"']?$/i))){
   const code=masked(s)
   if(new RegExp('\\b'+esc(m[2])+'\\b').test(code))throw Error('The new name is already in use. Choose a different name.')
   const edits=Array.from(code.matchAll(new RegExp('\\b'+esc(m[1])+'\\b','g')),x=>({at:x.index,len:x[0].length,text:m[2]}))
   if(!edits.length)throw Error('No matching identifier. Check the spelling and capitalization.')
   if(s.length+edits.length*(m[2].length-m[1].length)>1500000)throw Error('This rename produces too much text. Choose a shorter name.')
   return replaceMany(s,edits)
 }
 if((m=q.match(/^(?:change|set|update|increase|decrease|reduce|make|turn)\s+(?:the\s+)?(?:(?:value of|variable|constant|setting|local)\s+)?[\x60"']?([a-zA-Z_]\w*(?:\.\w+)*)[\x60"']?(?:\s+from\s+(-?\d+(?:\.\d+)?|true|false|nil))?\s*(?:(?:to|into|=|at)\s*)?(-?\d+(?:\.\d+)?|true|false|nil|"[^"\n]*"|'[^'\n]*')\s*(?:seconds?|secs?|studs?|s)?$/i))){
   const index=masked(s),edits=[]
   const varname=m[1],re=new RegExp('\\b'+esc(varname)+'(?:[ \\t]*:[ \\t]*[\\w.?]+)?[ \\t]*=(?!=)','gi')
   for(const hit of index.matchAll(re)){
     const off=hit.index+hit[0].length
     const old=s.slice(off).match(/^([ \t]*)(-?\d+(?:\.\d+)?|true|false|nil|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')(?=[ \t]*(?:--|[,;}\r\n]|$))/)
     if(!old||m[2]!==undefined&&old[2]!==m[2])continue
     const text=quoted(m[3])?m[3]:m[3].toLowerCase()
     edits.push({at:off+old[1].length,len:old[2].length,text,exact:hit[0].startsWith(varname)})
   }
   const matches=edits.some(e=>e.exact)?edits.filter(e=>e.exact):edits
   if(matches.length>1)throw Error('Multiple assignments to '+varname+'. Select the one to change, or specify its previous value.')
   if(matches.length)return replaceMany(s,matches)
   if(m[2]!==undefined)throw Error('I couldn’t match that assignment and its old value. The file is unchanged.')
 }
 if((m=q.match(/^(?:replace|change|set)\s+lines?\s+(\d+)(?:\s*(?:-|through|to)\s*(\d+))?\s+(?:with|to)\s+(.+)$/i))&&quoted(m[3])){
   const {start,end}=rangeByLines(s,+m[1],+(m[2]||m[1]))
   return replaceMany(s,[{at:start,len:end-start,text:literal(m[3])}])
 }
 return null
}
export function fastEdit(source,q,selection){
 if(q.length>8000||!editIntent(q))return
 const {start,end}=selection||{start:0,end:source.length}
 const tasks=q.split(/\s*(?:\r?\n|;|,? and(?: then)? )\s*(?=(?:please )?(?:rename|set|change|update|replace|swap|increase|decrease)\b)/i)
 if(tasks.length>24)return
 let body=source.slice(start,end),count=0,first=Infinity
 for(const task of tasks){
   const result=exactOne(body,task)
   if(!result)return
   first=Math.min(first,result.first);count+=result.count;body=result.source
 }
 return {source:source.slice(0,start)+body+source.slice(end),first:first+start,count}
}
// Locate the narrowest self-contained section for a model edit.
export function target(source,q,selection){
 if(selection)return selection
 const range=q.match(/\blines?\s+(\d+)(?:\s*(?:-|through|to)\s*(\d+))?\b/i)
 if(range)return rangeByLines(source,+range[1],+(range[2]||range[1]))
 if(source.length<1350)return {start:0,end:source.length}
 const keys=terms(q).filter(t=>t.length>2)
 const lines=source.split('\n'),offsets=[],freq=new Map()
 let off=0
 const hits=lines.map(line=>{
   offsets.push(off);off+=line.length+1
   const lower=line.toLowerCase()
   const found=keys.filter(k=>lower.includes(k))
   for(const k of found)freq.set(k,1+(freq.get(k)||0))
   return found
 })
 let best=0,at=-1
 hits.forEach((h,i)=>{
   const score=h.reduce((n,k)=>n+(k.length+4)/Math.sqrt(freq.get(k)),0)*(/\bfunction\b/.test(lines[i])?1.3:1)
   if(score>best){best=score;at=i}
 })
 if(at===-1)return
 // Take a short named function or event handler as a unit, including its closing end.
 const from=chosenLines(source,offsets[at],offsets[at]+lines[at].length)
 for(let i=at;i>=Math.max(0,at-95);i--){
   const fn=lines[i].match(/^([ \t]*)(?:(?:local\s+)?function\s+[\w.:]+|.*=\s*function\s*\(|.*:Connect\(\s*function)/)
   if(!fn)continue
   for(let j=i+1;j<Math.min(lines.length,i+120);j++){
    if(!lines[j].startsWith(fn[1])||!/^end\b[);,\s]*(?:--.*)?$/.test(lines[j].slice(fn[1].length)))continue
    if(j>=at&&offsets[j]-offsets[i]<3300)return {start:offsets[i],end:offsets[j]+lines[j].replace(/\r$/,'').length}
    break
   }
 }
 return from
}
export function stitch(source,section,replacement){
 const old=source.slice(section.start,section.end)
 if(!replacement.trim()||replacement.trim()===old.trim())throw Error('The model didn’t change the selected code. The original file is intact.')
 if(replacement.length>Math.max(3*old.length,3600))throw Error('The edit went beyond the selected section. Your original is intact.')
 const indent=old.match(/^[ \t]*/)[0]
 const eol=old.includes('\r\n')||source.includes('\r\n')?'\r\n':'\n'
 const patch=replacement.trim().split(/\r?\n/).map(line=>line?indent+line:'').join(eol)
 return replaceMany(source,[{at:section.start,len:section.end-section.start,text:patch}])
}
