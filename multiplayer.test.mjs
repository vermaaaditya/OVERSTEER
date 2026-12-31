import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'

const vite=await createServer({server:{hmr:false,host:'127.0.0.1',port:5189}})
await vite.listen()
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(process.platform==='linux'?'/usr/bin/chromium':undefined),args:['--enable-unsafe-swiftshader']})
const errors=[]
async function player(){
 const page=await browser.newPage({viewport:{width:720,height:390},hasTouch:true})
 page.setDefaultTimeout(90000)
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))})
 // Exercise both input/physics loops without drawing two concurrent GL scenes.
 await page.route('**/stage.js*',async route=>{
  const res=await route.fetch()
  await route.fulfill({response:res,body:(await res.text()).replace(/export function render\(dt,\s*d,\s*car\)\s*\{/, '$&return;')})
 })
 await page.route('**/main.js*',async route=>{
  const res=await route.fetch()
  await route.fulfill({response:res,body:(await res.text())+'\nwindow.testFinish=()=>{d.s=2400}'})
 })
 await page.goto(vite.resolvedUrls.local[0]+'?track=ember&duel=1')
 await page.waitForSelector('.ready',{state:'attached'})
 await page.selectOption('#opponents','4')
 await page.click('#go')
 return page
}
try{
 const a=await player(),b=await player()
 await a.click('#hostRoom')
 await a.waitForFunction(()=>document.querySelector('#roomStatus').textContent.startsWith('ROOM'))
 const id=(await a.innerText('#roomStatus')).split(/\s+/)[1]
 await b.fill('#roomCode',id);await b.click('#joinRoom')
 await Promise.all([a,b].map(p=>p.waitForSelector('#hud'))).catch(async e=>{console.log(await a.innerText('#roomStatus'),await b.innerText('#roomStatus'));throw e})
 console.log('Paired')
 await a.click('#radio')
 await a.waitForFunction(()=>document.querySelector('#nowPlaying small')?.textContent==='Alpine FM')
 assert.equal(await b.textContent('#radio'),'♫ Radio')
 await a.keyboard.down('w')
 await a.waitForFunction(()=>parseInt(document.querySelector('#speed').innerText)>35)
 await b.waitForFunction(()=>document.querySelector('#gaps').textContent.includes('↑'))
 await b.keyboard.down('w')
 console.log('Remote position received')
 await a.evaluate(()=>testFinish())
 await b.waitForFunction(()=>document.querySelector('#gaps').innerText.includes('FIN'))
 await b.waitForTimeout(200)
 await b.evaluate(()=>testFinish())
 await a.waitForFunction(()=>document.querySelector('#tag').textContent.includes('VICTORY'))
 assert.match(await b.innerText('#tag'),/P2/)
 assert.deepEqual(errors,[])
 console.log('Both finish screens agree')
 for(const p of [a,b])await p.evaluate(()=>document.querySelector('#go').click())
 await Promise.all([a,b].map(p=>p.waitForSelector('#hud:not([hidden])')))
 await Promise.all([a,b].map(p=>p.waitForFunction(()=>!document.body.classList.contains('inShot')&&!document.querySelector('#menu').classList.contains('resultsView'))))
 console.log('Rematch accepted')
}finally{
 await browser.close();await vite.close()
}
