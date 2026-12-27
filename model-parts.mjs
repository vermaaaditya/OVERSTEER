import {exportMesh} from 'sculta-3d'
import fs from 'node:fs'
const ring=(n,r)=>Array.from({length:n},(_,i)=>{
 const a=i*2*Math.PI/n
 return '('+(Math.cos(a)*r).toFixed(3)+','+(Math.sin(a)*r).toFixed(3)+',0)'
}).join(',')
// Stations are measured longitudinally in millimetres, nose to tail.
// All cross sections live in the lateral/height plane.
const loft=(stations,profile)=>'loft(['+stations.map(([z,...section])=>
 ' ('+z+',['+profile(...section).map(([x,y])=>'('+Math.round(x)+','+Math.round(y)+')').join(',')+'])').join(',\n')+'])'
function symmetry(points){
 return [...points,...points.slice(1,-1).reverse().map(([x,y])=>[-x,y])]
}
const chassis=loft([
 [-2132,775,300,789],[-2098,862,265,834],[-1980,962,233,882],
 [-1740,1008,233,924],[-1370,1015,233,966],[-1000,975,233,989],
 [-810,938,233,995],[0,930,233,1006],[614,949,233,1025],
 [996,997,239,1057],[1330,1029,243,1081],[1690,1023,257,1092],
 [1940,966,285,1071],[2070,921,317,1028],[2110,836,366,974]
],(w,b,h)=>symmetry([[0,b],[w-96,b+14],[w-33,b+51],[w-21,b+132],[w-17,h-295],[w,h-180],[w-10,h-114],[w-52,h-54],[w-133,h-25],[w-249,h-11],[0,h]]))
const canopy=loft([
 [-1152,807,920,1005,714],[-1060,855,916,1076,715],
 [-530,856,923,1418,692],[-355,852,927,1490,676],
 [-136,849,932,1510,673],[539,852,943,1502,677],
 [941,861,950,1471,694],[1092,868,950,1436,701],
 [1739,852,951,1149,752],[1819,841,956,1074,748]
],(w,b,h,r)=>symmetry([[0,b],[w-41,b+4],[w,b+35],[r+60,h-58],[r+19,h-15],[r-40,h-5],[0,h]]))
const bonnet=loft([
 [-2026,682,870],[-1817,709,916],[-1351,714,966],[-1096,709,989]
],(w,h)=>symmetry([[0,h-42],[w-10,h-44],[w,h-15],[w-54,h+13],[w-165,h+18],[w-229,h+8],[0,h+8]]))
const flare=loft([[902,491,460],[1020,480,436],[1067,450,421]],(r,ri)=>{
 const arc=(a,rad)=>[Math.cos(a)*rad,372+Math.sin(a)*rad]
 const profile=[[r,250]]
 for(let j=0;j<=18;j++)profile.push(arc(j*Math.PI/18,r))
 profile.push([-r,250],[-ri,250])
 for(let j=18;j>=0;j--)profile.push(arc(j*Math.PI/18,ri))
 profile.push([ri,250])
 return profile
})
const parts={
 'r4-chassis':'chassis = '+chassis+
  '\n | cut(cyl(421,2500,segs=40,axis=x),at=[(0,373,-1350),(0,373,1350)])'+
  '\n | cut(box(1360,580,910),at=(0,889,-1560))',
 'r4-canopy':'glass = '+canopy,
 'r4-bonnet':'bonnet = '+bonnet,
 'r4-arch':'flare = '+flare,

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