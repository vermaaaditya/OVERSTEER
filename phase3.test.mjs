import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import board from './api/leaderboard.js'

const js=readFileSync('phase3.js','utf8').replace(/^import .*course.mjs'/,"const circuit=false,routeSeed=0,lapCount=1,dryTrack=false,bestKey='frost-jolt1'").replace("import css from './phase3.css?inline'",'const css='+JSON.stringify(readFileSync('phase3.css','utf8'))).replace('export function initPhase3','function initPhase3')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(process.platform==='linux'?'/usr/bin/chromium':'C:/Program Files/Google/Chrome/Application/chrome.exe')})
try{
 const page=await browser.newPage({viewport:{width:390,height:600}})
 await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto('http://localhost:5178')
 await page.addScriptTag({content:js+';window.p=initPhase3()'})
 assert.deepEqual(await page.evaluate(()=>{
   p.start()
   const run=p.finish({time:85,drift:10,impacts:0,race:{level:'Club',rows:[{name:'YOU',time:85},{name:'MIRA',s:2300,time:0},{name:'KAI',s:2100,time:0}]}})
   p.open('rewards')
   return [run.dailyWon,run.unlocks.length,p.isUnlocked('vehicle',1),p.isUnlocked('livery',2),p.isUnlocked('livery',1)]
 }),[true,3,true,true,true])
 assert.equal(await page.locator('dialog').evaluate(d=>d.scrollWidth<=d.clientWidth),true)
 await page.locator('[data-tab="results"]').click()
 assert.match(await page.innerText('#p3-dialog'),/P1 · YOU/)
 assert.match(await page.innerText('#p3-dialog'),/100 m to go/)
 await page.locator('[data-tab="rankings"]').click()
 assert.match(await page.locator('#p3-ranks').innerText(),/1:25.000/)
 await page.locator('[data-board="world"]').click()
 await page.waitForFunction(()=>document.querySelector('#p3-ranks').textContent.includes('offline'))
 await page.keyboard.press('Escape')
 assert.equal(await page.locator('dialog').isVisible(),false)
}finally{await browser.close()}
const res={setHeader(){},status(code){this.code=code;return this},json(data){return data}}
process.env.UPSTASH_REDIS_REST_URL='https://example.invalid'
process.env.UPSTASH_REDIS_REST_TOKEN='test'
const request={headers:{'content-type':'application/json'},method:'POST',body:{name:'Tester',ms:85000}}
globalThis.fetch=async (url,o)=>{
 const commands=JSON.parse(o.body)
 assert.equal(commands[0][0],'ZADD')
 assert.equal(commands.at(-1)[0],'ZRANGE')
 return {ok:true,json:async()=>[{result:1},{result:0},{result:['Tester','85000']}]}
}
assert.deepEqual(await board(request,res),{rows:[request.body]})
await board({...request,body:{name:'<>',ms:90000}},res)
assert.equal(res.code,400)
console.log('Daily, rewards, device leaderboard, offline fallback, and mocked Redis API pass.')
