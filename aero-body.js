import * as T from 'three'

// Station values are metres: distance, crown, roof half-span, belt half-span.
// Both editions share the same glass-to-roof radius and a rounded shoulder.
const hatch=[
 [-1.135,.986,.746,.81],[-1.04,1.06,.739,.844],[-.71,1.268,.699,.858],
 [-.43,1.403,.674,.859],[-.28,1.45,.657,.855],[-.19,1.466,.651,.854],
 [.04,1.489,.65,.853],[.37,1.49,.653,.855],[.48,1.484,.657,.858],
 [.70,1.465,.659,.865],[.86,1.438,.667,.875],[1.035,1.388,.679,.873],
 [1.32,1.286,.70,.871],[1.69,1.129,.743,.853],[1.843,1.049,.765,.833]]
const atlas=[
 [-1.115,.992,.749,.82],[-.945,1.132,.738,.876],[-.674,1.385,.726,.893],
 [-.41,1.587,.708,.898],[-.255,1.656,.693,.90],[-.14,1.684,.688,.902],
 [.08,1.711,.684,.905],[.35,1.716,.688,.906],[.458,1.714,.689,.907],
 [.94,1.70,.696,.909],[1.206,1.675,.705,.91],[1.41,1.622,.73,.906],
 [1.626,1.517,.766,.899],[1.98,1.217,.80,.888],[2.101,1.067,.814,.849]]

export function greenhouse(part,parent,paint,glass,black,suv=false){
 const rows=suv?atlas:hatch
 const xyz=[],groups=[[],[],[]]
 const stride=15
 rows.forEach(([z,h,w,b],row)=>{
  const base=suv?1.015:.922
  const r=Math.max(.015,Math.min(.08,(h-base)*.44))
  const arc=[[0,h],[w*.55,h-.008],[w-.035,h-.022],[w+.012,h-.034],
    [w+.056,h-.034-r*.35],[w+.077,h-.031-r*.76],
    [b-.025,base+Math.max(0,h-base-r-.04)*.36],[b,base]]
  const line=arc.slice(1).reverse().map(([x,y])=>[-x,y]).concat(arc)
  for(const [x,y] of line)xyz.push(x,y,z)
  if(!row)return
  for(let j=0;j<stride-1;j++){
   const col=Math.min(j,stride-2-j)
   const roof=col>=4,post=col===3
   const painted=roof?(row>4&&row<=10):post||row>=12||row<=1
   const dst=groups[painted?0:!roof&&row===8?2:1]
   const i=(row-1)*stride+j
   dst.push(i,i+stride,i+1,i+1,i+stride,i+stride+1)
  }
 })
 const shell=new T.BufferGeometry()
 shell.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 shell.setIndex(groups.flat());shell.computeVertexNormals()
 groups.forEach((idx,i)=>{
  const panel=shell.clone()
  panel.setIndex(idx)
  part(panel,[paint,glass,black][i],parent)
 })
}

// Move a panel and its trim together in chassis space. Preserve the wheel hubs,
// engine opening, handle, and door-number planes. No vertex work while driving.
export function sweep(group,atlas=false){
 for(const mesh of group.children){
  if(!mesh.isMesh)continue
  mesh.updateMatrix()
  const world=mesh.matrix.clone().premultiply(new T.Matrix4().makeTranslation(...group.position))
  const local=world.clone().invert(),p=new T.Vector3()
  const g=mesh.geometry.clone(),a=g.attributes.position,n=g.attributes.normal
  // Transform smooth normals by the inverse transpose of the local deformation.
  const jacobian=new T.Matrix3(),dir=new T.Vector3(),axis=new T.Matrix3().setFromMatrix4(world),inv=axis.clone().invert()
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(world)
   const {x,y,z}=p,front=Math.max(0,-z-1.78),tail=Math.max(0,z-1.78)
   if(!front&&!tail)continue
   const drop=atlas?.18:.34
   const k=atlas?.48:.78
   p.y-=drop*front*front
   p.z+=k*x*x*(front*front-tail*tail*.76)
   p.x*=1-.28*(front*front+tail*tail)
   p.applyMatrix4(local);a.setXYZ(i,p.x,p.y,p.z)
   jacobian.set(
    1-.28*(front*front+tail*tail),0,.56*x*(front-tail),
    0,1,2*drop*front,
    2*k*x*(front*front-tail*tail*.76),0,1-2*k*x*x*(front+tail*.76))
   dir.fromBufferAttribute(n,i).applyMatrix3(axis).applyMatrix3(jacobian.invert().transpose()).applyMatrix3(inv).normalize()
   n.setXYZ(i,dir.x,dir.y,dir.z)
  }
  mesh.geometry=g
 }
}

// Rounded tyre shoulder. The hub and rim remain separate garage variants.
export function tyre(){
 const radial=[[0,-.128],[.28,-.128],[.336,-.132],[.355,-.128],[.37,-.115],[.373,-.092],
  [.373,.092],[.37,.115],[.355,.128],[.336,.132],[.28,.128],[0,.128]]
 return new T.LatheGeometry(radial.map(pair=>new T.Vector2(...pair)),36)
}
