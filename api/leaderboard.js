// Vercel Node function. No credentials or server SDK are shipped to the browser.
module.exports=async function leaderboard(req,res){
 res.setHeader('Cache-Control','no-store')
 if(!['GET','POST'].includes(req.method))return res.status(405).json({error:'Method unavailable'})
 const url=process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL
 const token=process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN
 if(!url||!url.startsWith('https://')||!token)return res.status(503).json({error:'Offline'})
 const route=req.query?.route||'snow-1'
 if(!['snow-1','snow-3','dry-1','dry-3'].includes(route))return res.status(400).json({error:'Unknown event'})
 const key='oversteer:frostpeak:public:v1'+(route==='snow-1'?'':':'+route)
 const commands=[]
 if(req.method==='POST'){
  if(!req.headers['content-type']?.startsWith('application/json'))return res.status(400).json({error:'Expected JSON'})
  const {name,ms}=req.body||{}
  if(typeof name!=='string'||!/^[a-zA-Z0-9_-]{2,16}$/.test(name)||!Number.isInteger(ms)||ms<47000||ms>3600000){
   return res.status(400).json({error:'Invalid time or alias'})
  }
  // Aliases are labels, not accounts. Limit the number of stored rows.
  commands.push(['ZADD',key,'LT',ms,name],['ZREMRANGEBYRANK',key,100,-1])
 }
 commands.push(['ZRANGE',key,0,9,'WITHSCORES'])
 try{
  const remote=await fetch(url.replace(/\/$/,'')+'/multi-exec',{
   method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   body:JSON.stringify(commands),signal:AbortSignal.timeout(5000)
  })
  if(!remote.ok)throw Error()
  const data=await remote.json()
  if(data.some(reply=>reply.error))throw Error()
  const ranks=data.at(-1).result,rows=[]
  for(let i=0;i<ranks.length;i+=2)rows.push({name:ranks[i],ms:Number(ranks[i+1])})
  return res.status(200).json({rows})
 }catch{return res.status(503).json({error:'Offline'})}
}