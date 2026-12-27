import {chromium} from 'playwright'
import fs from 'node:fs'
import {build} from 'vite'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
await build({logLevel:'error',build:{outDir:'test-output'},plugins:[{name:'drive-test',transform(src,id){
 if(id.endsWith('/main.js'))return src+ `
 window.locate=(s,c)=>{start(true); d.s=s;d.v=0;d.yaw=d.travel=heading(s);view=c;snap=true;}
 `
}}]})
const html=fs.readFileSync('test-output/index.html','utf8')
fs.writeFileSync('test-output/views.html',html.replace(/<script [^>]*src="([^"]+)"[^>]*><\/script>/,(_,src)=>'<script type="module">'+fs.readFileSync('test-output'+src,'utf8')+'</script>'))
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:820,height:480}})
page.on('pageerror',e=>console.log('ERROR',e.message.slice(-800)))
page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(-600))})
await page.goto(pathToFileURL(resolve('test-output/views.html')).href,{timeout:60000})
for(let [s,c] of [[889,3],[904,0],[950,2],[360,4]]){
 await page.evaluate(([s,c])=>window.locate(s,c),[s,c])
 await page.waitForTimeout(600)
 await page.screenshot({path:'test-output/view'+s+'.jpg'})
 console.log(s)
}
}finally{await browser.close()}