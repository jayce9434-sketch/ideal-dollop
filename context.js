// Keep full source in the project. Pack relevant extracts into the model's actual token budget.
const ignore=new Set('how the this from that change make edit with file script please could can you about add update roblox luau what which give write and for are into your will line code local function named should need want make give just tell use its when where any my return keep new current working here text only exactly below above'.split(' '))
export function terms(s){
 const words=(s.toLowerCase().match(/[a-z_][\w.:-]*|\d{2,}/g)||[]).filter(w=>w.length>2&&!ignore.has(w))
 return [...new Set([...words,...words.flatMap(w=>w.split(/[.:-]+/).filter(x=>x.length>3&&!ignore.has(x)))])].slice(0,40)
}
function cut(s,i,j){
 if(i>0&&/[\uDC00-\uDFFF]/.test(s[i]))i++
 if(j<s.length&&/[\uDC00-\uDFFF]/.test(s[j]))j--
 return s.slice(i,j)
}
const directive=/\b(?:please|must|explicitly|instead|replace|rename|change|fix|requirement|important|do not|never|always|exactly|goal|only|question|task|constraint|instruction|preserve|remember|actually)\b/i
// Scan even the middle of a single long line, and keep both ends and high-scoring regions.
export function focus(s,limit,query='',source=false){
 if(s.length<=limit)return s
 if(limit<40)return cut(s,0,limit)
 const edge=Math.floor(limit*.18),len=Math.min(440,Math.max(60,Math.floor(limit/9)))
 const highlights=terms((query||s.slice(-480)+' '+s.slice(0,200)).slice(0,720))
 const pieces=[],seen=new Set()
 for(let start=0;start<s.length;start+=len){
   const end=Math.min(start+len,s.length),piece=cut(s,start,end)
   const extended=s.slice(Math.max(0,start-50),end+50).toLowerCase()
   let score=source?0:(directive.test(piece)?12:0)+(/\?$/.test(piece.trim())?4:0)
   for(const word of highlights)if(extended.includes(word))score+=word.length>6?10:5
   if(source&&/\bfunction\s+[\w.:]+/.test(piece))score+=2
   const key=piece.trim().replace(/\s+/g,' ')
   if(!seen.has(key)&&key){pieces.push({start,end,score});seen.add(key)}
 }
 const ranges=[[0,edge],[s.length-edge,s.length]]
 let free=limit-edge*2-14
 const add=(a,b)=>{
    if(ranges.some(([l,r])=>a<r&&b>l))return
    if(b-a+7<=free){ranges.push([a,b]);free-=b-a+7}
 }
 for(const p of pieces.sort((a,b)=>b.score-a.score)){
   if(!p.score||free<len)break
   add(p.start,p.end)
 }
 const count=Math.floor(free/(len+7))
 for(let i=1;i<=count;i++){
   let a=Math.floor((s.length-len)*i/(count+1))
   add(a,a+len)
 }
 return ranges.sort((a,b)=>a[0]-b[0]).map(([a,b])=>cut(s,a,b)).join('\n[…]\n')
}
export function unpack(raw){
 // A fenced or pasted Luau document can carry the request at either end.
 const fence=/(?:\x60{3}|~{3})(?:lua[u]?|rbxlua|roblox)?[ \t]*([A-Za-z0-9_.-]*\.luau?)?[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*(?:\x60{3}|~{3})/i.exec(raw)
 if(fence&&fence[2].length>0){
   const q=(raw.slice(0,fence.index)+'\n'+raw.slice(fence.index+fence[0].length)).trim()
   if(q&&!/(?:\x60{3}|~{3})/.test(q)&&(/\b(?:local|game|function|script|workspace|print)\b|--/.test(fence[2])||/lua/i.test(fence[0].slice(0,12)))){
    return {q,doc:{name:fence[1]||'Pasted.lua',source:fence[2]}}
   }
 }
 if(raw.length>900){
  const start=raw.search(/^(?:--|local[ \t]+\w|(?:export[ \t]+)?type[ \t]+\w+[ \t]*=|function[ \t]+\w|(?:game|workspace|script)[.:]|print\()/m)
  if(start>=0&&raw.length-start>500){
    const tail=raw.slice(Math.max(start,raw.length-2500))
    const suffix=start===0&&tail.match(/\n[ \t]*(?:\r?\n)?[ \t]*((?:(?:now|please|can you|could you|pls)[ ,]+)*(?:replace|rename|change|set|add|edit|fix|update|modify|make|please|remove|increase|decrease|explain|why|how|what|give|tell|i want|i need)[ \t]+[^\n]*(?:\n[^\n]+){0,4})\s*$/i)
    const offset=suffix?raw.length-tail.length+suffix.index:raw.length
    const q=(raw.slice(0,start)+'\n'+(suffix?.[1]||'')).trim()
    if(q&&offset>start)return {q,doc:{name:'Pasted.lua',source:raw.slice(start,offset)}}
  }
 }
 return {q:raw.trim()}
}
export function brief(s){return focus(s,2300)}
export function historyText(m){
 return focus(m.content,600)+(m.files?.length?'\n[Prior source available as a file]':'')
}
export function promptIndex(s){
 if(s.length<=1600)return s
 return focus(s,1600)
}

