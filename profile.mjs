import {mkdirSync} from 'node:fs'
mkdirSync('test-output',{recursive:true})
import { chromium } from 'playwright'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:768,height:432}})
 page.on('pageerror',e=>console.error(e.message))
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(-370))})
 await page.route('**/stage.js*',async route=>{
  const res=await route.fetch()
  await route.fulfill({response:res,body:(await res.text())+'\nwindow.glRenderer=renderer; renderer.info.autoReset=false;'})
 })
 await page.route('**/main.js*',async route=>{
  const res=await route.fetch()
  const src=(await res.text()).replaceAll('requestAnimationFrame(frame)','void 0')
  await route.fulfill({response:res,body:src+`
 window.benchmark=(s,n)=>{
  const r=window.glRenderer,info=r.info
  d=reset();d.s=s;d.v=27;d.travel=heading(s);d.yaw=d.travel+.22;d.slide=.6;d.gear=2
  car.position.copy(point(s,0,.012));car.rotation.set(-grade(s),-d.yaw,0,'YXZ')
  show('run');snap=true;camera(.0167);animateCar(d,.0167)
  const stats=[]
  for(let i=0;i<n;i++){
   info.reset()
   const startTime=performance.now()
   spray(.0167,d);render(.0167,d,car)
   r.getContext().readPixels(0,0,1,1,6408,5121,new Uint8Array(4))
   stats.push([info.render.calls,info.render.triangles,Math.round(performance.now()-startTime)])
  }
  return stats
 }`})
 })
 await page.goto('http://127.0.0.1:5182/',{timeout:90000})
 await page.waitForFunction(()=>!!window.benchmark,null,{timeout:60000})
 await page.waitForTimeout(450)
 for(const s of [360,904]){
  console.log(s,await page.evaluate(s=>window.benchmark(s,4),s))
  await page.screenshot({path:'test-output/'+process.argv[2]+s+'.jpg'})
 }
}finally{await browser.close()}