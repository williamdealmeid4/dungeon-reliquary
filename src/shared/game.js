import { randomInt } from 'node:crypto'
import { dimensions, species, classes, items, material, encounterEnemies } from './content.js'

export const maxHp = 88
const starters = ['Corvo de Ossos','Rato Candelabro','Morcego de Véu']
const pick = list => list[randomInt(list.length)]
const clamp = (n,a,b) => Math.max(a,Math.min(b,n))
export const capacity = p => items[p.bag]?.value || 20
export function profile() {
 return {name:'Explorador',sub:'Duelista',coins:85,fame:0,hp:maxHp,unlocked:0,finished:false,mission:null,objective:null,inventory:[{name:'Poção Rubra'},{name:'Poção Rubra'},{name:'Isca de Osso'}],chest:[],incubator:[],collection:['Corvo de Ossos'],support:['Corvo de Ossos'],recruits:[],recruitSupport:{},buff:null,weapon:null,armor:null,bag:null}
}
export function add(p,item) {
 if(p.inventory.length>=capacity(p)) return false
 p.inventory.push(typeof item==='string'?{name:item}:item)
 return true
}
function collect(p,name) {
 if(p.collection.includes(name)) return false
 p.collection.push(name)
 p.fame+=4
 return true
}
export const rank = p => ['Bronze','Prata','Ouro','Platina','Lenda'][Math.min(4,Math.floor(p.fame/15))]
export const candidates = Object.entries(classes).flatMap(([role,subs],i)=>Object.keys(subs).map((sub,j)=>({id:sub,name:['Ari','Íris','Breno','Nara','Vico','Selene'][i]+['',' do Norte',' da Vigília'][j],role,sub,cost:25+7*j+i*3,fame:j*14+Math.floor(i/3)*6,support:[starters[(i+j)%3]]})))
const classSkills = sub => Object.values(classes).find(group=>Object.hasOwn(group,sub))?.[sub]
function fail(msg){throw new Error(msg)}
export function prepare(p,a,now=Date.now()) {
 const {type,index,name}=a
 if(type==='name'){p.name=String(name||'').trim().slice(0,24)||'Explorador';return}
 if(type==='class'){if(!classSkills(name)) fail('Subclasse inválida.');p.sub=name;return}
 if(type==='mission'){
  if(!Number.isInteger(index)||index<0||index>p.unlocked||!dimensions[index]) fail('Portal fechado.')
  if(p.objective===index) fail('Entregue este contrato primeiro.')
  if(p.objective!==null) fail('Entregue o contrato concluído primeiro.')
  p.mission=index
  return 'Contrato aceito.'
 }
 if(type==='deliver'){
  const d=dimensions[p.mission]
  if(!d||p.objective!==d.id) fail('Objetivo pendente.')
  const relic=p.inventory.findIndex(i=>i.name===d.relic)
  if(relic<0) fail('Traga o item da missão na mochila.')
  p.inventory.splice(relic,1)
  p.coins+=40+d.id*15;p.fame+=12
  if(d.id===5) p.finished=true
  else p.unlocked=Math.max(p.unlocked,d.id+1)
  p.objective=null;p.mission=null
  return d.id===5?'Campanha concluída!':'Contrato entregue. '+dimensions[d.id+1].name+' disponível.'
 }
 if(type==='rest'){p.hp=maxHp;return 'Você descansou.'}
 if(type==='food'||type==='drink'){
  if(p.coins<6) fail('Você precisa de 6 moedas.')
  p.coins-=6;p.buff=type
  return type==='food'?'Ensopado: +12 de vida na próxima expedição.':'Hidromel: +4 de dano na próxima expedição.'
 }
 if(type==='buy'){
  const prices={'Poção Rubra':7,'Bolsa de Couro':30,'Espada de Ferro':18,'Cota Reforçada':18,...Object.fromEntries(Object.values(species).filter(s=>s.bait).map(s=>[s.bait,9]))}
  if(!Object.hasOwn(prices,name)||p.coins<prices[name]) fail('Moedas insuficientes.')
  if(!add(p,name)) fail('Mochila cheia.')
  p.coins-=prices[name];return 'Comprado.'
 }
 if(type==='recruit'||type==='dismiss'){
  const recruit=candidates.find(c=>c.id===name)
  if(!recruit) fail('Explorador desconhecido.')
  if(type==='dismiss'){p.recruits=p.recruits.filter(r=>r!==name);return 'Explorador dispensado.'}
  if(p.recruits.length>=3||p.recruits.includes(name)||p.fame<recruit.fame||p.coins<recruit.cost) fail('Recrutamento indisponível.')
  p.coins-=recruit.cost;p.recruits.push(name);return recruit.name+' entrou na party.'
 }
 if(type==='recruitSupport'){
  if(!p.recruits.includes(a.target))fail('Explorador indisponível.')
  const recruit=candidates.find(r=>r.id===a.target)
  if(!p.collection.includes(name)&&!recruit.support.includes(name))fail('Espécie indisponível.')
  p.recruitSupport??={}
  const list=p.recruitSupport[a.target]||recruit.support.slice()
  if(list.includes(name))p.recruitSupport[a.target]=list.filter(n=>n!==name)
  else{
   if(list.length>=3)fail('Limite de três monstros por aliado.')
   p.recruitSupport[a.target]=[...list,name]
  }
  return
 }
 if(type==='support'){
  if(!p.collection.includes(name)) fail('Espécie indisponível.')
  if(p.support.includes(name)) p.support=p.support.filter(s=>s!==name)
  else {if(p.support.length>=3) fail('O limite é de três monstros.');p.support.push(name)}
  return
 }
 if(type==='hatch'){
  const entry=p.incubator[index]
  if(!entry||now<entry.ready) fail('Ainda está crescendo.')
  p.incubator.splice(index,1)
  collect(p,entry.creature)
  return entry.creature+' entrou na coleção!'
 }
 if(type==='withdraw'){
  const item=p.chest[index]
  if(!item||!add(p,item)) fail('Não foi possível retirar. Confira a mochila.')
  p.chest.splice(index,1);return
 }
 const entry=Number.isInteger(index)&&p.inventory[index]
 if(!entry) fail('Item indisponível.')
 const item=items[entry.name]
 if(type==='deposit'){p.chest.push(entry);p.inventory.splice(index,1);return}
 if(type==='incubate'&&(item.kind==='ovo'||item.kind==='filhote')){
  p.incubator.push({creature:entry.creature,kind:item.kind,ready:now+(item.kind==='ovo'?30000:20000)})
  p.inventory.splice(index,1);return 'Instalado no berçário.'
 }
 if(type==='equip'){
  const key={arma:'weapon',armadura:'armor',bolsa:'bag'}[item.kind]
  if(!key) fail('Este item não pode ser equipado.')
  const old=p[key]
  p[key]=entry.name;p.inventory.splice(index,1)
  if(old) p.inventory.push({name:old})
  return 'Equipado.'
 }
 fail('Ação indisponível.')
}

