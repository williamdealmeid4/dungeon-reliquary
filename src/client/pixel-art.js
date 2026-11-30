import { artSlug, classes, dimensions, encounterEnemies, scenery, species } from '/content.js'

const textures=new Map()
const backgrounds=[...scenery,'guilda']
const archetypes=Object.entries(classes)
const roles=Object.fromEntries(archetypes.flatMap(([role,subclasses])=>Object.keys(subclasses).map(sub=>[sub,artSlug(role)])))
const creatures=Object.fromEntries(Object.values(species).map(s=>[
 s.name,s.name==='Mastim de Cripta'?'/sprites/criaturas/mastim-de-cripta.png':
 `/sprites/criaturas/${scenery[s.dimension]}/${artSlug(s.name)}.png`
]))
export const creatureArtPath=name=>Object.hasOwn(creatures,name)?creatures[name]:null
const hostile=new Map(encounterEnemies.flatMap((list,dimension)=>list.map(name=>[
 name,`/sprites/inimigos/${scenery[dimension]}/${artSlug(name)}.png`
])))
hostile.set('Esqueleto Invocado','/sprites/criaturas/esqueleto-da-cripta.png')
const bosses=dimensions.map(d=>`/sprites/chefes/${artSlug(d.boss)}.png`)
function texture(path){
 if(!path)return null
 if(!textures.has(path)){
  const image=new Image()
  image.src=path
  textures.set(path,image)
 }
 const image=textures.get(path)
 return image.naturalWidth?image:null
}
function explorer(sub){
 const role=roles[sub]||'guerreiro'
 return texture(`/sprites/exploradores/${role}${role==='guerreiro'?'':'-masculino'}.png`)
}
for(const name of backgrounds)texture(`/cenarios/${name}.png`)

