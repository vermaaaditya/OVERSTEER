import { chromium } from 'playwright'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(process.platform==='linux'?'/usr/bin/chromium':'C:/Program Files/Google/Chrome/Application/chrome.exe'),args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:800,height:480}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})

 await page.addInitScript(()=>{
   const connect=AudioNode.prototype.connect
   window.loops=[]
   AudioNode.prototype.connect=function(dest,...args){
    if(this instanceof AudioBufferSourceNode&&this.buffer?.sampleRate===24000)window.loops.push(this)
    if(dest instanceof AudioDestinationNode){
      window.monitor=this.context.createAnalyser()
      connect.call(this,window.monitor)
    }
    return connect.call(this,dest,...args)
   }
   window.level=()=>{
    const data=new Float32Array(window.monitor.fftSize)
    window.monitor.getFloatTimeDomainData(data)
    return Math.sqrt(data.reduce((a,b)=>a+b*b,0)/data.length)
   }
 })
await page.route('http://localhost:5178/Oversteer.html',route=>route.fulfill({path:resolve('Oversteer.html'),contentType:'text/html'}))
 await page.goto(process.argv[2]||'http://localhost:5178/Oversteer.html',{timeout:90000})
 await page.waitForFunction(()=>!!document.querySelector('#go')?.onclick,null,{timeout:120000})
 assert.equal(await page.locator('#engineAudio').count(),0)
 if(process.argv[2]){
   const result=await page.evaluate(async()=>{
    const {wheels,animateCar}=await import('/car.js')
    const {reset,drive}=await import('/physics.mjs')
    const snapshots=[]
    for(const sign of [-1,1]){
     const d=reset()
     for(let n=0;n<45;n++)drive(d,sign,true,false,false)
     animateCar(d,.016)
     snapshots.push(wheels.map(w=>[w.name,Math.sign(w.position.x),Math.sign(w.position.z),w.rotation.y]))
    }
    return snapshots
   })
   console.log(result)
   for(const [index,axles] of result.entries()){
    assert.deepEqual(axles.map(a=>a.slice(0,3)),[['Wheel_FL',-1,-1],['Wheel_FR',1,-1],['Wheel_RL',-1,1],['Wheel_RR',1,1]])
    assert(axles.slice(0,2).every(w=>Math.sign(w[3])===(index?-1:1)))
    assert(axles.slice(2).every(w=>Math.abs(w[3])<1e-8))
   }
 }

 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>window.monitor&&window.level()>.001)
 const idle=await page.evaluate(()=>({level:window.level(),loops:window.loops.length}))
 assert.equal(idle.loops,8)
 console.log('Idle',idle)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>2,null,{timeout:60000})
 await page.keyboard.down('d')
 await page.waitForTimeout(350)
 await page.keyboard.up('d')
 console.log(await page.locator('#hud').innerText())
 const running=await page.evaluate(()=>({rms:window.level(),rate:window.loops[0].playbackRate.value}))
 console.log('Running',running)
 assert.ok(running.rms>.001&&running.rate>1)
 await page.keyboard.press('Escape')
 await page.waitForFunction(()=>window.level()<.0001)
 console.log('Pause muted')
 assert.deepEqual(errors,[])
}finally{await browser.close()}