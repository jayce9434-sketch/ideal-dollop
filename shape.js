import {colors,starter,placeParts} from './geometry.js'
const palette=q=>q.toLowerCase().match(new RegExp('#[a-f0-9]{6}\\b|\\b('+Object.keys(colors).join('|')+')\\b','g'))?.map(c=>colors[c]||c)||[]
const nums='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen'.split(' ')
export function design(q,plan,detail){
 let s=q.toLowerCase().replace(/\b[a-z]+\b/g,x=>nums.includes(x)?String(nums.indexOf(x)):x)
 const [tint,accent]=palette(q),labels=plan.map(a=>a[0].toLowerCase())
 if(/low.poly|simple/.test(s))detail=0
 if(/detailed|realistic|high.poly/.test(s))detail=2
 const subject=q.replace(/^.*?\b(?:build|sculpt|model|create|make|design|generate)\b\s*(me )?(a |an |the )?/i,'').split(/\b(?:with|using|and a|that|but|for)\b/i)[0].trim().slice(0,36)
 let m={...starter,kind:-1,organic:false,plan,detail,title:subject?subject[0].toUpperCase()+subject.slice(1):plan[0][0]}
 if(/\b(?:wood\w*|plank\w*|timber|oak|pine)\b/.test(s)&&/\b(crate|box|chest)\b/.test(s)){
  const dims=s.match(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)/)
  const prop=/wide|long/.test(s)?'wide':/tall/.test(s)?'tall':plan[0][4]
  const [w,h,d]=dims?dims.slice(1).map(Number):prop==='tall'?[2,3,2]:prop==='wide'?[3,1.8,2]:[2.4,2.2,2.2]
  const n=Number(s.match(/(\d+)\s*(?:oak |wooden |wood )?(?:plank|board|slat)/)?.[1]||[4,6,8][detail])
  if(n<2||n>16||Math.min(w,h,d)<.15||Math.max(w,h,d)>100)throw Error('Use 2–16 boards and positive dimensions from 0.15 to 100.')
  return {...m,title:'Wooden crate',material:'wood',color:tint||(/dark|walnut/.test(s)?'#89572d':'#d1985e'),accent:accent||'#9c633a',panels:{w,h,d,n,open:/\bopen\b|no lid/.test(s),braces:!/(?:no|without) (?:cross |diagonal )?brac/.test(s),cross:/cross|x.brace/.test(s)||labels.includes('cross brace'),nails:!/(?:no|without) (?:nails|screws)/.test(s)}}
 }
 if(/stag[ -]beetle|lucanid/.test(s)){
  const form={splay:/long legs/.test(s)?1.22:1,jaw:/long (?:mandible|horn|jaw)/.test(s)?1.28:/short (?:mandible|horn|jaw)/.test(s)?.72:plan.some(x=>/horn|mandible|jaw/i.test(x[0])&&x[4]==='large')?1.15:1,eye:/big eyes|large eyes|visible eyes/.test(s)?1.28:1,ribs:/smooth/.test(s)?3:Math.min(16,7+plan.length)}
  const spec={...starter,title:'Stag beetle',detail,form,plan,color:tint||starter.color,accent:accent||starter.accent}
  if(/(?:eyes|horns|mandibles|legs|antennae)/.test(s)&&tint){
    const op=edit('paint '+s.split(/with /).pop(),['All','Eyes','Horns','Legs','Antennae'],'All',true)
    if(op&&op.part!=='All'){spec.edits=[op];spec.color=accent?tint:starter.color;spec.accent=starter.accent}
  }
  return spec
 }
 const rows=placeParts(plan,s)
 if(rows.length<2)throw Error('The AI didn’t supply distinct features. Try specifying a body, shape and attachments.')
 return {...m,rows,names:rows.names,color:rows[0][1],accent:rows[1][1],material:/wood|timber|oak/.test(s)?'wood':/stone|rock/.test(s)?'stone':/metal|iron|steel/.test(s)?'metal':''}
}
export function edit(q,parts,target='All',force=false){
 let s=q.toLowerCase().replace(/mandibles?|jaws?|antlers?/g,'horns').replace(/\bwing covers?\b/,'carapace')
 if(!force&&/\b(new|create|generate|model a|make (?:me )?(?:a|an)|sculpt a)\b/.test(s))return
 let part=parts.find(k=>k!=='All'&&s.includes(k.toLowerCase().replace(/s$/,'')))||target
 const [color]=palette(q)
 const pct=Number(s.match(/(\d+(?:\.\d+)?)\s*%/)?.[1]||20)/100
 if(color&&/paint|change|tint|recolor|turn|make |^#/.test(s))return {part,tool:'paint',value:color}
 const tool=/longer|shorter|lengthen/.test(s)?'long':/taller|lower|higher/.test(s)?'tall':/wider|narrower|thinner/.test(s)?'wide':/bigger|larger|smaller|enlarge|shrink/.test(s)?'size':s.match(/\b(twist|bend|taper|ridges)\b/)?.[0]
 if(!tool)return
 const value=/twist|bend|taper|ridges/.test(tool)?Number(s.match(/-?\d+(?:\.\d+)?/)?.[0]||20):1+(/shorter|smaller|narrower|lower|thinner|shrink/.test(s)?-pct:pct)
 if(!Number.isFinite(value)||(!/twist|bend/.test(tool)&&value<=0)||Math.abs(value)>720)throw Error('Use a smaller change.')
 return {part,tool,value}
}
export function wooden({panels:{w,h,d,n,open,braces,cross,nails},color,accent},{box,link,set}){
 const t=Math.min(w,h,d)*.04,b=t*2.6
 set('Floor');box(accent,[0,t/2,0],[w,t,d])
 for(let j=0;j<2;j++)for(let s of [-1,1]){
  const [length,depth]=j?[d,w]:[w,d]
  const pt=(x,y,z)=>j?[s*z,y,x]:[x,y,s*z]
  const plank=(c,x,y,z,l,v,u,a=0)=>box(c,pt(x,y,z),[l,v,u],[0,j?-Math.PI/2:0,a])
  set(j?(s>0?'RightWall':'LeftWall'):s>0?'Front':'Back')
  for(let k=0;k<n;k++)plank(color,0,(k+.5)*h/n,(depth-t)/2,length-(j?0:2*t),h/n*.962,t)
  set('Frame')
  for(let i of [-1,1]){
   plank(accent,i*(length-b)/2,h/2,(depth+t)/2,b,h,t)
   for(const y of [b/2,h-b/2])if(nails)link('#49382c',pt(i*(length-b)/2,y,depth/2+t*.95),pt(i*(length-b)/2,y,depth/2+t*1.155),t*.43,t*.34,'metal',10)
  }
  for(const y of [b/2,h-b/2])plank(accent,0,y,(depth+t)/2,length-2*b,b,t)
  set('Braces')
  if(braces)for(let r of cross?[1,-1]:[s])plank(color,0,h/2,(depth+t)/2+r*.004,Math.hypot(h-2.5*b,length-2.5*b),b*.83,t*.91,r*Math.atan2(h-2.5*b,length-2.5*b))
 }
 if(!open){
  set('Lid')
  for(let i=0;i<n;i++)box(color,[0,h+t*.45,(i+.5)*d/n-d/2],[w,t,d/n*.964])
  for(let i of [-1,1])box(accent,[i*(w-b)/2,h+t*1.44,0],[b,t,d])
 }
}
