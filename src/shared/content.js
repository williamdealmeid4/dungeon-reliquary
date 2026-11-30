export const dimensions = [
 ['Calabouço dos Ossos','Raízes na Cripta','Amostra de raiz','Guardião do Ossário','Escudo de Vértebras','#91a890','Entrada da cripta|Salão das urnas|Canil funerário|Câmara do ossário','Corvo de Ossos|Mastim de Cripta|Aranha de Urna|Rato Candelabro|Lagarto de Lápide|Morcego de Véu|Caranguejo de Sarcófago|Verme de Catacumba|Touro de Marfim'],
 ['Selva Mutante','O Veio sob a Selva','Cristal vibrante','Mandíbula Verde','Espada de Presa','#82b255','Trilha dos javalis|Bosque de cipós|Ruínas entre raízes|Covil do javali','Javali Mutante|Sapo Esporoso|Camaleão de Cipó|Vespa de Âmbar|Pantera de Musgo|Macaco de Casca|Tartaruga Bromélia|Serpente de Raízes|Tamanduá de Espinhos'],
 ['Grutas de Cristal','O Mapa Salgado','Carta náutica','Colosso de Ametista','Armadura de Quartzo','#b597dc','Fenda luminosa|Poço de ecos|Jardim de geodos|Coração da gruta','Besouro de Cristal|Mariposa Prismática|Lagartixa de Geodo|Toupeira de Quartzo|Caracol de Ônix|Louva-a-Deus de Ametista|Cervo de Opala|Verme de Ressonância'],
 ['Arquipélago Submerso','O Farol Partido','Lente do farol','Almirante Náufrago','Sabre de Maré','#63bebe','Praia de sal|Galeria das marés|Farol partido|Convés inundado','Polvo de Concha|Cavalo-Marinho Lanterna|Arraia de Coral|Moreia de Maré|Caranguejo de Naufrágio|Água-Viva de Névoa|Crocodilo de Sal|Baleia de Recife'],
 ['Fortaleza da Tempestade','Cinzas na Tempestade','Brasa negra','Arauto do Vendaval','Manto da Tormenta','#8ab7ed','Ponte de nuvens|Passarela dos ventos|Torre das brasas|Coroa da tempestade','Andorinha de Faísca|Raposa de Nuvem|Carneiro de Trovão|Falcão de Vendaval|Libélula de Relâmpago|Lagarto Planador|Gato de Granizo|Grifo da Tormenta'],
 ['Inferno','A Última Fornalha','Selo da fornalha','Dragão da Fornalha','Lâmina de Magma','#f28c66','Margem de cinzas|Fosso de lava|Fornalha antiga|Ninho de escória','Salamandra de Brasa|Bode de Cinzas|Lacraia de Escória|Enguia de Lava|Escorpião de Enxofre|Mariposa de Fuligem|Abutre de Fornalha|Rinoceronte de Magma|Dragão de Escória']
].map(([name,mission,relic,boss,rare,color,rooms,list],id)=>({id,name,mission,relic,boss,rare,color,rooms:rooms.split('|'),species:list.split('|')}))

