import * as T from './graphics.js'
const V=(...args)=>new T.Vector3(...args)
export const groupName=m=>m.name.split('_')[0]
export const matches=(m,k)=>k==='All'||groupName(m)===k||groupName(m).replace(/^(Right|Left)/,'')===k
function finish(g){
 g.attributes.position.needsUpdate=true
 g.computeBoundingBox();g.computeBoundingSphere()
 g.computeVertexNormals()
 // Recombine smooth normals on coinciding triangle corners after nonuniform edits.
 const p=g.attributes.position,n=g.attributes.normal,points=new Map(),list=[]
 for(let i=0;i<n.count;i++){
   const k=V().fromBufferAttribute(p,i).toArray().map(x=>Math.round(x*1e5)).join(',')
   if(!points.has(k))points.set(k,V())
   list.push(points.get(k).add(V().fromBufferAttribute(n,i)))
 }
 for(const a of points.values())a.normalize()
 for(let i=0;i<n.count;i++)n.setXYZ(i,list[i].x,list[i].y,list[i].z)
 n.needsUpdate=true
}
function smooth(g){
 const p=g.attributes.position,vertices=new Map(),list=[]
 for(let i=0;i<p.count;i++){
  const v=V().fromBufferAttribute(p,i),k=v.toArray().map(x=>Math.round(x*1e5)).join(',')
  if(!vertices.has(k))vertices.set(k,{v,near:new Set()})
  list.push(vertices.get(k))
 }
 for(let i=0;i<list.length;i+=3)for(let j=0;j<3;j++){
   list[i+j].near.add(list[i+(j+1)%3]);list[i+j].near.add(list[i+(j+2)%3])
 }
 for(let item of vertices.values()){
  item.target=V();for(let a of item.near)item.target.add(a.v)
  item.target.divideScalar(item.near.size||1)
 }
 return list
}
export function stamp(group,op,hit,scale){
 const v=V(),n=V(...hit.n),center=V(...hit.p).multiplyScalar(scale),r=op.radius*scale
 for(let m of group.children){
   if(!matches(m,op.part))continue
   const g=m.geometry,p=g.attributes.position
   if(!g.boundingBox)g.computeBoundingBox()
   if(!op.mirror&&g.boundingBox.distanceToPoint(center)>r)continue
   const targets=op.tool==='Smooth'?smooth(g):null
   for(let i=0;i<p.count;i++){
     v.fromBufferAttribute(p,i)
     const flip=op.mirror&&v.x*center.x<0
     if(flip)v.x*=-1
     let d=v.distanceToSquared(center)/(r*r)
     if(d>=1)continue
     const f=(1-d)**2*op.power
     if(targets){let t=targets[i].target.clone();if(flip)t.x*=-1;v.lerp(t,f)}
     else if(op.tool==='Pinch')v.lerp(center,f*.34)
     else if(op.tool==='Flatten')v.addScaledVector(n,V().subVectors(center,v).dot(n)*f)
     else if(op.tool==='Grab')v.addScaledVector(n,f*scale)
     else v.addScaledVector(n,f*r*(op.tool==='Push'?-.34:.34))
     p.setXYZ(i,flip?-v.x:v.x,v.y,v.z)
   }
   p.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere()
 }
}
export function replay(group,spec){
 const changed=new Set()
 for(const e of spec.edits||[]){
  if(e.stamps){
   for(let hit of e.stamps)stamp(group,e,hit,spec.scale)
   for(let m of group.children)if(matches(m,e.part))changed.add(m.geometry)
   continue
  }
  const sets=new Map()
  for(const m of group.children){
   if(!matches(m,e.part))continue
   if(e.tool==='paint'){m.material.color.set(e.value);continue}
   let k=e.part==='All'?'All':groupName(m)
   if(!sets.has(k))sets.set(k,[])
   sets.get(k).push(m)
  }
  for(const [k,meshes] of sets){
   let bb=new T.Box3()
   for(const m of meshes){m.geometry.computeBoundingBox();bb.union(m.geometry.boundingBox)}
   let a=bb.getCenter(V()),size=bb.getSize(V()),f=e.value,v=V()
   if(/Horns/.test(k))a.z=bb.min.z
   if(/Legs/.test(k))a.y=bb.max.y
   if(k==='All')a.y=bb.min.y
   for(let m of meshes){
    const p=m.geometry.attributes.position
    for(let i=0;i<p.count;i++){
     v.fromBufferAttribute(p,i).sub(a)
     const t=(v.y+a.y-bb.min.y)/(size.y||1)
     if(e.tool==='long')v.z*=f
     if(e.tool==='tall')v.y*=f
     if(e.tool==='wide')v.x*=f
     if(e.tool==='size')v.multiplyScalar(f)
     if(e.tool==='twist')v.applyAxisAngle(V(0,1,0),t*f*Math.PI/180)
     if(e.tool==='bend')v.x+=size.y*t*t*Math.sin(f*Math.PI/180)
     if(e.tool==='ridges'||e.tool==='taper'){
       const b=e.tool==='taper'?Math.max(.04,1-f*.01*t):1+.064*Math.cos(t*f*2*Math.PI)
       v.x*=b;v.z*=b
     }
     v.add(a);p.setXYZ(i,v.x,v.y,v.z)
    }
    changed.add(m.geometry)
   }
  }
 }
 for(let g of changed)finish(g)
}
