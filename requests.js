// Classify by target platform first. Game systems default to Studio.
export function route(mode,q,hasStudioFile=false){
 if(mode==='Learn')return mode
 const web=/\b(?:html5?|website|web ?app|browser game|javascript|typescript|css|node\.?js|react|canvas game|webpage|python|pygame|micropython|unity|godot|\.py)\b/i.test(q)
 const studio=/\b(?:roblox|luau?|local\s?script|serverscriptservice|replicatedstorage|leaderstats|humanoid|proximityprompt|tweenservice|remoteevent|module\s?script|rbxassetid|startergui|playergui|backpack|basepart|meshpart|screenGui|datastoreservice|workspace\.|roblox studio)\b/i.test(q)
 const deliver=/\b(?:make|give|create|write|build|design|code|script|add|fix|debug|implement|change|develop|generate|produce|modify|update|edit|program|turn|set up|need|want)\b/i.test(q)
 const question=/^(?:what|why|how (?:does|do|can|would)|explain|teach|tell me about|when|who|where|is |can i )/i.test(q.trim())
 const system=/\b(?:system|controller|gui|handler|npc|script|scripting|obby|respawn|sprint|teleport|ui|combat|inventory|checkpoint|damage|health bar|animation script|hitbox|cooldown|shop|tool|player|studs?|abilities|animation id|sound id)\b/i.test(q)
 const asset=/\b(?:3d|mesh|glb|sculpt|beetle|wooden crate|3d model|model of)\b/i.test(q)
 if(mode==='Chat'&&question&&!/give me|write (?:me |a )|make me|generate/i.test(q))return mode
 if(web&&(!studio||/website|html|browser game|in python|using python|javascript/i.test(q)))return 'Creation'
 if(asset&&!/\b(?:scripts?|scripted|code|luau?|meshpart|system|function)\b/i.test(q)&&(mode!=='Chat'||deliver))return 'Mesh'
 if((studio||hasStudioFile||system)&&(mode!=='Chat'||deliver||!question)&&!(mode==='Mesh'&&!studio&&!/system|script|code/i.test(q)))return 'Code'
 if(mode==='Code'&&/\b(?:texture|sfx|sound effect|\.wav|\.png|svg|json file|csv file)\b/i.test(q))return 'Creation'
 return mode
}
const fence=/(?:\x60{3,}|~{3,})([^\r\n]*)\r?\n([\s\S]*?)(?:(?:\x60{3,}|~{3,})|$)/g
const codeLine=/^\s*(?:--|local\s+\w|(?:export\s+)?type\s+\w+\s*=|function[\s(]|(?:task|game|workspace|script|Instance|Enum|Players|player|humanoid|TweenService|RunService|shared|_G)[.:]|\w+(?:[.:]\w+)+\s*[=(]|\w+\s*=(?!=)|(?:print|require|warn|assert|pairs|ipairs|wait|return|error|spawn|pcall)\s*[( ]|if\s+.+\s+then|(?:while|for)\s+.+\s+do|repeat\s*$|end\b)/m
export function parseScripts(text,q=''){
 const entries=[],seen=new Set()
 const namePattern=/([\w-]+(?:\.(?:server|client|module))?\.luau?)\b/i
 const push=(body,hint='')=>{
   const source=body.trim().replace(/^(?:lua[u]?|roblox|script|local\s?script|module\s?script|server\s?script)\s*:?\s*\n/i,'').trim()
   if(!source||seen.has(source))return
   seen.add(source)
   const comments=(source.match(/^(?:--[^\n]*\n)+/)||[''])[0]
   const heading=hint+' '+comments
   const name=heading.match(namePattern)?.[1]||source.split('\n',1)[0].match(/^--.*?([\w-]+(?:\.(?:client|server))?\.luau?)\b/i)?.[1]
   const suffix=/ModuleScript/i.test(heading)||/\nreturn \w+\s*$/.test(source)?'.lua':/local\s?script|starterplayer|startergui|client\b/i.test(heading)||/LocalPlayer|UserInputService|OnClientEvent|PlayerGui|RenderStepped|FireServer/.test(source)?'.client.lua':'.server.lua'
   const stem=q.replace(/[^a-zA-Z0-9_ ]/g,' ').split(/\s+/).filter(w=>w&&!/^(?:to|a|the|i|one|of|need|make|me|my|write|create|script|give|can|you|new|that|in|luau|roblox|for|build|an|please|it|this|with|and|do|is)$/i.test(w)).slice(0,4).map(w=>w[0].toUpperCase()+w.slice(1)).join('').slice(0,42)
   entries.push({name:name||(stem||'Script')+suffix,source})
 }
 for(const m of text.matchAll(fence)){
   const header=m[1].trim(),body=m[2]
   if(!/^(?:lua[u]?|rbx(?:lua)?|roblox|server(?:script)?|client|localscript|modulescript|script)\b/i.test(header)&&!namePattern.test(header)&&!codeLine.test(body))continue
   const prev=text.slice(0,m.index).trim().split('\n').pop()||''
   push(body,header+' '+prev.slice(-110))
 }
 if(!entries.length){
   let plain=text.replace(/(?:\x60{3,}|~{3,})[^\n]*/g,'').replace(/^\s*\d+\s*[|:]\s?/gm,'')
   const idx=plain.search(codeLine)
   if(idx>=0){
     let body=plain.slice(idx).trim().split(/\n\s*(?=(?:#{1,6} |\*\*|Explanation:|How to |To (?:test|use|install)|This (?:code|script|will|function)|Make sure |You can |Note:|In Roblox |Steps:))/i)[0]
     const blocks=body.split(/\n(?=--\s*(?:File:|[\w.-]+\.luau?\b|LocalScript\b|ServerScript\b|ModuleScript\b))/i)
     for(const b of blocks)if(codeLine.test(b.replace(/^--.*$/gm,''))||blocks.length===1)push(b,plain.slice(0,idx).trim().split('\n').pop())
   }
 }
 // The user can specify the role even when the model forgets the placement comment.
 // Keep separate client/server outputs independent.
 if(entries.length===1&&q){
   const roles=[
     [/\b(?:local\s*script|client\s*script)\b|\.client\.luau?\b/i,'.client.lua'],
     [/\bserver\s*script\b|\.server\.luau?\b/i,'.server.lua'],
     [/\bmodule\s*script\b/i,'.lua']
   ].filter(([pattern])=>pattern.test(q))
   if(roles.length===1){
     const named=q.match(/\b(?:named|called|save as|name it)\s+["'\x60]?([\w-]+(?:\.(?:server|client|module))?\.luau?)\b/i)
     const f=entries[0]
     f.name=named?.[1]||f.name.replace(/(?:\.(?:server|client|module))?\.luau?$/i,roles[0][1])
   }
 }
 return entries
}
export function progress(render){
 let at=-Infinity,prior=''
 return (length,verb='Writing files')=>{
   const now=performance.now()
   if(now-at<240)return
   const v=verb+' · '+length.toLocaleString('en-US')+' characters'
   if(v!==prior){render(v);prior=v}
   at=now
 }
}
export function plainAnswer(s){
 return s.replace(fence,'').trim()
}

import {parse} from './extras.js'
export function calculate(q){
 const input=q.trim().replace(/^(what is|what's|calculate|solve)\s+/i,'').replace(/[?=]$/,'').replace(/[x×]/gi,'*').replace(/÷/g,'/').replace(/\^/g,'**')
 if(input.length>220||!/^[\s()0-9+*/%.-]+$/.test(input))return
 const evalNode=x=>{
  if(x.type==='Literal'&&typeof x.value==='number')return x.value
  if(x.type==='UnaryExpression'&&['-','+'].includes(x.operator))return (x.operator==='-'?-1:1)*evalNode(x.argument)
  if(x.type!=='BinaryExpression')throw Error()
  const a=evalNode(x.left),b=evalNode(x.right)
  switch(x.operator){case '+':return a+b;case '-':return a-b;case '/':return a/b;case '*':return a*b;case '%':return a%b;case '**':return a**b}
 }
 try{const ast=parse(input,{ecmaVersion:'latest'});if(ast.body.length===1){let n=evalNode(ast.body[0].expression);if(Number.isFinite(n))return n}}catch{}
}