const small = {
 'Aranha de Urna':'Isca de Osso',
 'Vespa de Âmbar':'Resina Doce',
 'Besouro de Cristal':'Isca Luminosa',
 'Cavalo-Marinho Lanterna':'Pérola Bioluminescente',
 'Libélula de Relâmpago':'Ímã de Nuvem',
 'Mariposa de Fuligem':'Brasa Fria'
}
const mountable = new Set(['Mastim de Cripta','Lagarto de Lápide','Caranguejo de Sarcófago','Verme de Catacumba','Touro de Marfim','Javali Mutante','Pantera de Musgo','Tartaruga Bromélia','Serpente de Raízes','Tamanduá de Espinhos','Toupeira de Quartzo','Cervo de Opala','Verme de Ressonância','Arraia de Coral','Caranguejo de Naufrágio','Crocodilo de Sal','Baleia de Recife','Carneiro de Trovão','Lagarto Planador','Grifo da Tormenta','Bode de Cinzas','Lacraia de Escória','Rinoceronte de Magma'])
export const species = Object.fromEntries(dimensions.flatMap(d=>d.species.map((name,i)=>{
 const method = small[name] ? 'isca' : name==='Dragão de Escória' ? 'ninho' : mountable.has(name) ? 'doma' : 'incubação'
 const passive = ['guard','heal','power','coin'][i%4]
 const active = method==='isca' || i===5 ? null : name==='Corvo de Ossos' ? 'interrupt' : name==='Javali Mutante' ? 'form' : ['hit','guard','heal','poison','form','interrupt','drain'][i%7]
 return [name,{name,dimension:d.id,method,bait:small[name],difficulty:1+d.id*.7+i*.28,passive,active}]
})))

export const items = Object.fromEntries([
 ['Poção Rubra','consumível',24],['Espada de Ferro','arma',3],['Cota Reforçada','armadura',3],['Bolsa de Couro','bolsa',30],
 ...Object.values(small).map(name=>[name,'isca',0]),
 ...dimensions.flatMap(d=>[[d.rare,d.id%2?'arma':'armadura',5+d.id*2],[d.relic,'missão',0],[material(d.id),'material',0],[`Ovo • ${d.name}`,'ovo',d.id],[`Filhote • ${d.name}`,'filhote',d.id]]),
 ['Ovo de Escória','ovo',5]
].map(([name,kind,value])=>[name,{name,kind,value}]))
export function material(id) {return ['Fragmento de Osso','Presa Mutante','Lasca de Geodo','Sal de Naufrágio','Pena de Vendaval','Escória Quente'][id]}

