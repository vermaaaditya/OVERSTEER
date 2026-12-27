import {chromium} from 'playwright'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(process.platform==='linux'?'/usr/bin/chromium':'C:/Program Files/Google/Chrome/Application/chrome.exe'),args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:990,height:870}})
page.setDefaultTimeout(70000)
const errors=[]
page.on('response',r=>{if(r.status()>=400) console.error(r.status(),r.url().slice(0,200))})
page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(-600))}})
await page.route('http://localhost:5178/Oversteer.html',route=>route.fulfill({path:resolve('Oversteer.html'),contentType:'text/html'}))
await page.goto(process.argv[2]||'http://localhost:5178/Oversteer.html')
await page.waitForFunction(()=>document.querySelector('#quality')?.options.length===4)
await page.selectOption('#quality','Low')
await page.keyboard.press('Enter')
await page.keyboard.down('w')
let prev=0
for(const name of ['Low','Medium','High','Ultra','Low']){
 await page.waitForFunction(n=>document.querySelector('#quality').value===n&&Number(document.querySelector('#fps').value)>0,name)
 const result=await page.evaluate(()=>[document.querySelector('body>canvas').width,document.querySelector('#meters').innerText,localStorage.getItem('graphics-preset')])
 console.log(name,result)
 assert.equal(JSON.parse(result[2]),name)
 if(name!=='Low')assert(result[0]>prev)
 prev=result[0]
 if(name==='Medium'){
  await page.keyboard.down('d');await page.keyboard.down('Space')
  await page.waitForTimeout(250);await page.keyboard.down('a');await page.keyboard.up('d')
  await page.keyboard.up('Space');await page.keyboard.up('a')
  await page.screenshot({path:'test-output/presets.jpg'})
 }
 await page.keyboard.press('g')
}
await page.keyboard.press('Escape')
await page.waitForSelector('header #quality')
assert.deepEqual(errors,[])
}finally{await browser.close()}