const tile=24
const palettes=[
 ['#252632','#30323c','#444651','#605b62','#b9a493'],
 ['#26312d','#324637','#516046','#718058','#b4ae6b'],
 ['#292538','#38304b','#504065','#766095','#b99adf'],
 ['#202f39','#29454c','#39636a','#51848a','#9fc4a9'],
 ['#293145','#3b435c','#596580','#8390a8','#cfdaea'],
 ['#34252b','#4b2d31','#653439','#a54d38','#ed9a59']
]
const character=[
 '....ddddd....','...dgggggd...','..dggllgggd..','..dgsssssdd..','..dgskksddd..','..dddssdddd..','...clcccx....','..cllcccxrr..','..clgcccxwr..','..cdggccxr...','...cggccx....','...dccdcd....','...dddddd....','...dd..dd....','..ddd..ddd...'
]
const skeleton=[
 '...bbbb....','..bwwwwb...','..bwkwkb...','..bwwwwb...','...bwwb....','..bbwwbb...','.bwbwwbwb..','.bwbbbwwb..','.bwbbbbwbs.','..bbwbb.bs.','...bwb..ss.','..bw.wb....','..bw.wb....','..bb.bb....'
]
const beast=[
 '........d...d...','.......dld.dld..','......dlllllld..','..dd.ddlccclld..','.dllddlclklldd..','..clllccllllld..','..dccccccddsdd..','...ddddddddd....','...dd.dd.dd.....','...dd.dd.dd.....'
]
const boss=[
 '..w.......w..','..bw.....wb..','...bw...wb...','..bbwwwwwbb..','.bwbwkwkwbwb.','.bwwwwwwwwwb.','bwbbwwwwwbbwb','bwbcccccccbwb','bb.ccwccwc.bb','b..ccwccwc..b','...ccccccc...','...bbcccbb...','..bbb...bbb..','..bbb...bbb..'
]
const ink={d:'#171520',g:'#466b62',l:'#82af8c',s:'#d7ad7c',k:'#322535',c:'#a04f60',x:'#593c53',r:'#55343c',w:'#dfd5b3',b:'#8a817f'}
function rng(seed){return ((Math.imul(seed+19,1836311903)>>>7)%997)/997}
export function render(canvas,state,view,selected,time) {
 const g=canvas.getContext('2d')
 g.setTransform(canvas.width/480,0,0,canvas.height/264,0,0)
 g.imageSmoothingEnabled=false
 const run=state?.run&&!state.run.ended?state.run:null
 const p=palettes[run?.dimension??0]
 const hub=!run
 const scene=run?.room.index??0
 const floor=hub?['#302330','#4a333c','#68464b','#965f53','#c08a63']:p
 const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)}
 const sprite=(shape,x,y,scale,colors=ink)=>shape.forEach((row,j)=>[...row].forEach((cell,i)=>{if(colors[cell])rect(x+i*scale,y+j*scale,scale,scale,colors[cell])}))
 const shadow=(x,y,w=24)=>{
  rect(x-w/2+3,y-2,w-6,6,'#15111b45')
  rect(x-w/2+5,y-1,w-10,4,'#15111b65')
 }
 const backdrop=texture(`/cenarios/${hub?'guilda':scenery[run.dimension]}.png`)
 const drawActor=(image,x,y,size)=>{
  if(!image)return false
  g.drawImage(image,Math.round(x-size/2),Math.round(y-size),size,size)
  return true
 }
 if(backdrop)g.drawImage(backdrop,0,0,480,264)
 else rect(0,0,480,264,floor[0])
 if(!backdrop)for(let y=0;y<11;y++)for(let x=0;x<20;x++){
  const px=x*tile,py=y*tile,seed=x+y*20+scene*211
  if(x===0||x===19||y===0||y===10){
   rect(px,py,24,24,'#171722')
   rect(px+1,py+1,22,18,floor[2]);rect(px+1,py+1,22,3,floor[3])
   rect(px+3,py+16,18,2,floor[1]);rect(px+11,py+4,2,13,floor[1]);continue
  }
  rect(px,py,24,24,floor[0]);rect(px+1,py+1,22,22,rng(seed)>.68?floor[2]:floor[1])
  rect(px+2,py+2,20,1,floor[2])
  if(rng(seed+74)>.63)rect(px+3+Math.floor(rng(seed)*12),py+8,6,2,floor[0])
  if(rng(seed+12)>.78){rect(px+15,py+16,2,2,floor[3]);rect(px+11,py+17,3,1,floor[3])}
 }
 const glow=(x,y,color)=>{const halo=g.createRadialGradient(x,y,0,x,y,32);halo.addColorStop(0,color);halo.addColorStop(1,'#0000');g.fillStyle=halo;g.fillRect(x-32,y-32,64,64)}
 function torch(x,y,blue=false){
  glow(x,y,blue?'#79a1ff62':'#ffb34d72')
  rect(x-2,y+1,4,12,'#362635');rect(x-4,y-1,8,3,'#8a5a48')
  const twitch=Math.floor(time/130+x)%3
  rect(x-3,y-7,6,7,blue?'#459aef':'#e56a4d');rect(x-1,y-10+twitch,3,9,blue?'#c7efff':'#ffe098')
 }
 if(hub&&backdrop){
  const hero=explorer(state?.profile?.sub)
  if(hero){shadow(240,182,30);drawActor(hero,240,182,53)}
  return
 }
 if(hub){
  rect(152,24,176,210,'#442a43');rect(158,25,164,206,'#704155')
  rect(163,29,154,198,'#563149')
  for(let y=34;y<220;y+=12){rect(166,y,5,4,'#b77772');rect(309,y,5,4,'#b77772')}
  for(let x=31;x<460;x+=31){if(x>145&&x<335)continue;rect(x,20,15,22,'#2c202e');rect(x+1,22,13,15,'#5c364d');rect(x+3,24,9,2,'#a46b64')}
  for(const [x,y] of [[61,92],[95,170],[382,92],[411,170]]){
   shadow(x,y+14,43);rect(x-17,y-8,34,22,'#2e2229');rect(x-18,y-12,36,18,'#855647');rect(x-18,y-12,36,3,'#bb855d')
   rect(x-9,y-5,7,4,'#e4b773');rect(x+5,y-6,5,6,'#ddb78e');rect(x+8,y-10,2,3,'#f0e2aa')
  }
  rect(212,42,56,46,'#251f32');rect(217,46,46,38,'#927080');rect(220,50,40,31,'#533e7a')
  for(let i=0;i<9;i++){const x=223+i*4;rect(x,54+i%3,2,20-i%4,'#9b7ad4')}
  glow(241,60,'#c589ff58')
  torch(135,63);torch(344,63);torch(135,195);torch(344,195)
  sprite(character,227,119,2);sprite(character,105,70,1,{...ink,g:'#6d4b82',l:'#b08fa7'});sprite(character,362,123,1,{...ink,g:'#8d5a40'})
  g.font='bold 9px monospace';g.textAlign='center';g.fillStyle='#f6d69e';g.fillText('GUILDA DOS EXPLORADORES',240,181)
  return
 }
 for(const [x,y] of run.room.blocks){
  const px=x*tile,py=y*tile
  shadow(px+12,py+18,24)
  g.fillStyle=p[0];g.beginPath()
  g.moveTo(px+3,py+13);g.lineTo(px+7,py+6);g.lineTo(px+14,py+4)
  g.lineTo(px+19,py+8);g.lineTo(px+22,py+15);g.lineTo(px+16,py+20);g.lineTo(px+5,py+19)
  g.fill()
  g.fillStyle=p[2];g.beginPath()
  g.moveTo(px+6,py+12);g.lineTo(px+8,py+7);g.lineTo(px+14,py+5)
  g.lineTo(px+18,py+8);g.lineTo(px+15,py+12);g.lineTo(px+10,py+14)
  g.fill()
  rect(px+9,py+7,5,1,p[3]);rect(px+14,py+14,4,1,p[1])
 }
 if(!backdrop)for(const x of [50,144,336,425]){torch(x,30,run.dimension===2||run.dimension===4);torch(x,231,run.dimension===2||run.dimension===4)}
 if(scene<3&&backdrop){
  rect(452,125,21,18,'#1c1726b0')
  g.strokeStyle='#edc889';g.lineWidth=1.5;g.beginPath()
  g.moveTo(457,134);g.lineTo(467,134);g.moveTo(463,130);g.lineTo(467,134);g.lineTo(463,138);g.stroke()
 }
 if(scene<3&&!backdrop){
  rect(451,100,28,61,p[0]);rect(455,102,19,56,p[3]);rect(460,108,12,45,'#211b30')
  for(let i=0;i<5;i++)rect(462,114+i*7,8,2,p[4])
 }
 if(scene===3&&!backdrop){
  g.strokeStyle=p[3];g.lineWidth=2;g.strokeRect(265,76,137,112);g.strokeRect(272,83,123,98)
  for(const [x,y] of [[267,78],[401,78],[267,187],[401,187]])torch(x,y,run.dimension%2===0)
 }
 for(const o of run.room.objects){
  if(o.kind==='enemy'&&o.hp<=0)continue
  const x=o.x*tile+12,y=o.y*tile+20
  if(o.id===selected){rect(x-11,y+1,22,1,'#f0c87e');rect(x-13,y-2,2,4,'#f0c87e');rect(x+11,y-2,2,4,'#f0c87e')}
  shadow(x,y,o.boss?40:21)
  if(o.boss){
   const tint=['#ded3b2','#bfd28c','#ddabea','#a7ddd3','#bcd6fa','#f39766'][run.dimension]
   const rendered=drawActor(texture(bosses[run.dimension]),x,y+2,78)
   if(!rendered)sprite(boss,x-20,y-41,3,{...ink,w:tint,b:p[3],c:p[2]})
   const markY=y-(rendered?79:48)
   if(o.charge){rect(x-1,markY,3,5,'#ffbf6d');rect(x-1,markY+7,3,2,'#ffbf6d')}
  }else if(o.totem){
   rect(x-5,y-16,10,16,'#6a5d6c');rect(x-7,y-19,14,5,'#b6a6b0');rect(x-2,y-14,4,5,'#db8eff');glow(x,y-13,'#d36fff54')
  }else if(o.mount||o.kind==='wild'){
   const scale=o.mount?2:1
   if(!drawActor(texture(creatures[o.name]),x,y+1,o.mount?57:29))sprite(beast,x-8*scale,y-10*scale,scale,{...ink,l:p[4],c:p[3]})
  }else if(o.kind==='enemy'){
   if(!drawActor(texture(hostile.get(o.name)),x,y+1,o.weak?39:51))sprite(skeleton,x-9,y-20,1,{...ink,w:run.dimension===0?ink.w:p[4],b:p[3]})
  }else{
   glow(x,y-7,o.kind==='relic'?'#eac36b69':'#a5f5bf46')
   if(o.name.includes('Ovo')||o.name.includes('Filhote')){rect(x-3,y-12,6,11,'#9cc4aa');rect(x-5,y-8,10,6,'#c1e0bb');rect(x,y-8,2,2,'#698e85')}
   else{rect(x-5,y-8,10,7,'#856344');rect(x-4,y-9,8,2,'#edc683');rect(x-1,y-7,2,3,'#ffd88e')}
  }
 }
 for(const a of [...run.actors].sort((a,b)=>a.y-b.y)){
  const x=a.x*tile+12,y=a.y*tile+20
  shadow(x,y,19)
  if(!a.hp){rect(x-8,y-3,16,4,'#8d5363');continue}
  if(!drawActor(explorer(a.sub),x,y+1,39))sprite(character,x-10,y-24,1,a.id===state.you?ink:{...ink,g:'#71598e',l:'#a996b6',c:'#52568e'})
  if(a.id===state.you){rect(x-6,y+3,12,1,'#ecd491');if(a.support.length)drawActor(texture(creatures[a.support[0]]),x+14,y+Math.round(Math.sin(time/180)*2),18)}
 }
}