const classesData = {
 Arqueiro:{
  'Atirador de Elite':'Marcar Alvo:mark:6|Flecha Perfurante:pierce:17|Tiro de Precisão:hit:20|Disparo de Cobertura:interrupt:9',
  Caçador:'Laço de Caça:break:9|Flecha Sedativa:slow:12|Rastrear Criatura:focus:5|Armadilha de Espinhos:poison:7',
  Batedor:'Tiro em Movimento:dodge:10|Flecha de Fumaça:blind:6|Recuo Rápido:guard:18|Sinal de Emboscada:rally:5'},
 Mago:{
  Piromante:'Brasa:burn:8|Muralha de Fogo:ward:12|Combustão:detonate:14|Chuva de Cinzas:area:10',
  Criomante:'Agulha de Gelo:slow:10|Prisão Glacial:interrupt:6|Piso Congelado:blind:10|Estilhaçar:shatter:13',
  'Tecelão Arcano':'Barreira Arcana:guard:20|Dissipar Encanto:purge:9|Troca de Posição:swap:9|Eco de Feitiço:echo:7'},
 Guerreiro:{
  Duelista:'Estocada:pierce:14|Aparar:guard:17|Riposta:counter:13|Desarme:weaken:10',
  Berserker:'Golpe Furioso:hit:19|Grito de Guerra:rally:6|Fúria Crescente:focus:9|Último Esforço:last:14',
  Demolidor:'Quebra-Guarda:break:16|Pancada Sísmica:area:13|Golpe Giratório:area:15|Investida Pesada:shatter:17'},
 Tank:{
  Guardião:'Interceptar:taunt:14|Proteger Aliado:protect:20|Muralha de Escudos:team:10|Bastião:ward:18',
  Sentinela:'Provocar:taunt:11|Ancorar Posição:ward:20|Golpe de Escudo:break:13|Linha de Contenção:team:11',
  'Cavaleiro Rúnico':'Selo de Absorção:guard:22|Runa de Retaliação:counter:16|Vínculo Protetor:protect:22|Fortaleza Rúnica:team:15'},
 Bandido:{
  Assassino:'Passo Silencioso:focus:8|Golpe pelas Costas:flank:19|Lâmina Certeira:pierce:18|Desaparecer:dodge:4',
  Envenenador:'Lâmina Tóxica:poison:10|Frasco Corrosivo:break:8|Nuvem Nociva:cloud:7|Catalisar:detonate:10',
  Trapaceiro:'Punhado de Areia:blind:12|Isca Falsa:dodge:2|Troca Suja:swap:12|Mãos Leves:steal:6'},
 Arquimago:{
  Necromante:'Erguer Ossos:raise:14|Muralha de Costelas:protect:18|Marca Fúnebre:drain:13|Ossário:area:14',
  Feiticeiro:'Olho Ruim:blind:13|Fio da Desgraça:link:11|Roubar Vigor:weaken:13|Colher Maldições:detonate:16',
  Pactuário:'Pacto de Sangue:sacrifice:14|Manto do Abismo:counter:15|Forma Profana:form:12|Romper o Pacto:rupture:18'}
}
export const classes = Object.fromEntries(Object.entries(classesData).map(([name,subs])=>[name,Object.fromEntries(Object.entries(subs).map(([sub,skills])=>[sub,skills.split('|').map(entry=>{const [name,effect,power]=entry.split(':');return {name,effect,power:Number(power)}})]))]))
export const effectLabels = {mark:'Marca para dano bônus',pierce:'Ignora armadura',hit:'Dano direto',interrupt:'Interrompe a próxima ação',break:'Quebra guarda',slow:'Reduz o próximo ataque e facilita doma',focus:'Fortalece o próximo golpe',poison:'Aplica veneno',dodge:'Esquiva do próximo ataque',blind:'Reduz a precisão',guard:'Absorve dano',rally:'Fortalece os aliados',burn:'Aplica queimadura',ward:'Absorve dano por dois turnos',detonate:'Consome efeitos para causar dano',area:'Atinge todos os inimigos',shatter:'Dano extra contra guarda quebrada',purge:'Remove efeitos negativos',swap:'Troca posição com aliado',echo:'Repete o último efeito de dano',counter:'Retalia contra o próximo atacante',weaken:'Reduz o próximo ataque inimigo',last:'Dano baseado na vida perdida',taunt:'Atrai o próximo ataque',protect:'Protege um aliado',team:'Protege toda a party',flank:'Dano extra com aliados',cloud:'Aplica veneno em área',steal:'Recupera um consumível',raise:'Usa os restos dos inimigos derrotados',drain:'Causa dano e recupera vida',link:'Vincula inimigos',sacrifice:'Troca vida por poder',form:'Transforma o explorador por dois turnos',rupture:'Encerra a transformação para causar dano',heal:'Recupera vida',power:'Aumenta o dano automático',coin:'Favorece moedas de recompensa'}

export const scenery = ['calabouco-dos-ossos','selva-mutante','grutas-de-cristal','arquipelago-submerso','fortaleza-da-tempestade','inferno']

export const encounterEnemies = [
 ['Esqueleto Lanceiro','Carcereiro Reanimado','Monge Cego','Cão de Ossos','Centopeia de Vértebras'],
 ['Javali Esporoso','Saqueador de Casca','Jiboia de Cipó','Louva-a-Deus Orquídea','Rastejador do Pântano'],
 ['Guardião de Quartzo','Aranha de Ametista','Mineiro Reanimado','Basilisco de Obsidiana','Morcego de Vidro'],
 ['Marujo Afogado','Ermitão de Destroços','Espreitador de Recifes','Moreia Couraçada','Guarda da Âncora'],
 ['Sentinela da Tempestade','Grifo Cinzento','Espectro do Vento','Duelista do Vendaval','Gárgula de Fulgurito'],
 ['Batedor Infernal','Lobo da Fornalha','Carrasco de Cinzas','Salamandra Vulcânica','Gárgula Fundida']
]
export function artSlug(name) {
 return name.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll(' ','-')
}
