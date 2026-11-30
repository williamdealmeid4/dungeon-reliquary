import {dimensions,classes,items,species,effectLabels} from '/content.js'
import {creatureArtPath, render} from '/pixel-art.js'

const $=id=>document.getElementById(id)
const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))
const different=()=>Math.random().toString(36).slice(2)
const localKey='guilda-das-dimensoes-perfil'
const channel='guilda-das-dimensoes-aba'
const tabId=different()
let token=localStorage.getItem(localKey)||''
let socket,state,view='guilda',slot=-1,selected=null,noticeTimer
let reconnectTimer,deliberate=false,waiting=false
let actions=[]
const controls=$('controls'),panel=$('panel'),canvas=$('map')
const tabs={'guilda':'Guilda','taverna':'Taverna','base':'Base','mochila':'Mochila','party':'Party online'}
const peer=typeof BroadcastChannel==='function'?new BroadcastChannel(channel):null
peer?.addEventListener('message',({data})=>{
 if(data.type==='who'&&data.token&&data.token===token&&socket?.readyState===1)peer.postMessage({type:'taken',for:data.from})
 if(data.type==='taken'&&data.for===tabId&&waiting){token='';sessionStorage.removeItem(localKey)}
})
if(sessionStorage.getItem(localKey))token=sessionStorage.getItem(localKey)
function connect(){
 clearTimeout(reconnectTimer)
 const wsProtocol=location.protocol==='https:'?'wss:':'ws:'
 socket=new WebSocket(wsProtocol+'//'+location.host+'/play')
 socket.addEventListener('open',()=>socket.send(JSON.stringify({type:'hello',token})))
 socket.addEventListener('message',({data})=>{
  const message=JSON.parse(data)
  if(message.type==='hello'){
   token=message.token
   if(!localStorage.getItem(localKey))localStorage.setItem(localKey,token)
   sessionStorage.setItem(localKey,token)
   $('online').textContent='● Conectado';$('online').classList.remove('off')
  }
  if(message.type==='notice')notice(message.msg,message.error)
  if(message.type==='state'){
   const previous=state?.run?.room?.index
   state=message
   if(previous!==state.run?.room?.index)selected=null
   renderUI()
  }
 })
 socket.addEventListener('close',({reason})=>{
  $('online').classList.add('off')
  $('online').textContent='● Reconectando'
  deliberate=reason==='Sessão retomada'
  if(!deliberate)reconnectTimer=setTimeout(connect,900)
  else notice('O perfil foi aberto em outra aba. Recarregue para jogar aqui.',true)
 })
}
if(peer&&token){
 waiting=true
 peer.postMessage({type:'who',token,from:tabId})
 setTimeout(()=>{waiting=false;connect()},130)
}else connect()
function send(type,values={}){
 if(socket?.readyState!==1){notice('Aguardando conexão.',true);return}
 socket.send(JSON.stringify({type,...values}))
}
function notice(text,error=false){
 clearTimeout(noticeTimer);$('notice').textContent=text;$('notice').classList.toggle('error',error)
 noticeTimer=setTimeout(()=>$('notice').textContent='',3700)
}
function button(text,action,{cls='',disabled=false,title=''}={}){
 const id=actions.push(action)-1
 return '<button type="button" data-action="'+id+'" class="'+cls+'"'+(disabled?' disabled':'')+' title="'+escape(title)+'">'+escape(text)+'</button>'
}
const command=(label,type,data={},options={})=>button(label,()=>send(type,data),options)
const section=(title,body)=>'<section><h3>'+escape(title)+'</h3>'+body+'</section>'
const meta=text=>'<p class="meta">'+escape(text)+'</p>'
const row=(name,description,action='')=>'<div class="row"><div><strong>'+escape(name)+'</strong>'+(description?meta(description):'')+'</div>'+action+'</div>'
const meter=(value,max,label='Vida')=>'<meter class="hp" min="0" max="'+max+'" value="'+value+'" aria-label="'+escape(label)+'"></meter>'
function scroll(body){return '<div class="scroll">'+body+'</div>'}
function missionPanel(p,leader){
 const next=dimensions[p.unlocked]
 const chosen=dimensions[p.mission]
 const mission=chosen||next
 let body=meta(p.finished?'Campanha concluída. Os portais continuam abertos.':'Derrote '+mission.boss+' e traga '+mission.relic.toLowerCase()+' à guilda.')
 if(!p.finished||chosen){
  body+=row(mission.mission,p.objective===mission.id?'Pronta para entrega':chosen?'Contrato aceito':'Contrato disponível',chosen?command('Entregar','deliver',{}, {disabled:p.objective!==mission.id,cls:'primary'}):command('Aceitar','mission',{index:next.id},{cls:'primary'}))
 }
 return section('Quadro de missões',body)+section('Portais',dimensions.map(d=>row(d.name,d.id>p.unlocked?'Fechado · conclua a missão anterior':'Acesso liberado',command('Entrar','start',{index:d.id},{disabled:d.id>p.unlocked||!leader,cls:d.id===p.unlocked?'primary':''}))).join(''))
}
function tavern(p){
 return section('Taverna',row('Descanso','Recupera toda a vida.',command('Descansar','rest'))+row('Ensopado da guilda','6 moedas · +12 de vida na próxima expedição',command('Comer','food'))+row('Hidromel','6 moedas · +4 de dano na próxima expedição',command('Beber','drink'))+(p.buff?meta(p.buff==='food'?'Ensopado preparado.':'Hidromel preparado.'):''))+
 section('Suprimentos',scroll([['Bolsa de Couro',30],['Poção Rubra',7],['Espada de Ferro',18],['Cota Reforçada',18],...Object.values(species).filter(s=>s.bait).map(s=>[s.bait,9])].map(([name,cost])=>row(name,cost+' moedas',command('Comprar','buy',{name}))).join('')))
}
function player(p){
 const options=Object.entries(classes).map(([role,subs])=>'<optgroup label="'+escape(role)+'">'+Object.keys(subs).map(sub=>'<option'+(sub===p.sub?' selected':'')+'>'+escape(sub)+'</option>').join('')+'</optgroup>').join('')
 return section('Explorador', '<form id="rename" class="tools"><input name="name" aria-label="Nome do explorador" maxlength="24" value="'+escape(p.name)+'"><button>Salvar</button></form><label class="row">Subclasse <select id="class-choice">'+options+'</select></label>'+
 Object.values(classes).find(c=>c[p.sub])[p.sub].map(s=>row(s.name,effectLabels[s.effect])).join(''))
}
const starters=['Corvo de Ossos','Rato Candelabro','Morcego de Véu']
const recruitList=Object.entries(classes).flatMap(([role,subs],i)=>Object.keys(subs).map((sub,j)=>({id:sub,name:['Ari','Íris','Breno','Nara','Vico','Selene'][i]+['',' do Norte',' da Vigília'][j],role,sub,cost:25+7*j+i*3,fame:j*14+Math.floor(i/3)*6,support:starters[(i+j)%3]})))
function recruits(p){
 const squads=p.recruits.map(sub=>{
  const r=recruitList.find(x=>x.id===sub)
  const loadout=p.recruitSupport?.[sub]||[r.support]
  const options=[...new Set([...p.collection,r.support])]
  return '<details><summary>'+escape(r.name)+' · '+loadout.length+'/3 companheiros</summary>'+
   options.map(n=>row(n,loadout.includes(n)?'Na equipe':'Disponível',command(loadout.includes(n)?'Retirar':'Levar','recruitSupport',{target:sub,name:n},{disabled:!loadout.includes(n)&&loadout.length>=3}))).join('')+'</details>'
 }).join('')
 return section('Recrutamento',meta(p.recruits.length+'/3 aliados recrutados para jogar solo')+scroll(recruitList.filter(r=>p.fame>=r.fame||p.recruits.includes(r.id)).map(r=>row(r.name,r.sub+' · '+r.support, p.recruits.includes(r.id)?command('Dispensar','dismiss',{name:r.id}):command(r.cost+' moedas','recruit',{name:r.id},{disabled:p.recruits.length>=3||p.coins<r.cost}))).join(''))+squads)
}
function party(p){
 const g=state.party
 let body
 if(g.code){
  body='<div class="tools"><code>'+escape(g.code)+'</code>'+button('Copiar código',async()=>{try{await navigator.clipboard.writeText(g.code);notice('Código copiado.')}catch{notice('Código: '+g.code)}})+command('Sair','leave')+'</div>'+
  g.players.map(member=>row(member.name,(member.online?'Conectado':'Desconectado')+(member.id===g.leader?' · Anfitrião':''))).join('')
 }else body='<div class="tools">'+command('Criar sala','create',{}, {cls:'primary'})+'</div><form id="join" class="tools"><input name="code" aria-label="Código da sala" placeholder="Código da sala" maxlength="8" required><button>Entrar</button></form>'+meta('Até quatro jogadores. Compartilhe o código com amigos que tenham acesso ao mesmo servidor.')
 return section(g.code?'Sala privada · '+g.players.length+'/4':'Cooperativo online',body)+recruits(p)+player(p)
}
function collection(p){
 const descriptions=Object.values(species).map(s=>{
  const found=p.collection.includes(s.name)
  const effect=found?(s.active?'Ativa · '+effectLabels[s.active]+' • ':'')+'Passiva · '+effectLabels[s.passive]:dimensions[s.dimension].name+' · '+s.method
  const portrait=found?'<img class="creature-portrait" src="'+escape(creatureArtPath(s.name))+'" width="46" height="46" loading="lazy" alt="">':''
  const action=found?command(p.support.includes(s.name)?'Retirar':'Levar','support',{name:s.name},{disabled:!p.support.includes(s.name)&&p.support.length>=3}):''
  return '<div class="row collection-row">'+portrait+'<div><strong>'+escape(found?s.name:'? '+s.name)+'</strong>'+meta(effect)+'</div>'+action+'</div>'
 })
 return section('Berçário',p.incubator.length?p.incubator.map((entry,index)=>{
  const seconds=Math.max(0,Math.ceil((entry.ready-Date.now())/1000))
  return row(entry.kind==='ovo'?'Ovo incubando':'Filhote crescendo',seconds?seconds+' s restantes':'Pronto para revelar',command('Revelar','hatch',{index},{disabled:seconds>0}))
 }).join(''):meta('Use um ovo ou filhote da mochila para começar.'))+
 section('Coleção · '+p.collection.length+'/51',meta(p.support.length+'/3 companheiros em apoio')+scroll(descriptions.join('')))+
 section('Baú · '+p.chest.length+' itens',p.chest.length?scroll(p.chest.map((i,index)=>row(i.name,items[i.name].kind,command('Retirar','withdraw',{index}))).join('')):meta('Espaço ilimitado. Deposite itens pela mochila.'))
}
const icons={consumível:'✚',arma:'⚔',armadura:'⬔',bolsa:'▤',isca:'✿',ovo:'◉',filhote:'◈',material:'◇',missão:'✦'}
function inventory(p,inRun){
 const slotGrid=Array.from({length:p.capacity},(_,index)=>{
  const entry=p.inventory[index]
  return button(entry?icons[items[entry.name].kind]:'·',()=>{slot=index;renderUI()},{cls:'slot '+(entry?'filled ':'')+(index===slot?'selected':''),title:entry?.name||'Slot vazio',disabled:!entry})
 }).join('')
 const entry=p.inventory[slot]
 let selectedItem=''
 if(entry){
  const item=items[entry.name]
  const actions=[]
  if(!inRun){
   actions.push(command('Guardar no baú','deposit',{index:slot}))
   if(['arma','armadura','bolsa'].includes(item.kind))actions.push(command('Equipar','equip',{index:slot}))
   if(['ovo','filhote'].includes(item.kind))actions.push(command('Levar ao berçário','incubate',{index:slot}))
  }else if(item.kind!=='missão'&&!state.run?.battle&&!state.run?.tame)actions.push(command('Deixar no chão','discard',{index:slot}))
  selectedItem=row(entry.name,item.kind)+ '<div class="tools">'+actions.join('')+'</div>'
 }
 return section('Mochila · '+p.inventory.length+'/'+p.capacity,'<div class="grid">'+slotGrid+'</div>'+selectedItem)+section('Equipamento',row('Arma',p.weapon||'Sem arma equipada')+row('Armadura',p.armor||'Sem armadura equipada')+row('Bolsa',p.bag||'Mochila inicial · 20 slots'))
}
const navButtons=entries=>entries.map(([key,label])=>button(label,()=>{view=key;renderUI()},{cls:view===key?'primary':''})).join('')
function usable(run,o){return o.kind!=='enemy'||o.hp>0}
function near(run,o){
 const own=run.actors.find(a=>a.id===state.you)
 return Math.abs(own.x-o.x)+Math.abs(own.y-o.y)<=2
}
function runPanels(run,p,leader){
 if(run.ended)return {body:section('Expedição encerrada',meta(run.log[0])+ (leader?command('Voltar à guilda','dismissResult',{}, {cls:'primary'}):meta('Aguardando o anfitrião.'))),actions:meta('Itens recolhidos, ovos e capturas foram salvos.')}
 const battle=run.battle
 const partyBody=run.actors.map((a,i)=>row(a.name,a.sub+' · '+a.hp+'/'+a.maxHp+(battle?.turn===i?' · turno atual':''),a.offline?'<span class="meta">Offline</span>':'')+meter(a.hp,a.maxHp,a.name)).join('')
 const log=section('Diário da expedição','<ul class="log">'+run.log.slice(0,5).map(entry=>'<li>'+escape(entry)+'</li>').join('')+'</ul>')
 if(run.tame){
  const t=run.tame
  return {body:section('Doma por equilíbrio',meta('Mantenha o marcador na faixa central. Use as setas ou os botões.')+'<div class="balance"><i style="left:'+t.meter+'%"></i></div>'+meta(t.score+'/'+Math.ceil(5+t.difficulty)+' acertos')+'<div class="tools">'+command('Inclinar à esquerda','balance',{dir:-1},{disabled:t.owner!==state.you})+command('Inclinar à direita','balance',{dir:1},{disabled:t.owner!==state.you})+'</div>')+log,actions:meta('Tentativa de doma em andamento.')}
 }
 if(battle){
  const a=run.actors[battle.turn]
  const targets=run.room.objects.filter(o=>battle.ids.includes(o.id)&&o.hp>0)
  const target=targets.find(o=>o.id===selected)||targets[0]
  const targetId=target?.id
  const mine=a&&(a.id===state.you||a.npc&&leader)
  const turn=(label,type,index,disabled=false,title='')=>command(label,type,{target:targetId,index},{disabled:!mine||disabled,title})
  const skills=Object.values(classes).find(c=>c[a?.sub])?.[a.sub]||[]
  const targetList=targets.map(o=>row(o.name,o.hp+'/'+o.maxHp+' PV'+(o.charge?' · preparando golpe':''),button(o.id===targetId?'Mirando':'Mirar',()=>{selected=o.id;renderUI()},{cls:o.id===targetId?'primary':''}))).join('')
  const attacks=turn('Atacar','attack')+turn('Defender','defend')+turn('Poção','potion',undefined,!p.inventory.some(i=>i.name==='Poção Rubra'))+(target?.mount?turn('Tentar doma','tame',undefined,target.hp>target.maxHp*.6&&!target.fx?.broken):'')
  const support=(a?.support||[]).map((n,i)=>species[n].active?turn(n,'monster',i,(a.used['monster:'+i]||0)>=battle.round,effectLabels[species[n].active]):'').join('')
  return {body:section('Rodada '+battle.round,meta(mine?'Turno de '+a.name:'Aguardando '+(a?.name||'a party'))+targetList+partyBody)+log,
   actions:'<div class="tools">'+attacks+'</div><div class="tools">'+skills.map((s,i)=>turn(s.name,'skill',i,(a.used['skill:'+i]||0)>=battle.round,effectLabels[s.effect])).join('')+support+'</div>'}
 }
 const options=run.room.objects.filter(o=>usable(run,o))
 const target=options.find(o=>o.id===selected)||options.find(o=>near(run,o))
 const nearTarget=target&&near(run,target)
 const act=target?(target.kind==='enemy'
  ?(target.weak?command('Golpe rápido','quick',{target:target.id},{disabled:!nearTarget}):'')+command('Lutar por turnos','turn',{target:target.id},{disabled:!nearTarget,cls:'primary'})
  :target.kind==='wild'?command('Usar '+target.bait,'bait',{target:target.id},{disabled:!nearTarget,cls:'primary'})
  :command(target.kind==='relic'&&run.room.index===2?'Investigar':'Recolher','pickup',{target:target.id},{disabled:!nearTarget,cls:'primary'})):''
 const obj=options.map(o=>row(o.name,o.kind==='enemy'?o.hp+' PV':o.kind==='wild'?'Criatura rara':o.kind==='relic'?'Objetivo':'No chão',button('Mirar',()=>{selected=o.id;renderUI()},{cls:o.id===target?.id?'primary':''}))).join('')
 const own=run.actors.find(a=>a.id===state.you)
 const move=(symbol,dx,dy)=>command(symbol,'move',{dx,dy})
 return {body:(view==='mochila'?inventory(p,true):section('Nesta sala',obj||meta('Sala vazia.'))+section('Expedição',partyBody))+log,
  actions:'<div class="tools">'+move('↑',0,-1)+move('←',-1,0)+move('↓',0,1)+move('→',1,0)+act+(run.room.index<3?command('Próxima sala','next',{}, {disabled:!leader||own.x<16}):'')+command('Voltar à guilda','return',{}, {disabled:!leader})+'</div>'+meta('WASD ou setas para andar · Clique no mapa para mirar ou mover.')}
}
function renderUI(){
 if(!state){panel.innerHTML=section('Carregando',meta('Conectando ao servidor da guilda…'));return}
 actions=[]
 const p=state.profile
 const run=state.run
 const leader=state.you===state.party.leader
 const nav=run?navButtons([['expedição','Expedição'],['mochila','Mochila']]):navButtons(Object.entries(tabs))
 $('nav').innerHTML=nav
 $('eyebrow').textContent=run?dimensions[run.dimension].name.toUpperCase():'GUILDA DOS EXPLORADORES'
 $('location').textContent=run?dimensions[run.dimension].rooms[run.room.index]:({guilda:'Salão da Guilda',taverna:'Taverna da Guilda',base:'Base do Explorador',mochila:'Inventário',party:'Salão de Recrutamento'}[view]||'Salão da Guilda')
 $('stage').textContent=run?'Sala '+(run.room.index+1)+' de 4':p.rank+' · '+p.fame+' de fama'
 const head='<section><div class="stats"><span class="pill">'+escape(p.name)+'</span><span class="pill">◈ '+p.coins+' moedas</span><span class="pill">'+escape(p.sub)+'</span></div>'+(!run?meter(p.hp,88)+'<p class="meta">'+p.hp+'/88 de vida</p>':'')+'</section>'
 if(run){
  const interfaceState=runPanels(run,p,leader)
  panel.innerHTML=head+interfaceState.body
  controls.innerHTML=interfaceState.actions
 }else{
  controls.innerHTML=meta('Escolha uma área da guilda para se preparar para a próxima expedição.')
  panel.innerHTML=head+(view==='taverna'?tavern(p):view==='base'?collection(p):view==='mochila'?inventory(p,false):view==='party'?party(p):missionPanel(p,leader))
 }
}
document.addEventListener('click',event=>{
 const control=event.target.closest('button[data-action]')
 const action=control&&actions[Number(control.dataset.action)]
 if(action&&!control.disabled)action()
})
document.addEventListener('submit',event=>{
 if(!['rename','join'].includes(event.target.id))return
 event.preventDefault()
 const form=new FormData(event.target)
 if(event.target.id==='rename')send('name',{name:form.get('name')})
 else send('join',{code:form.get('code')})
})
document.addEventListener('change',event=>{if(event.target.id==='class-choice')send('class',{name:event.target.value})})
const keys={ArrowUp:[0,-1],w:[0,-1],ArrowLeft:[-1,0],a:[-1,0],ArrowDown:[0,1],s:[0,1],ArrowRight:[1,0],d:[1,0]}
document.addEventListener('keydown',event=>{
 if(!state?.run||event.target.matches('input,select,textarea')||event.ctrlKey||event.metaKey)return
 if(state.run.tame&&['ArrowLeft','ArrowRight','a','d'].includes(event.key)){
  event.preventDefault();if(!event.repeat)send('balance',{dir:['ArrowLeft','a'].includes(event.key)?-1:1});return
 }
 const step=keys[event.key]
 if(!step||state.run.battle||state.run.ended)return
 event.preventDefault();send('move',{dx:step[0],dy:step[1]})
})
canvas.addEventListener('click',event=>{
 const run=state?.run
 if(!run||run.ended||run.tame)return
 const box=canvas.getBoundingClientRect()
 const x=Math.floor((event.clientX-box.left)/box.width*20),y=Math.floor((event.clientY-box.top)/box.height*11)
 const target=run.room.objects.find(o=>o.x===x&&o.y===y&&usable(run,o))
 if(target){selected=target.id;renderUI();return}
 if(run.battle)return
 const a=run.actors.find(a=>a.id===state.you)
 const dx=x-a.x,dy=y-a.y
 if(dx||dy)send('move',Math.abs(dx)>Math.abs(dy)?{dx:Math.sign(dx),dy:0}:{dx:0,dy:Math.sign(dy)})
})
function draw(time){render(canvas,state,view,selected,time);requestAnimationFrame(draw)}
requestAnimationFrame(draw)
setInterval(()=>{if(state&&!state.run&&view==='base'&&state.profile.incubator.length)renderUI()},1000)
renderUI()
