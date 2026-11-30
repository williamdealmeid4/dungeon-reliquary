import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { mkdirSync } from 'node:fs'
import { resolve, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomBytes } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { WebSocketServer } from 'ws'
import { profile, prepare, start, act, disconnectTurn, capacity, rank } from '../shared/game.js'
import { items } from '../shared/content.js'

const data=process.env.GUILDA_DATA||resolve('data')
mkdirSync(data,{recursive:true})
const db=new DatabaseSync(resolve(data,'guilda.sqlite'))
db.exec('CREATE TABLE IF NOT EXISTS profiles(token TEXT PRIMARY KEY, state TEXT NOT NULL)')
const load=db.prepare('SELECT state FROM profiles WHERE token = ?')
const save=db.prepare('INSERT INTO profiles(token,state) VALUES (?,?) ON CONFLICT(token) DO UPDATE SET state=excluded.state')
const files={
 '/':'../client/index.html','/style.css':'../client/style.css','/main.js':'../client/main.js',
 '/pixel-art.js':'../client/pixel-art.js','/content.js':'../shared/content.js'
}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png'}
const service=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 const artwork=/^\/(?:sprites|cenarios)\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.png$/.test(path)
 if((!Object.hasOwn(files,path)&&!artwork)||!['GET','HEAD'].includes(req.method)){res.writeHead(404);res.end();return}
 try {
  const file=fileURLToPath(new URL(artwork?'../client'+path:files[path],import.meta.url))
  const data=await readFile(file)
  res.writeHead(200,{'Content-Type':mime[extname(file)],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'})
  res.end(req.method==='HEAD'?undefined:data)
 }catch(error){
  const missing=error.code==='ENOENT'
  res.writeHead(missing?404:503);res.end(missing?'Arquivo não encontrado.':'Jogo indisponível.')
 }
})
const ws=new WebSocketServer({noServer:true,maxPayload:4096})
service.on('upgrade',(req,socket,head)=>{
 if(req.url!=='/play'){socket.destroy();return}
 if(req.headers.origin){
  try{if(new URL(req.headers.origin).host!==req.headers.host){socket.destroy();return}}
  catch{socket.destroy();return}
 }
 ws.handleUpgrade(req,socket,head,conn=>ws.emit('connection',conn))
})
const parties=new Map()
const sessions=new Map()
const code=()=>randomBytes(4).toString('hex').toUpperCase()
const id=()=>randomBytes(8).toString('hex')
const send=(s,value)=>{if(s?.socket?.readyState===1)s.socket.send(JSON.stringify(value))}
const members = group => Object.fromEntries(group.players.map(s=>[s.id,s.p]))
const persist = group => {
 db.exec('BEGIN')
 try{for(const s of group.players)save.run(s.token,JSON.stringify(s.p));db.exec('COMMIT')}
 catch(e){db.exec('ROLLBACK');throw e}
}
function snapshot(s) {
 const g=s.group
 const {incubator,inventory,chest,...p}=s.p
 const visibleItem=({name})=>({name})
 const own={...p,inventory:inventory.map(visibleItem),chest:chest.map(visibleItem),incubator:incubator.map(({kind,ready})=>({kind,ready})),capacity:capacity(p),rank:rank(p)}
 let run=null
 if(g.run){
  const {room,...other}=g.run
  run={...other,room:{...room,objects:room.objects.filter(o=>!o.owner||o.owner===s.id).map(({item,...o})=>o)}}
 }
 send(s,{type:'state',you:s.id,profile:own,party:{code:g.code,leader:g.leader,players:g.players.map(x=>({id:x.id,name:x.p.name,online:x.socket?.readyState===1,unlocked:x.p.unlocked}))},run})
}
const broadcast=g=>g.players.forEach(snapshot)
function solo(s){
 s.group={players:[s],leader:s.id,code:null,run:null,touched:Date.now()}
}
function leave(s){
 const g=s.group
 if(g.run)throw new Error('Encerre a expedição antes de sair da sala.')
 if(g.code){
  g.players=g.players.filter(x=>x!==s)
  if(!g.players.length)parties.delete(g.code)
  else{if(g.leader===s.id)g.leader=g.players[0].id;broadcast(g)}
 }
 solo(s)
}
const known=new Set(['name','class','mission','deliver','rest','food','drink','buy','recruit','dismiss','support','recruitSupport','hatch','withdraw','deposit','incubate','equip','move','return','next','turn','quick','pickup','bait','tame','balance','attack','defend','potion','skill','monster','discard'])
function handle(s,a){
 const g=s.group
 if(a.type==='create'){
  leave(s)
  let c
  do{c=code()}while(parties.has(c))
  s.group.code=c;parties.set(c,s.group);broadcast(s.group);return
 }
 if(a.type==='join'){
  const dest=typeof a.code==='string'&&parties.get(a.code.trim().toUpperCase())
  if(dest===g)return
  if(!dest||dest.run||dest.players.length>=4)throw new Error('Sala cheia, em expedição ou inexistente.')
  leave(s)
  dest.players.push(s);s.group=dest;dest.touched=Date.now();broadcast(dest);return
 }
 if(a.type==='leave'){leave(s);snapshot(s);return}
 if(a.type==='dismissResult'){
  if(g.run?.ended&&g.leader===s.id){g.run=null;broadcast(g)}
  return
 }
 const saved=g.players.map(x=>[x,x.p])
 const oldRun=g.run
 g.run=structuredClone(g.run)
 for(const x of g.players)x.p=structuredClone(x.p)
 try{
  let msg
  if(a.type==='start'){
   if(g.run||g.leader!==s.id)throw new Error('O anfitrião inicia a expedição.')
   if(g.players.some(x=>x.socket?.readyState!==1))throw new Error('Aguarde todos voltarem à sala.')
   g.run=start(members(g),s.id,a.index,!g.code)
  }
  else if(!known.has(a.type))throw new Error('Comando inválido.')
  else if(g.run&&!g.run.ended)act(g.run,members(g),s.id,a)
  else if(g.run?.ended)throw new Error('Aguarde o anfitrião voltar à guilda.')
  else msg=prepare(s.p,a)
  if(a.type!=='move'&&(a.type!=='balance'||!g.run.tame))persist(g)
  if(msg)send(s,{type:'notice',msg})
 }catch(e){g.run=oldRun;for(const [x,p] of saved)x.p=p;throw e}
 g.touched=Date.now();broadcast(g)
}
ws.on('connection',socket=>{
 let s
 let lastMove=0
 socket.on('error',()=>{})
 socket.on('message',buf=>{
  try{
   const a=JSON.parse(buf)
   if(!a||typeof a.type!=='string')throw new Error('Comando inválido.')
   for(const key of ['index','dx','dy','dir'])if(a[key]!==undefined&&!Number.isSafeInteger(a[key]))throw new Error('Comando inválido.')
   for(const key of ['name','target','code'])if(a[key]!==undefined&&(typeof a[key]!=='string'||a[key].length>100))throw new Error('Comando inválido.')
   if(!s){
    if(a.type!=='hello')throw new Error('Sessão indisponível.')
    let token=typeof a.token==='string'&&/^[a-f0-9]{48}$/.test(a.token)?a.token:null
    const record=token?load.get(token):null
    if(!record)token=randomBytes(24).toString('hex')
    s=sessions.get(token)
    if(s){
     const old=s.socket;s.socket=socket;old?.close(1000,'Sessão retomada')
     const actor=s.group.run?.actors.find(x=>x.id===s.id)
     if(actor)actor.offline=false
    }else{
     s={id:id(),token,p:record?JSON.parse(record.state):profile(),socket}
     solo(s);sessions.set(token,s);persist(s.group)
    }
    send(s,{type:'hello',token});broadcast(s.group);return
   }
   if(s.socket!==socket)return
   if(a.type==='move'){
    const now=Date.now()
    if(now-lastMove<85)return
    lastMove=now
   }
   handle(s,a)
  }catch(e){send({socket},{type:'notice',msg:e.message,error:true})}
 })
 socket.on('close',()=>{
  if(!s||s.socket!==socket)return
  const g=s.group
  if(g.run&&!g.run.ended){
   disconnectTurn(g.run,members(g),s.id)
   persist(g)
  }
  g.touched=Date.now();broadcast(g)
 })
})
setInterval(()=>{
 const now=Date.now()
 for(const g of new Set([...sessions.values()].map(s=>s.group))){
  if(g.run?.tame&&now-g.run.tame.start>14500){
   g.run.tame=null
   g.run.log.unshift('A criatura escapou da montaria.')
   g.run.log=g.run.log.slice(0,8)
   broadcast(g)
  }
 }
},1000).unref()
setInterval(()=>{
 const cutoff=Date.now()-30*60*1000
 for(const [token,s] of sessions){
  if(s.group.touched<cutoff&&s.group.players.every(x=>x.socket?.readyState!==1)){
   sessions.delete(token)
   if(s.group.code)parties.delete(s.group.code)
  }
 }
},60000).unref()
const port=Number(process.env.PORT||8787)
service.listen(port,process.env.GUILDA_HOST||'0.0.0.0',()=>console.log('Guilda das Dimensões em http://localhost:'+service.address().port))
