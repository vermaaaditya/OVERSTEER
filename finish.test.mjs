import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {createServer} from 'vite'
import {chromium} from 'playwright'
mkdirSync('test-output',{recursive:true})
const vite=await createServer({server:{hmr:false,host:'127.0.0.1',port:5196}})
await vite.listen()
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined),args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:960,height:560}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await p.route('**/main.js*',async route=>{
  const res=await route.fetch(); await route.fulfill({response:res,body:(await res.text())+'\nwindow.checkViews=()=>{start();waiting=false;d.s=2400;d.v=26;d.yaw=d.travel=heading(d.s);for(view=0;view<5;view++){car.position.copy(point(d.s));car.rotation.set(-grade(d.s),-d.yaw,0);snap=true;camera(.01);const pos=cam.position.clone(),q=cam.quaternion.clone(),f=cam.fov,test=captureFinish(cam,car,d,velocity,false);test.advance(0);if(pos.distanceTo(cam.position)>1e-6||q.angleTo(cam.quaternion)>1e-5||cam.fov!==f)throw Error("Camera discontinuity "+view);for(let i=0;i<150;i++){test.advance(.04);if(!Number.isFinite(cam.position.length()+cam.quaternion.length()+cam.fov))throw Error("Invalid pose "+view)}}view=0};window.finishPose=()=>[car.position.distanceTo(point(2400)),cam.position.clone().sub(car.position).x];window.launch=(seconds,beaten)=>{start();waiting=false;d.s=2400;d.v=31;d.yaw=d.travel=heading(d.s);car.position.copy(point(2400));car.rotation.set(-grade(d.s),-d.yaw,0);snap=true;camera(.01);velocity.set(0,0,0);time=seconds;event.passed=3;for(const b of bots.slice(0,beaten)){b.finish=seconds-1;b.s=2400}tick()}'})
 })
 await p.goto(vite.resolvedUrls.local[0],{timeout:90000})
 await p.waitForSelector('.ready',{state:'attached',timeout:90000})
 await p.waitForTimeout(900)
 await p.evaluate(()=>{window.checkViews();window.launch(89,0)})
 await p.waitForSelector('#headline');const first=await p.evaluate(()=>window.finishPose());await p.waitForFunction(()=>!document.body.classList.contains('inShot'));await p.waitForTimeout(1250)
 const last=await p.evaluate(()=>window.finishPose())
 assert.ok(last[0]>6&&last[0]<38&&Math.abs(last[1]-first[1])>.1,'coast beyond finish and orbit')
 await p.screenshot({path:'test-output/victory.jpg'})
 assert.equal(await p.innerText('#headline'),'VICTORY')
 await p.click('#home')
 await p.waitForTimeout(800)
 await p.screenshot({path:'test-output/newmenu.jpg'})
 await p.evaluate(()=>window.launch(95,1));await p.click('#skipShot')
 assert.equal(await p.innerText('#headline'),'P2')
 await p.click('#home')
 await p.click('[data-rival="0"]')
 await p.evaluate(()=>window.launch(84,0))
 assert.equal(await p.innerText('#headline'),'NEW BEST')
 await p.setViewportSize({width:390,height:844})
 await p.click('#skipShot');await p.waitForTimeout(1600)
 await p.screenshot({path:'test-output/solo-result.jpg'})
 await p.click('#go')
 await p.waitForSelector('#hud')
 assert.deepEqual(errors,[])
 console.log('Victory, second place, solo record, menu and retry passed')
}finally{await browser.close();await vite.close()}