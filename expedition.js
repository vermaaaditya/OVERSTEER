import * as T from 'three'

// Body stations run from nose to tail. Each defines the belt and shoulder
// widths separately so that the doors taper into the roof and tailgate.
export function expedition({body,box,pipe,part,badge,paint,glass,black,silver,dark,front,rear,amber,white,flare}){
 const suv=new T.Group()
 suv.name='Atlas X • Expedition'
 body.add(suv)
 function loft(material,stations){
  const positions=[],indices=[]
  for(const [z,base,lower,roof,upper] of stations){
   const i=positions.length/3
   for(const [x,y] of [[-lower,base],[lower,base],[upper,roof],[-upper,roof]])positions.push(x,y,z)
   if(i)for(let k=0;k<4;k++){
    const a=i+k,b=i+(k+1)%4
    indices.push(a-4,b-4,b,a-4,b,a)
   }
  }
  const i=positions.length/3-4
  indices.push(2,1,0,3,2,0,i,i+1,i+2,i,i+2,i+3)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setIndex(indices)
  const flat=g.toNonIndexed()
  flat.computeVertexNormals()
  part(flat,material,suv)
 }
 loft(paint,[[-2.16,.39,.83,.81,.86],[-1.95,.37,.89,.88,.92],[-1.10,.34,.91,.98,.939],
  [-.89,.34,.91,1.1,.936],[1.84,.34,.91,1.13,.936],[2.18,.41,.86,1.1,.875]])
 loft(glass,[[-.99,.985,.903,1.02,.9],[-.35,1.06,.917,1.738,.767],
  [1.66,1.09,.917,1.738,.767],[2.13,1.085,.855,1.13,.84]])
 const panel=(m,x,y,z,w,h,d,r=0)=>box(m,x,y,z,w,h,d,r,suv)
 panel(paint,0,1.745,.68,1.58,.082,2.095)
 panel(black,0,.41,0,1.67,.15,4.35)
 panel(black,0,.662,-2.17,1.73,.34,.09)
 panel(silver,0,.348,-2.174,1.12,.139,.11,-.3)
 panel(black,0,.48,2.173,1.81,.179,.116)
 panel(silver,0,.377,2.217,.916,.11,.05)
 panel(black,0,.917,2.183,1.78,.269,.086)
 panel(rear,0,1.006,2.23,1.59,.024,.015)
 panel(black,0,1.731,1.726,1.63,.086,.27)
 panel(rear,0,1.73,1.87,.61,.029,.025)
 part(new T.PlaneGeometry(.58,.15),badge('ATLAS X',true),suv,0,.892,2.231)
 for(let i=-4;i<=4;i++)panel(dark,i*.098,.66,-2.226,.045,.266,.022)
 for(const k of [-1,1]){
  for(const z of [-1.35,1.35]){
   part(flare,black,suv,0,0,z).rotation.y=k*Math.PI/2
   panel(black,k*.956,.308,z+.426,.26,.346,.065)
  }
  for(const z of [.28,1.27]){
   pipe(black,suv,[k*.93,1.082,z],[k*.771,1.735,z],.063)
   panel(black,k*.932,.749,z,.019,.646,.013)
   panel(dark,k*.945,.988,z-.166,.033,.048,.212)
  }
  pipe(paint,suv,[k*.918,1.015,-.977],[k*.766,1.75,-.349],.048)
  pipe(paint,suv,[k*.879,1.09,2.077],[k*.771,1.735,1.65],.095)
  panel(black,k*.97,.303,0,.141,.132,1.88)
  panel(silver,k*.978,.36,0,.134,.032,1.78)
  panel(black,k*.657,1.831,.66,.069,.096,1.96)
  panel(black,k*.998,1.212,-.654,.265,.124,.17)
  panel(glass,k*1.01,1.212,-.563,.19,.096,.016)
  panel(front,k*.667,.755,-2.224,.37,.064,.035)
  panel(front,k*.824,.657,-2.225,.044,.22,.044)
  panel(amber,k*.738,.55,-2.225,.114,.035,.023)
  panel(rear,k*.798,.904,2.232,.09,.222,.023)
  panel(amber,k*.694,.861,2.232,.091,.044,.018)
  panel(rear,k*.719,.509,2.239,.241,.029,.019)
  for(const z of [.012,1.26])panel(black,k*.341,1.894,z,.84,.037,.088)
 }
 panel(black,0,1.868,-.317,1.24,.14,.108)
 for(let j=-5;j<=5;j++)panel(white,j*.109,1.871,-.377,.094,.082,.016)
 return suv
}
