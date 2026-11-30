import { test } from 'node:test'
import assert from 'node:assert/strict'
import { classes, dimensions, encounterEnemies, species } from '../src/shared/content.js'
import { act, add, capacity, prepare, profile, room, start } from '../src/shared/game.js'

const move=(run,profiles,x,y)=>{
 const actor=run.actors[0]
 const queue=[[actor.x,actor.y,[]]], seen=new Set()
 for(const [cx,cy,path] of queue){
  if(cx===x&&cy===y){
   for(const [dx,dy] of path)act(run,profiles,'one',{type:'move',dx,dy})
   assert.deepEqual([actor.x,actor.y],[x,y])
   return
  }
  const key=cx+','+cy
  if(seen.has(key))continue
  seen.add(key)
  for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){
   const nx=cx+dx,ny=cy+dy
   if(nx<1||nx>18||ny<1||ny>9||run.room.blocks.some(([bx,by])=>bx===nx&&by===ny))continue
   if(run.dimension===4&&run.room.index===1&&ny===5&&nx>=7&&nx<=11)continue
   queue.push([nx,ny,[...path,[dx,dy]]])
  }
 }
 throw new Error('Caminho indisponível')
}
function defeatEncounter(run,profiles){
 let limit=60
 while(run.battle&&limit--){
  const targets=run.room.objects.filter(o=>o.hp>0&&run.battle.ids.includes(o.id))
  const target=targets.find(x=>x.totem)||targets[0]
  const actor=run.actors[run.battle.turn]
  const type=actor.hp<32&&profiles.one.inventory.some(i=>i.name==='Poção Rubra')?'potion':'attack'
  act(run,profiles,'one',{type,target:target.id})
 }
 assert.ok(limit>0)
 assert.equal(run.ended,false)
}

test('catálogo completo, subclasses distintas e chefes fora da coleção',()=>{
 assert.equal(dimensions.length,6)
 assert.equal(Object.keys(species).length,51)
 assert.equal(Object.keys(classes).length,6)
 const skills=Object.values(classes).flatMap(subs=>{
  assert.equal(Object.keys(subs).length,3)
  return Object.values(subs).flatMap(list=>{assert.equal(list.length,4);return list})
 })
 assert.equal(new Set(skills.map(s=>s.name)).size,72)
 assert.equal(species['Dragão de Escória'].method,'ninho')
 for(const d of dimensions)assert.equal(species[d.boss],undefined)
})

test('slots, baú, bolsa, recrutamento e incubação persistem pelas ações normais',()=>{
 const p=profile()
 assert.equal(capacity(p),20)
 prepare(p,{type:'buy',name:'Bolsa de Couro'})
 prepare(p,{type:'equip',index:3})
 assert.equal(capacity(p),30)
 while(add(p,'Fragmento de Osso')){}
 assert.equal(p.inventory.length,30)
 for(let i=0;i<29;i++)prepare(p,{type:'deposit',index:0})
 assert.equal(p.chest.length,29)
 prepare(p,{type:'withdraw',index:0})
 assert.equal(p.chest.length,28)
 prepare(p,{type:'recruit',name:'Atirador de Elite'})
 prepare(p,{type:'recruitSupport',target:'Atirador de Elite',name:'Corvo de Ossos'})
 assert.equal(p.recruits.length,1)
 add(p,{name:'Ovo de Escória',creature:'Dragão de Escória'})
 prepare(p,{type:'incubate',index:p.inventory.length-1},100)
 assert.throws(()=>prepare(p,{type:'hatch',index:0},200),/crescendo/)
 prepare(p,{type:'hatch',index:0},30100)
 assert.ok(p.collection.includes('Dragão de Escória'))
})