const terrain=[
 [[7,3],[12,7]],[[6,3],[10,6],[13,5]],[[5,6],[9,2],[13,7]],[[8,3],[8,4],[8,6],[8,7]],[[6,4],[6,6],[12,4],[12,6]],[[7,3],[8,3],[11,7],[12,7]]
]
export const positions={width:20,height:11}
const entity=(id,kind,name,x,y,extra={})=>({id,kind,name,x,y,...extra})
const enemy=(id,name,x,y,hp,power,extra={})=>entity(id,'enemy',name,x,y,{hp,maxHp:hp,power,...extra})
export function room(dimension,index) {
 const d=dimensions[dimension]; const power=7+dimension*3
 const objects=[]
 const [patrol,guardA,guardB,scout,hunter]=encounterEnemies[dimension]
 if(index===0){
  objects.push(enemy('weak',patrol,8,5,10+dimension*3,power,{weak:true}))
  objects.push(enemy('scout',scout,12,7,9+dimension*3,Math.max(3,power-2),{weak:true}))
  objects.push(entity('supply','loot','Poção Rubra',5,7,{item:{name:'Poção Rubra'}}))
 }
 if(index===1){
  objects.push(enemy('guardA',guardA,8,4,26+dimension*6,power))
  objects.push(enemy('guardB',guardB,11,6,24+dimension*6,power))
  if(dimension===0) objects.push(enemy('totem','Totem de Ossos',11,3,22,0,{totem:true}))
 }
 if(index===2){
  objects.push(enemy('hunter',hunter,16,3,31+dimension*6,power+2,{armor:1+dimension}))
  const native=d.species.map(n=>species[n])
  const mount=dimension===0&&randomInt(3)!==0?species['Mastim de Cripta']:dimension===1&&randomInt(3)!==0?species['Javali Mutante']:pick(native.filter(s=>s.method==='doma'))
  const rare=native.find(s=>s.method==='isca')
  objects.push(enemy('mount',mount.name,9,5,30+dimension*7,power,{mount:true}))
  objects.push(entity('small','wild',rare.name,13,3,{bait:rare.bait}))
  if(randomInt(100)<85){
   const kind=randomInt(3)?'Ovo':'Filhote'
   const creature=pick(native.filter(s=>s.method==='incubação'||s.method==='doma')).name
   objects.push(entity('egg','loot',kind,5,3,{item:{name:kind+' • '+d.name,creature}}))
  }
  objects.push(entity('relic','relic',d.relic,15,7))
 }
 if(index===3) objects.push(enemy('boss',d.boss,13,5,68+dimension*22,13+dimension*4,{boss:true}))
 return {index,objects,blocks:terrain[dimension].filter(([x,y])=>!objects.some(o=>o.x===x&&o.y===y)),cleared:index!==3}
}
function actor(id,p,extra={}) {
 const max=maxHp+(p.buff==='food'?12:0)
 return {id,name:p.name,sub:p.sub,support:p.support.slice(),hp:Math.min(max,(p.hp||maxHp)+(p.buff==='food'?12:0)),maxHp:max,x:2,y:5,weapon:items[p.weapon]?.value||0,armor:items[p.armor]?.value||0,power:p.buff==='drink'?4:0,...extra}
}
export function start(profiles,leader,dimension,solo) {
 if(!Number.isInteger(dimension)||!dimensions[dimension]||dimension>profiles[leader].unlocked) fail('Portal fechado.')
 if(Object.values(profiles).some(p=>dimension>p.unlocked)) fail('Todos precisam ter acesso a este portal.')
 const actors=Object.entries(profiles).map(([id,p])=>actor(id,p))
 if(solo){for(const name of profiles[leader].recruits){
  const r=candidates.find(c=>c.id===name)
  actors.push(actor('npc:'+name,{...profile(),...r,support:profiles[leader].recruitSupport?.[name]||r.support},{npc:true}))
 }}
 for(const p of Object.values(profiles)) p.buff=null
 return {dimension,leader,actors,room:room(dimension,0),battle:null,tame:null,log:['Expedição iniciada.'],ended:false}
}
const line=(run,msg)=>{run.log.unshift(msg);run.log=run.log.slice(0,8)}
const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)
function reward(run,profiles,target){
 const d=dimensions[run.dimension]
 const members=Object.entries(profiles)
 if(target.boss){
  run.room.cleared=true
  for(const [id,p] of members){
   p.coins+=22+d.id*8;p.fame+=5
   if(randomInt(100)<35) ground(run,d.rare,13,5,id)
   else ground(run,'Poção Rubra',13,5,id)
   if(p.mission===d.id) ground(run,d.relic,15,5,id,true)
  }
  if(d.id===5&&randomInt(100)<55) ground(run,{name:'Ovo de Escória',creature:'Dragão de Escória'},15,4)
  return
 }
 if(target.totem) return
 for(const [id,p] of members){
  const lootBonus=run.actors.find(a=>a.id===id)?.support.filter(n=>species[n].passive==='coin').length||0
  p.coins+=3+d.id+lootBonus*2
 }
 ground(run,material(d.id),target.x,target.y)
}
function ground(run,value,x,y,owner=null,relic=false){
 const item=typeof value==='string'?{name:value}:value
 run.room.objects.push(entity('drop'+randomInt(1e9),relic?'relic':'loot',item.name,x,y,{item,owner}))
}
function battleStart(run,o){
 const foes=run.room.index===1?run.room.objects.filter(e=>e.kind==='enemy'&&e.hp>0):[o]
 run.battle={ids:foes.map(e=>e.id),turn:0,round:1,fallen:0,last:0}
 for(const a of run.actors){a.fx={};a.used={}}
 for(const e of foes){e.fx={};e.charge=false}
 ensureTurn(run)
 line(run,'Combate por turnos.')
}
const foesOf=run=>run.room.objects.filter(e=>run.battle?.ids.includes(e.id))
const current=run=>run.actors[run.battle?.turn]
function ensureTurn(run){while(current(run)&&(current(run).hp<=0||current(run).offline))run.battle.turn++}
function end(run,profiles,defeated=false){
 run.ended=true;run.battle=null;run.tame=null
 for(const [id,p] of Object.entries(profiles)){
  const a=run.actors.find(a=>a.id===id)
  p.hp=defeated?Math.max(1,Math.floor(maxHp*.3)):clamp(a?.hp||1,1,maxHp)
 }
 line(run,defeated?'A party caiu. Tudo que foi recolhido foi preservado.':'A party retornou à guilda.')
}
function victory(run,profiles){
 if(foesOf(run).some(e=>e.hp>0)) return false
 for(const foe of foesOf(run)) reward(run,profiles,foe)
 run.battle=null
 line(run,'Encontro concluído.')
 return true
}
function damage(run,target,amount,ignore=false){
 const shield=target.fx?.guard||0
 const value=Math.max(1,Math.round(amount-(ignore?0:(target.armor||0)+(target.boss?3:0))))
 const net=Math.max(0,value-shield)
 if(target.fx) target.fx.guard=Math.max(0,shield-value)
 const alive=target.hp>0
 target.hp=Math.max(0,target.hp-net)
 if(alive&&!target.hp&&target.kind==='enemy') run.battle.fallen++
 return net
}
function apply(run,a,e,skill,p){
 const {effect,power,name}=skill
 const enemies=foesOf(run).filter(x=>x.hp>0)
 const team=run.actors.filter(x=>x.hp>0)
 const ally=team.filter(x=>x!==a).sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp)[0]||a
 const fx=a.fx; const ex=e.fx
 let hit=0
 switch(effect){
  case 'guard':fx.guard=power;break
  case 'protect':ally.fx.guard=power;break
  case 'team':for(const x of team)x.fx.guard=power;break
  case 'ward':fx.guard=power;fx.ward=power/2;break
  case 'heal':a.hp=Math.min(a.maxHp,a.hp+power);break
  case 'focus':fx.focus=power;break
  case 'rally':for(const x of team)x.fx.focus=power;break
  case 'taunt':fx.guard=power;fx.taunt=true;break
  case 'mark':ex.mark=power;hit=4;break
  case 'dodge':fx.dodge=true;hit=power;break
  case 'counter':fx.counter=power;fx.guard=power/2;break
  case 'interrupt':ex.stun=true;hit=power;break
  case 'blind':ex.blind=true;hit=power;break
  case 'slow':ex.slow=true;hit=power;break
  case 'break':ex.broken=true;ex.guard=0;hit=power;break
  case 'poison':case 'burn':ex.dot=power;ex.dotTurns=2;hit=5;break
  case 'cloud':for(const x of enemies){x.fx.dot=power;x.fx.dotTurns=2}break
  case 'detonate':hit=power+(ex.dot||0)*2+(ex.mark||0);ex.dot=0;ex.mark=0;break
  case 'shatter':hit=power+(ex.broken?10:0);break
  case 'purge':delete fx.dot;delete fx.weak;delete ex.guard;hit=power;break
  case 'swap':[a.x,ally.x]=[ally.x,a.x];[a.y,ally.y]=[ally.y,a.y];fx.dodge=true;hit=power;break
  case 'echo':hit=power+run.battle.last;break
  case 'area':for(const x of enemies)damage(run,x,power+a.weapon);break
  case 'weaken':ex.slow=true;fx.focus=5;hit=power;break
  case 'last':hit=power+Math.floor((a.maxHp-a.hp)/3);break
  case 'flank':hit=power+(team.length>1?9:0);break
  case 'steal':if(!ex.stolen&&p&&add(p,'Poção Rubra'))ex.stolen=true;hit=power;break
  case 'raise':hit=power+run.battle.fallen*6;break
  case 'drain':hit=power;a.hp=Math.min(a.maxHp,a.hp+Math.ceil(power/2));break
  case 'link':ex.link=enemies.find(x=>x!==e)?.id;hit=power;break
  case 'sacrifice':a.hp=Math.max(1,a.hp-9);fx.focus=power;break
  case 'form':fx.form=2;fx.guard=power;break
  case 'rupture':hit=power+(fx.form?12:0);fx.form=0;break
  default:hit=power
 }
 if(hit){
  hit+=a.weapon+a.power+(fx.focus||0)+(fx.form?7:0)+(ex.mark||0)
  hit+=a.support.filter(n=>species[n].passive==='power').length*2
  fx.focus=0;ex.mark=0
  const value=damage(run,e,hit,effect==='pierce'||ex.broken)
  run.battle.last=value
  const linked=enemies.find(x=>x.id===ex.link)
  if(linked)damage(run,linked,value/2)
  line(run,a.name+' usou '+name+' e causou '+value+' de dano.')
 } else line(run,a.name+' usou '+name+'.')
}
function round(run,profiles){
 const battle=run.battle
 for(const e of foesOf(run)){
  if(!e.hp||e.totem) continue
  if(e.fx.dotTurns>0){damage(run,e,e.fx.dot,true);e.fx.dotTurns--;if(!e.hp)continue}
  if(e.fx.stun){e.fx.stun=false;e.charge=false;line(run,e.name+' perdeu a ação.');continue}
  const living=run.actors.filter(a=>a.hp>0)
  if(!living.length)break
  if(e.boss&&!e.charge&&battle.round%3===1){
   e.charge=true;e.fx.guard=8;line(run,e.name+' prepara um golpe pesado!')
   if(run.dimension===0&&battle.round===1){
    const minion=enemy('summoned','Esqueleto Invocado',12,4,15,5)
    minion.fx={}
    run.room.objects.push(minion);battle.ids.push(minion.id)
    line(run,'O Guardião invocou um esqueleto.')
   }
   continue
  }
  const target=living.find(a=>a.fx.taunt)||living[(battle.round+e.x)%living.length]
  const fx=target.fx
  if(fx.dodge||e.fx.blind&&randomInt(2)===0){fx.dodge=false;line(run,target.name+' esquivou.');continue}
  if(!fx.passguard&&target.support.some(n=>species[n].passive==='guard')){
   fx.passguard=true;fx.guard=(fx.guard||0)+6;line(run,'Um companheiro protegeu '+target.name+'.')
  }
  const amount=damage(run,target,(e.power+(e.charge?12:0))*(e.fx.slow?.55:1))
  line(run,e.name+' causou '+amount+' de dano em '+target.name+'.')
  if(target.hp>0&&target.hp<target.maxHp/2&&!fx.passheal&&target.support.some(n=>species[n].passive==='heal')){
   fx.passheal=true;target.hp=Math.min(target.maxHp,target.hp+10);line(run,'Um companheiro recuperou 10 de vida.')
  }
  if(fx.counter){damage(run,e,fx.counter);fx.counter=0}
  fx.taunt=false;e.charge=false;e.fx.slow=false;e.fx.blind=false
 }
 if(run.room.objects.some(o=>o.totem&&o.hp>0)){
  for(const e of foesOf(run))if(!e.hp&&!e.totem){e.hp=Math.ceil(e.maxHp/2);line(run,'O totem remontou '+e.name+'.')}
 }
 for(const a of run.actors){
  if(a.fx.form)a.fx.form--
  if(a.fx.ward){a.fx.guard=Math.max(a.fx.guard||0,a.fx.ward);a.fx.ward=0}
 }
 if(run.actors.every(a=>!a.hp)){end(run,profiles,true);return}
 if(victory(run,profiles))return
 battle.round++;battle.turn=0;ensureTurn(run)
}
function next(run,profiles){
 if(victory(run,profiles))return
 run.battle.turn++;ensureTurn(run)
 if(!current(run))round(run,profiles)
}
export function act(run,profiles,id,a,now=Date.now()){
 const p=profiles[id]
 const own=run.actors.find(x=>x.id===id)
 const o=run.room.objects.find(x=>x.id===a.target&&(!x.owner||x.owner===id))
 if(!own||!p||run.ended)fail('Expedição encerrada.')
 if(run.tame){
  const t=run.tame
  if(a.type!=='balance'||id!==t.owner)fail('Aguarde a tentativa de doma.')
  if(now-t.last<220)fail('Aguarde o marcador se mover.')
  const elapsed=now-t.start
  if(elapsed>14500){run.tame=null;line(run,'A criatura escapou da montaria.');return}
  if(a.dir!==-1&&a.dir!==1)fail('Comando de equilíbrio inválido.')
  const wobble=Math.sin(elapsed/420+t.phase)*t.difficulty*6
  t.meter+=a.dir*12+wobble
  t.last=now
  if(t.meter<0||t.meter>100){run.tame=null;line(run,'Você caiu da montaria.');return}
  if(t.meter>=33&&t.meter<=67)t.score++
  if(t.score>=Math.ceil(5+t.difficulty)){
   const target=run.room.objects.find(x=>x.id===t.target)
   collect(p,target.name)
   run.room.objects=run.room.objects.filter(x=>x!==target)
   run.tame=null;run.battle=null;line(run,target.name+' foi domado!')
  }
  return
 }
 if(run.battle){
  const turn=current(run)
  if(!turn||turn.id!==id&&!(turn.npc&&run.leader===id)) fail('Aguarde seu turno.')
  const e=o?.hp&&run.battle.ids.includes(o.id)?o:foesOf(run).find(x=>x.hp>0)
  if(a.type==='tame'){
   if(!e.mount||e.hp>e.maxHp*.6&&!e.fx.broken)fail('Enfraqueça a criatura ou quebre a guarda.')
   run.tame={owner:id,target:e.id,phase:randomInt(100)/10,score:0,meter:50,start:now,last:0,difficulty:Math.max(.7,species[e.name].difficulty-(e.fx.slow?.6:0))}
   return
  }
  if(a.type==='attack')apply(run,turn,e,{name:'Ataque',effect:'hit',power:13},p)
  else if(a.type==='defend')apply(run,turn,e,{name:'Defender',effect:'guard',power:18},p)
  else if(a.type==='potion'){
   const i=p.inventory.findIndex(i=>i.name==='Poção Rubra')
   if(i<0)fail('Sem poções.')
   p.inventory.splice(i,1);apply(run,turn,e,{name:'Poção Rubra',effect:'heal',power:24},p)
  }
  else if(a.type==='skill'||a.type==='monster'){
   const s=a.type==='skill'?classSkills(turn.sub)[a.index]:species[turn.support[a.index]]
   if(!s||a.type==='monster'&&!s.active)fail('Habilidade indisponível.')
   const key=a.type+':'+a.index
   if((turn.used[key]||0)>=run.battle.round)fail('Habilidade em recarga.')
   turn.used[key]=run.battle.round+1
   apply(run,turn,e,a.type==='skill'?s:{name:s.name,effect:s.active,power:14},p)
  }
  else fail('Escolha uma ação de batalha.')
  next(run,profiles);return
 }
 if(own.hp<=0&&a.type!=='return')fail('Seu explorador está caído.')
 if(a.type==='discard'){
  const item=p.inventory[a.index]
  if(!item)fail('Item indisponível.')
  if(items[item.name].kind==='missão')fail('Deixe o item de missão no baú da base.')
  p.inventory.splice(a.index,1);ground(run,item,own.x,own.y,id);return
 }
 if(a.type==='move'){
  const x=own.x+a.dx,y=own.y+a.dy
  if(!Number.isInteger(a.dx)||!Number.isInteger(a.dy)||Math.abs(a.dx)+Math.abs(a.dy)!==1)fail('Movimento inválido.')
  if(x<1||x>18||y<1||y>9||run.room.blocks.some(([bx,by])=>bx===x&&by===y))return
  own.x=x;own.y=y
  if(run.room.index===1&&run.dimension===3&&y===5&&[8,9].includes(x)){
   own.hp=Math.max(1,own.hp-3);line(run,'A correnteza atingiu '+own.name+'.')
  }
  if(run.room.index===1&&run.dimension===4&&x>=7&&x<=11&&y===5){
   own.y=7;line(run,'Uma rajada empurrou '+own.name+'.')
  }
  if(run.room.index===1&&run.dimension===5&&x>=8&&x<=11&&y===5){
   own.hp=Math.max(1,own.hp-6);line(run,'O calor da lava atingiu '+own.name+'.')
  }
  return
 }
 if(a.type==='return'){
  if(id!==run.leader)fail('Só o anfitrião pode encerrar a expedição.')
  end(run,profiles);return
 }
 if(a.type==='next'){
  if(id!==run.leader||own.x<16||run.room.index===3)fail('Aproxime-se da saída leste.')
  if(run.room.index===1&&run.room.objects.some(e=>e.kind==='enemy'&&e.hp>0))fail('Derrote os guardiões da passagem.')
  run.room=room(run.dimension,run.room.index+1)
  for(const actor of run.actors){actor.x=2;actor.y=5}
  return
 }
 if(!o||distance(own,o)>2)fail('Aproxime-se do alvo.')
 if(a.type==='turn'&&o.kind==='enemy'&&o.hp>0){battleStart(run,o);return}
 if(a.type==='quick'&&o.weak&&o.hp>0){
  if(now-(own.lastQuick||0)<380)fail('Aguarde o próximo golpe.')
  own.lastQuick=now;o.hp=Math.max(0,o.hp-14-own.weapon)
  if(o.hp)own.hp=Math.max(1,own.hp-o.power)
  else reward(run,profiles,o)
  line(run,o.hp?'Golpe rápido acertou '+o.name+'.':o.name+' caiu.');return
 }
 if(a.type==='pickup'&&(o.kind==='loot'||o.kind==='relic')){
  if(o.kind==='relic'){
   if(p.mission!==run.dimension||p.objective===run.dimension)fail('Contrato ausente ou objetivo já obtido.')
   if(run.room.index!==3){line(run,'Objetivo localizado. Derrote o chefe e recolha o item na câmara.');return}
  }
  const item=o.item||{name:o.name}
  if(!add(p,item))fail('Mochila cheia. O item ficou no chão.')
  if(o.kind==='relic')p.objective=run.dimension
  run.room.objects=run.room.objects.filter(x=>x!==o);line(run,p.name+' recolheu '+item.name+'.');return
 }
 if(a.type==='bait'&&o.kind==='wild'){
  const index=p.inventory.findIndex(i=>i.name===o.bait)
  if(index<0)fail('Você precisa de '+o.bait+'.')
  p.inventory.splice(index,1);collect(p,o.name)
  run.room.objects=run.room.objects.filter(x=>x!==o);line(run,o.name+' entrou na coleção!');return
 }
 fail('Interação indisponível.')
}
export function disconnectTurn(run,profiles,id){
 const actor=run?.actors.find(a=>a.id===id)
 if(actor)actor.offline=true
 if(run?.tame?.owner===id)run.tame=null
 if(run?.battle&&current(run)?.id===id&&run.actors.some(a=>a.hp>0&&!a.offline))next(run,profiles)
}
