import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
mkdirSync('test-output',{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const p=await browser.newPage({viewport:{width:960,height:540}})
 const errors=[]
 p.on('pageerror',error=>errors.push(error.message))
 p.setDefaultTimeout(90000)
 await p.route('http://localhost:5192/**',r=>r.fulfill({path:resolve('Oversteer.html'),contentType:'text/html'}))
 await p.addInitScript(()=>{
  localStorage.setItem('graphics-preset','"Medium"')
  localStorage.setItem('drive-help','true')
  window.calls=[]
  const play=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer?.sampleRate===this.context.sampleRate&&!this.loop)window.calls.push(this.buffer.duration)
   return play.apply(this,args)
  }
 })
 await p.goto('http://localhost:5192/?seed=517')
 await p.waitForSelector('.ready',{state:'attached'})
 await p.click('#go')
 const beat=async n=>p.waitForSelector('#launch[data-beat="'+n+'"]',{timeout:12000})
 await beat(3)
 await p.keyboard.down('w')
 await beat(2)
 assert.equal(await p.innerText('#timer'),'0:00.000')
 await p.waitForTimeout(270)
 await p.screenshot({path:'test-output/countdown.jpg'})
 await p.keyboard.press('Escape')
 const paused=await p.getAttribute('#launch','data-beat')
 await p.waitForTimeout(1100)
 assert.equal(await p.getAttribute('#launch','data-beat'),paused)
 await p.keyboard.up('w')
 await p.click('#go')
 await beat(1)
 assert.equal(await p.innerText('#timer'),'0:00.000')
 await beat(0)
 assert.equal(await p.locator('#launch').evaluate(el=>getComputedStyle(el).getPropertyValue('--signal').trim()),'#4dffc4')
 await p.waitForTimeout(300)
 assert.notEqual(await p.innerText('#timer'),'0:00.000')
 await p.screenshot({path:'test-output/go.jpg'})
 await p.waitForSelector('#launch',{state:'hidden'})
 const calls=await p.evaluate(()=>window.calls)
 assert.deepEqual(calls.filter(x=>x>.7&&x<.9).map(x=>Math.round(x*100)),[85,78,82,86])
 console.log('Confirmed all four spoken cues in order')
 await p.keyboard.press('r')
 await beat(3)
 await p.keyboard.down('w')
 await beat(0)
 await p.waitForFunction(()=>parseInt(document.getElementById('speed').textContent)>5)
 assert.deepEqual(errors,[])
 console.log('Grid lock, pause, automatic green light, retry and held throttle passed')
}finally{await browser.close()}
