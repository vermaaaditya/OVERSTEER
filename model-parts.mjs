import {exportMesh} from 'sculta-3d'
import fs from 'node:fs'
const ring=(n,r)=>Array.from({length:n},(_,i)=>{
 const a=i*2*Math.PI/n
 return '('+(Math.cos(a)*r).toFixed(3)+','+(Math.sin(a)*r).toFixed(3)+',0)'
}).join(',')
const parts={
 'snow-disc':`wheel = cyl(231, 22, segs=56)
 | cut(cyl(61, 44, segs=24))
 | cut(cyl(41, 44, segs=14), at=[${ring(10,159)}])
 | cut(cyl(11, 44, segs=8), at=[${ring(5,85)}])`,
 'wing-fin':`fin = loft([(-14,[(-248,-26),(-180,-95),(149,-122),(227,-66),(232,125),(-127,91)]),(14,[(-234,-21),(-174,-87),(141,-114),(220,-61),(225,116),(-120,82)])])
 | cut(cyl(19,60,segs=12),at=[(48,61,0),(101,66,0),(154,71,0)])`
}
fs.mkdirSync('models',{recursive:true})
for(const [key,pipe] of Object.entries(parts)){
 const model=new TextDecoder().decode(await exportMesh(pipe,'obj'))
 console.log(key,model.slice(0,185),model.match(/^f .*/m)?.[0])
 fs.writeFileSync('models/'+key+'.sculta',pipe)
 const v=[],idx=[]
 for(const l of model.split(/\r?\n/)){
  if(l.startsWith('v '))v.push(...l.trim().split(/\s+/).slice(1).map(Number))
  if(l.startsWith('f ')){
   const face=l.trim().split(/\s+/).slice(1).map(n=>Number(n.split('/')[0])-1)
   for(let j=2;j<face.length;j++)idx.push(face[0],face[j-1],face[j])
  }
 }
 if(!idx.length||idx.some(i=>i<0||i>=v.length/3))throw Error(key)
 console.log(idx.length/3, [0,1,2].map(i=>Math.max(...v.filter((_,j)=>j%3===i))))
 fs.writeFileSync('models/'+key+'.json',JSON.stringify({v,idx}))
}