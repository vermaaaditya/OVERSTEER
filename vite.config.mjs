import {WebSocketServer,WebSocket} from 'ws'

// Same-origin relay for Vite dev and preview. Static hosts can still use PeerJS.
function rooms(server){
 const waiting=new Map()
 const relay=new WebSocketServer({noServer:true,maxPayload:512,perMessageDeflate:false})
 server.middlewares.use('/race-transport',(req,res)=>{
  res.setHeader('X-Oversteer','relay')
  res.end()
 })
 server.httpServer?.on('upgrade',(req,socket,head)=>{
  if(!req.url.startsWith('/race-room/'))return
  const match=req.url.match(/^\/race-room\/(host|join)\/([ef]-[A-Z2-9]{6})$/)
  const origin=req.headers.origin
  if(!match||relay.clients.size>=128||!origin||!URL.canParse(origin)||
   new URL(origin).host!==req.headers.host){socket.destroy();return}
  const [,role,id]=match
  relay.handleUpgrade(req,socket,head,client=>{
   client.on('error',()=>client.terminate())
   const host=waiting.get(id)
   if(role==='host'){
    if(host)return client.close(1008,'Room busy')
    waiting.set(id,client)
    client.on('close',()=>{if(waiting.get(id)===client)waiting.delete(id)})
    client.send('"waiting"')
    const timer=setTimeout(()=>client.close(),180000)
    client.once('message',()=>clearTimeout(timer))
    client.on('close',()=>clearTimeout(timer))
    return
   }
   if(host?.readyState!==WebSocket.OPEN)return client.close(1008,'Unavailable')
   waiting.delete(id)
   for(const [from,to] of [[host,client],[client,host]]){
    from.on('message',(bytes,binary)=>{
     if(binary||to.bufferedAmount>65536)return from.close(1008)
     if(to.readyState===WebSocket.OPEN)to.send(bytes,{binary:false})
    })
    from.on('close',()=>to.close())
   }
   client.send('"ready"');host.send('"ready"')
  })
 })
}
export default {plugins:[{name:'race-rooms',configureServer:rooms,configurePreviewServer:rooms}]}