test('doma, isca e itens coletados sobrevivem à derrota',()=>{
 const p=profile(), profiles={one:p}
 const run=start(profiles,'one',0,true)
 move(run,profiles,6,5)
 act(run,profiles,'one',{type:'quick',target:'weak'})
 act(run,profiles,'one',{type:'pickup',target:run.room.objects.find(o=>o.name==='Fragmento de Osso').id})
 move(run,profiles,16,5)
 act(run,profiles,'one',{type:'next'})
 move(run,profiles,7,4)
 act(run,profiles,'one',{type:'turn',target:'guardA'})
 run.actors[0].weapon=30
 defeatEncounter(run,profiles)
 move(run,profiles,16,5)
 act(run,profiles,'one',{type:'next'})
 move(run,profiles,13,5)
 act(run,profiles,'one',{type:'bait',target:'small'})
 assert.ok(p.collection.includes('Aranha de Urna'))
 move(run,profiles,10,5)
 act(run,profiles,'one',{type:'turn',target:'mount'})
 const mount=run.room.objects.find(o=>o.id==='mount')
 mount.hp=10
 act(run,profiles,'one',{type:'tame',target:'mount'},1000)
 for(let i=1;run.tame&&i<40;i++){
  const t=run.tame, elapsed=i*250
  const projection=t.meter+Math.sin(elapsed/420+t.phase)*t.difficulty*6
  act(run,profiles,'one',{type:'balance',dir:projection>50?-1:1},1000+elapsed)
 }
 assert.ok(p.collection.includes(mount.name))
 move(run,profiles,16,5)
 act(run,profiles,'one',{type:'next'})
 move(run,profiles,11,5)
 act(run,profiles,'one',{type:'turn',target:'boss'})
 run.actors[0].hp=1
 run.actors[0].weapon=0
 for(let i=0;i<12&&!run.ended;i++)act(run,profiles,'one',{type:'attack',target:'boss'})
 assert.equal(run.ended,true)
 assert.ok(p.inventory.some(x=>x.name==='Fragmento de Osso'))
 assert.ok(p.collection.includes(mount.name))
})

test('as seis missões abrem os portais em ordem e permitem concluir a campanha',()=>{
 const p=profile(), profiles={one:p}
 assert.throws(()=>start(profiles,'one',1,true),/Portal fechado/)
 for(const name of ['Atirador de Elite','Piromante','Duelista'])prepare(p,{type:'recruit',name})
 for(const d of dimensions){
  prepare(p,{type:'mission',index:d.id})
  prepare(p,{type:'rest'})
  const run=start(profiles,'one',d.id,true)
  move(run,profiles,16,5)
  act(run,profiles,'one',{type:'next'})
  move(run,profiles,8,4)
  act(run,profiles,'one',{type:'turn',target:'guardA'})
  defeatEncounter(run,profiles)
  move(run,profiles,16,8)
  act(run,profiles,'one',{type:'next'})
  move(run,profiles,16,5)
  act(run,profiles,'one',{type:'next'})
  move(run,profiles,11,5)
  act(run,profiles,'one',{type:'turn',target:'boss'})
  defeatEncounter(run,profiles)
  move(run,profiles,14,5)
  act(run,profiles,'one',{type:'pickup',target:run.room.objects.find(o=>o.name===d.relic).id})
  act(run,profiles,'one',{type:'return'})
  prepare(p,{type:'deliver'})
 }
 assert.equal(p.finished,true)
 assert.equal(p.unlocked,5)
})

test('cinco inimigos distintos de cada dimensão aparecem na sua expedição',()=>{
 assert.equal(new Set(encounterEnemies.flat()).size,30)
 for(const d of dimensions){
  const encountered=[0,1,2].flatMap(i=>room(d.id,i).objects)
  const named=encountered.filter(o=>o.kind==='enemy'&&!o.mount&&!o.totem)
  assert.equal(named.length,5)
  assert.deepEqual(new Set(named.map(o=>o.name)),new Set(encounterEnemies[d.id]))
  assert.equal(named.filter(o=>o.weak).length,2)
 }
})
