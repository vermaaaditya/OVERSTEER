import * as T from 'three'
import {greenhouse} from './aero-body.js'

// Body stations run from nose to tail. Each defines the belt and shoulder
// widths separately so that the doors taper into the roof and tailgate.
export function expedition({body,box,pipe,part,badge,paint,glass,black,silver,dark,front,rear,amber,white,flare,chassis}){
 const suv=new T.Group()
 suv.name='Atlas X • Expedition'
 body.add(suv)
 // Lift only the shoulder of the shared shell, retaining the open bonnet
 // and arch cuts. A tapered rear quarter replaces the nearly vertical tail.
 const g=chassis.clone(),verts=g.attributes.position
 for(let i=0;i<verts.count;i++){
  const z=verts.getZ(i),y=verts.getY(i)
  const shoulder=T.MathUtils.smoothstep(z,-1.13,-.70)*T.MathUtils.smoothstep(y,.69,1.03)
  verts.setY(i,y+shoulder*.107)
  verts.setZ(i,z+.083*T.MathUtils.smoothstep(z,1.67,2.12))
 }
 part(g,paint,suv)
 greenhouse(part,suv,paint,glass,black,true)
 const panel=(m,x,y,z,w,h,d,r=0)=>box(m,x,y,z,w,h,d,r,suv)
 panel(black,0,.292,0,1.48,.089,4.23)
 panel(black,0,.62,-2.137,1.73,.395,.112)
 panel(silver,0,.341,-2.154,1.12,.096,.11,-.3)
 // Sweep wide trim on a shared fine grid. A single chord across the curved
 // tail cuts through the hatch at the centre and buries parts of the LEDs.
 const trim=(m,x,y,z,w,h,d)=>part(new T.BoxGeometry(w,h,d,Math.ceil(w/.065)),m,suv,x,y,z)
 trim(black,0,.48,2.173,1.81,.179,.116)
 trim(silver,0,.377,2.217,.916,.11,.05)
 trim(black,0,.915,2.18,1.74,.28,.09)
 trim(rear,0,1.006,2.232,1.638,.028,.02)
 panel(black,0,1.605,1.466,1.63,.086,.27)
 panel(rear,0,1.612,1.594,.61,.029,.025)
 part(new T.PlaneGeometry(.56,.146,10),badge('ATLAS X',true),suv,0,.889,2.237)
 for(let i=-4;i<=4;i++)panel(dark,i*.098,.66,-2.226,.045,.266,.022)
 for(const k of [-1,1]){
  for(const z of [-1.35,1.35]){
   part(flare,black,suv,0,0,z).rotation.y=k*Math.PI/2
   panel(black,k*.956,.308,z+.426,.26,.346,.065)
  }
  for(const z of [.417,1.235]){
   pipe(black,suv,[k*.91,1.11,z],[k*.762,z>1?1.596:1.63,z],.034)
   panel(black,k*.932,.749,z,.019,.646,.013)
   panel(dark,k*.945,.988,z-.166,.033,.048,.212)
  }
  panel(black,k*.97,.303,0,.141,.132,1.88)
  panel(silver,k*.978,.36,0,.134,.032,1.78)
  pipe(black,suv,[k*.58,1.675,-.16],[k*.58,1.745,.23],.029)
  pipe(black,suv,[k*.58,1.745,.23],[k*.58,1.717,1.093],.029)
  pipe(black,suv,[k*.58,1.717,1.093],[k*.58,1.59,1.37],.029)
  pipe(black,suv,[k*.866,1.152,-.71],[k*1.035,1.21,-.65],.025)
  part(new T.SphereGeometry(1,14,8),paint,suv,k*1.024,1.212,-.654).scale.set(.151,.067,.117)
  panel(glass,k*1.01,1.212,-.563,.19,.096,.016)
  panel(front,k*.667,.755,-2.224,.37,.064,.035)
  panel(front,k*.824,.657,-2.225,.044,.22,.044)
  panel(amber,k*.738,.55,-2.225,.114,.035,.023)
  panel(black,k*.736,.437,-2.153,.318,.109,.095)
  trim(rear,k*.79,.905,2.232,.058,.18,.018)
  trim(amber,k*.668,.855,2.232,.108,.032,.018)
  trim(rear,k*.707,.509,2.24,.241,.026,.019)
  for(const z of [.20,1.055])panel(black,k*.34,1.759,z,.83,.037,.079)
 }
 panel(black,0,1.701,-.16,1.24,.14,.108)
 for(let j=-5;j<=5;j++)panel(white,j*.109,1.71,-.222,.094,.082,.016)
 return suv
}
