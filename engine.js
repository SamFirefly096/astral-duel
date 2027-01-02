'use strict';
globalThis.RailInit = function RailInit(){
const {cards:C,powers} = DB
const pool = C.slice(1).filter(c=>c&&!c.deleted)
const derivative=c=>c?.kind==='衍生物'||c?.type==='衍生物'
const isMinion=c=>c?.type==='随从'||c?.type==='衍生物'
const isSpell=c=>c?.type==='法术'
const isBlessing=c=>c?.type==='祝福'
const summonable=key=>(DB.tokens||[]).find(x=>x.key===key)||(DB.derivatives||[]).find(x=>x.key===key)
const native = x=>C[x?.id]?.native===false?0:x?.id
const val = x=>C[x.id].params
const token = (id,name,type,text,kw='') => C[id]={id,kind:'衍生物',name,type,text,kw,cost:0,atk:1,hp:1,path:'中立',rarity:'普通',set:'衍生牌',extra:0}
for(const t of DB.tokens||[])C[t.id]={...t,kind:t.kind||'衍生物',field:t.field||'无',uses:0,extra:0,boost:'',params:t.params||{},native:false,effects:t.effects||[]}
token(107,'后手补给','法术','仅在本回合获得 1 点战技点。')
token(108,'虫群','随从','虫群。','虫群')
token(109,'猫猫糕','随从','谢幕：恢复你的英雄 1 点生命。','谢幕')
token(110,'忆灵','随从','谢幕：抽 1 张牌。','忆灵、谢幕')
const pick = a=>a[Math.floor(Math.random()*a.length)]
function shuffle(arr) {
 for(let i=arr.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[arr[i],arr[j]]=[arr[j],arr[i]]
 }
 return arr
}
const byKey=new Map(pool.map(c=>[c.key,c]))
// Form identity is independent of the editable display name. A sibling can be
// converted again, but a form cannot discount itself by converting to itself.
const families=new Map()
for(const [base,forms] of Object.entries(DB.variants)){
 const family={原型:Number(base),...forms}
 for(const id of Object.values(family))families.set(id,family)
}
const variant=(id,form)=>{
 const next=C[families.get(id)?.[form]]
 return next&&next.id!==id&&!next.deleted&&derivative(next)?next:null
}
const variantPool=form=>Object.keys(DB.variants).map(id=>variant(+id,form)).filter(Boolean)
const ailments=['freeze','ice','shock','burn','wind','dot','delay','vulnerable']
const granted={嘲讽:'taunt',反击:'counter',突进:'rush',冲锋:'charge',再动:'rerun',汲取:'lifesteal'}
const kw=(u,s)=>!!u?.[granted[s]]||!!C[u?.id]?.kw?.split(/[；;、]/).includes(s)
const hurt = u=>u.hp<u.max
const count = (arr,x)=>arr.filter(v=>v===x).length
const maxCopies = id=>C[id].rarity==='传说'?1:2
const sortDeck = arr=>arr.sort((a,b)=>C[a].cost-C[b].cost||a-b)
const classCount = d=>d.cards.filter(id=>C[id].path!=='中立'&&Forge.inPath(C[id],d.path)).length
function validate(d) {
 if(!d || !powers[d.path] || !Array.isArray(d.cards) || d.cards.length!==30) return '请组满 30 张牌'
 if(d.cards.some(id=>derivative(C[id])))return '衍生物不能加入卡组'
 if(d.cards.some(id=>!pool.includes(C[id])||!(C[id].path==='中立'||Forge.inPath(C[id],d.path))))return '只能加入本命途和中立牌'
 if(d.cards.some(id=>count(d.cards,id)>maxCopies(id)))return '同名牌超出上限'
 if(!d.free && classCount(d)!==15)return '经典构筑需要 15 张职业牌和 15 张中立牌'
 return ''
}
// Substitute only for play. Keep the saved list intact for restoration.
function playableDeck(d){
 const valid=id=>C[id]&&!C[id].deleted&&!derivative(C[id])&&(C[id].path==='中立'||Forge.inPath(C[id],d.path))
 const cards=[];const extra=[];const seen={}
 for(const id of d.cards){
  if(!valid(id)){extra.push(id);continue}
  const n=seen[id]||0
  if(n>=maxCopies(id)){extra.push(id);continue}
  seen[id]=n+1;cards.push(id)
 }
 // A reclassified blessing may now take up a neutral slot in a saved deck.
 if(!d.free&&d.cards.length===30){
  for(const neutral of [true,false]){
   const side=id=>(C[id].path==='中立')===neutral
   const surplus=cards.filter(side).length-15
   if(surplus>0){
    const candidates=cards.filter(side).reverse().sort((a,b)=>Number(isBlessing(C[b]))-Number(isBlessing(C[a])))
    for(const id of candidates.slice(0,surplus))extra.push(...cards.splice(cards.lastIndexOf(id),1))
   }
  }
 }
 if(!extra.length)return d
 let needClass=!d.free?Math.max(0,15-cards.filter(id=>C[id].path!=='中立').length):0
 for(const id of extra){
  const old=C[id]||{},score=c=>(old.expansion==='踏上旅途'&&c.expansion!=='踏上旅途'?100:0)+Math.abs(c.cost-old.cost)*2+Number(c.type!==old.type)
  const wantClass=needClass>0
  const best=pool.filter(c=>!c.deleted&&!derivative(c)&&count(cards,c.id)<maxCopies(c.id)&&
    (wantClass?(c.path!=='中立'&&Forge.inPath(c,d.path)):c.path==='中立'))
   .sort((a,b)=>score(a)-score(b)||a.id-b.id)[0]
  if(best){cards.push(best.id);if(wantClass)needClass--}
 }
 return {...d,cards:sortDeck(cards)}
}
function fillDeck(d) {
 const list=d.cards
 const available = path=>shuffle(pool.filter(c=>Forge.inPath(c,path)&&!derivative(c)).flatMap(c=>Array(Math.max(0,maxCopies(c.id)-count(list,c.id))).fill(c.id)))
 // Prefer scripted cards in the current set, retaining wider pools for other paths.
 const rank=id=>C[id].expansion==='踏上旅途'?0:C[id].effects?.length||C[id].aeonSkills?1:2
 const prefer=(a,b)=>rank(a)-rank(b)
 const own=available(d.path).sort(prefer),basic=available('中立').sort(prefer)
 const n=Math.min(30-list.length,Math.max(0,15-classCount(d)))
 list.push(...own.splice(0,n))
 list.push(...basic.slice(0,30-list.length))
 return sortDeck(list)
}
const powerModes={'毁灭':'any','智识':'','存护':'allies','丰饶':'allies','巡猎':'enemy','同谐':'ally','虚无':'enemy','欢愉':'','记忆':'enemy','繁育':''}
const targets={23:'hurt',27:'enemy',29:'enemy',44:'enemy',46:'enemy',49:'ally',59:'enemy',65:'allies',71:'broken',73:'enemy',75:'hurt',78:'enemy',81:'enemy',89:'ally',96:'allies',97:'hurt',99:'ally',100:'ally',103:'allies',104:'enemy'}
const targetLabels={character:'选择任一英雄或随从',ownHero:'选择己方英雄',enemyHero:'选择敌方英雄',random:'随机角色',randomMinion:'随机随从',randomAlly:'随机友方角色',randomAllyMinion:'随机友方随从',randomEnemy:'随机敌方角色',randomEnemyMinion:'随机敌方随从',any:'选择任一随从',enemy:'选择敌方随从',ally:'选择友方随从',allies:'选择友方英雄或随从',foe:'选择敌方角色',hurt:'选择已受伤的敌方随从',broken:'选择受伤或有盾的敌方随从',attack:'选择攻击目标'}
function mode(id,b) {
 if(C[id].native===false)return Forge.playMode(C[id])
 if(id===72 && b===1 || id===101 && b===0) return 'enemy'
 return targets[id]||''
}
class Duel {
 constructor(decks,first=Math.random()<.5?0:1,encounter=null) {
  this.encounter=encounter
  this.stage=0
  this.first=first
  this.turn=first
  this.seq=0
  this.round=0
  this.result=null
  this.queue=[]
  this.choice=null
  this.logs=[]
  this.events=[]
  this.timers=[]
  this.turnSeq=0
  this.players=decks.map((d,i)=>{
   const deck=shuffle(d.cards.map(id=>({id})))
   return {i,info:d,path:d.path,deck,hand:deck.splice(0,i===first?3:4),grave:[],board:[],mana:0,cap:0,power:false,
    hero:{hero:true,i,uid:'h'+i,hp:30,max:30,sh:0,tough:DB.toughness.values.hero,maxTough:DB.toughness.values.hero},unique:new Set(d.cards).size===30,fields:[],get field(){return this.fields[0]},specialField:null,passive:null,spells:0,cut:0,fatigue:0}
  })
  this.opening=true
 }
 // A one-turn puzzle using the same targeting, cost and damage code as a match.
 static practice(index=0){
  const scene=DB.trials[index]
  const deck=DB.decks.find(d=>d.path===scene.path)
  const trial=new Duel([deck,{...DB.decks[3],name:'裂界靶场',hero:205}],0)
  trial.practice=true
  trial.trialIndex=index
  trial.opening=false
  trial.round=1
  trial.me.mana=trial.me.cap=scene.mana
  trial.me.hero.hp=scene.ownHp??30
  Object.assign(trial.opp.hero,{hp:scene.hp},scene.protection)
  trial.me.hand=scene.hand.map(id=>({id}))
  trial.me.deck=(scene.deck||[]).map(id=>({id}))
  trial.opp.hand=[];trial.opp.deck=[]
  for(const [p,units] of [[trial.me,scene.allies],[trial.opp,scene.foes]]){
   for(const spec of units||[]){
    const [id,status]=Array.isArray(spec)?spec:[spec]
    Object.assign(trial.summon(p,{id}),{fresh:false},status)
   }
  }
  trial.events=[]
  trial.log(scene.name+' · 在本回合内击败敌方英雄')
  return trial
 }
 get me(){return this.players[this.turn]}
 get opp(){return this.players[1-this.turn]}
 get active(){return this.result===null&&!this.choice&&!this.opening}
 log(s){this.logs.push(s)}
 label(p){return p.i?'对手':'你'}
 event(kind,props){this.events.push({kind,...props})}
 later(fn){this.queue.push(fn)}
 finish(){
  this.clean()
  while(this.queue.length && !this.choice && this.result===null){
   this.queue.shift()()
   this.clean()
  }
 }
 mulligan(replace=[]){
  if(!this.opening)return
  this.opening=false
  this.players.forEach(p=>{
   const returned=[]
   p.hand=p.hand.map((c,k)=>{
    if(p.i?C[c.id].cost>=4:replace.includes(k)){returned.push(c);return p.deck.shift()}
    return c
   })
   p.deck.push(...returned)
   shuffle(p.deck)
   if(p.i!==this.first)p.hand.push({id:107,gen:true})
   p.hand=p.hand.filter(c=>{
    if(native(c)!==60)return true
    this.later(()=>this.gift(p))
    return false
   })
  })
  this.start()
  this.finish()
 }
 all(p){return [p.hero,...p.board]}
 live(p){return p.board.filter(u=>u.hp>0)}
 find(uid){return this.players.flatMap(p=>this.all(p)).find(t=>t.uid===uid)}
 gain(p,c){
  if(p.hand.length<10)p.hand.push(c)
  else{p.grave.push(c);this.log(this.label(p)+'的手牌已满，烧毁了「'+C[c.id].name+'」')}
 }
 draw(p,n=1){
  for(let i=0;i<n;i++){
   const c=p.deck.shift()
   if(!c){this.hit(p.hero,++p.fatigue);this.log(this.label(p)+'受到 '+p.fatigue+' 点疲劳伤害')}
   else if(native(c)===60)this.gift(p,c)
   else this.gain(p,c)
  }
 }
 discard(p){if(p.hand.length)p.grave.push(...p.hand.splice(Math.floor(Math.random()*p.hand.length),1))}
 gift(p,c={id:60}){
  p.grave.push(c)
  const k=Math.floor(Math.random()*6)
  this.log(this.label(p)+'拆开惊喜礼物 · '+['抽牌','治疗','自伤并抽牌','换牌','获得命途牌','洗回并抽牌'][k])
  if(k===1)this.heal(p.hero,2)
  else if(k===4){const c=pick(pool.filter(c=>Forge.inPath(c,p.path)&&!derivative(c)));if(c)this.gain(p,{id:c.id,gen:true,cut:1});else this.draw(p)}
  else{
   if(k===2)this.hit(p.hero,1)
   if(k===3)this.discard(p)
   if(k===5 && p.hand.length){p.deck.push(...p.hand.splice(Math.floor(Math.random()*p.hand.length),1));shuffle(p.deck)}
   this.draw(p)
  }
 }
 scry(p,n,after){
  p.pendingScry=(p.pendingScry||0)+1
  this.later(()=>{
   const cards=p.deck.splice(0,n)
   const done=(order,top)=>{
    p.pendingScry--
    p.deck.unshift(...order.slice(0,top).map(j=>cards[j]))
    p.deck.push(...order.slice(top).map(j=>cards[j]))
    this.log(this.label(p)+'推演了 '+cards.length+' 张牌')
    if(after)after()
   }
   if(!cards.length)done([],0)
   else this.choice={kind:'scry',i:p.i,cards,done}
  })
 }
 discover(p,n){
  while(n-->0)this.later(()=>{
   const cards=shuffle(pool.filter(c=>isSpell(c)&&Forge.inPath(c,p.path)&&!derivative(c))).slice(0,3)
   if(cards.length)this.choice={kind:'discover',i:p.i,cards,done:k=>this.gain(p,{id:cards[k].id,gen:true})}
  })
 }
 resolve(...args){
  const q=this.choice
  if(!q||this.result!==null)return
  if(q.kind==='scry'){
   const [order,n]=args
   if(!Array.isArray(order)||order.length!==q.cards.length||!q.cards.every((c,j)=>order.includes(j))||!(n>=0&&n<=order.length))return
  }else if(!q.cards[args[0]])return
  this.choice=null
  q.done(...args)
  this.finish()
 }
 loseMaxHealth(u,n){
  const loss=Math.min(u.max,n)
  u.max-=loss
  u.hp=Math.max(0,u.hp-loss)
 }
 buff(u,a,h){if(u&&u.hp>0&&!u.hero){u.atk=Math.max(0,u.atk+a);u.max+=h;u.hp+=h}}
 heal(u,n,over=false){
  if(!u||u.hp<=0)return
  if(over)u.sh+=Math.max(0,u.hp+n-u.max)
  const gain=Math.min(n,u.max-u.hp)
  u.hp+=gain
  if(gain)this.event('change',{uid:u.uid,n:gain})
 }
 activeUnits(p){return this.live(p).filter(u=>!u.freeze)}
 neighbours(t,line=this.live(this.players[t.i])){
  const i=line.indexOf(t)
  return i<0?[]:[line[i-1],line[i+1]].filter(Boolean)
 }
 shred(t,n){
  if(!t?.tough||!n||t.hp<=0)return false
  t.tough=Math.max(0,t.tough-n)
  if(t.tough)return false
  t.broken=true
  t.vulnerable=DB.toughness.values.breakStacks
  this.event('change',{uid:t.uid,n:'击破'})
  this.log((t.hero?this.label(this.players[t.i])+'的英雄':C[t.id].name)+'被击破 · 易伤 '+t.vulnerable)
  const p=this.players[1-t.i]
  for(const u of this.activeUnits(p))if(C[u.id].effects?.some(r=>r.when==='break')){
   this.later(()=>{if(u.hp>0&&!u.freeze)this.trigger(p,u,'break',{unit:u,target:t})})
  }
  return true
 }
 destroy(t){
  if(!t||t.hero||t.hp<=0)return
  if(t.tough)this.hit(t,6)
  else t.hp=0
 }
 rescue(p){
  const f=p.specialField
  if(f?.kind==='flowers'&&p.hero.hp>0&&p.hero.hp<15){
   this.heal(p.hero,5)
   this.log('白花之刻 · 恢复5点生命')
   if(!--f.charges)p.specialField=null
  }
 }
 hit(t,n,src,attack=false){
  if(!t||t.hp<=0||n<=0)return 0
  if(!t.hero&&(!t.redirect||t.freeze)){
   const tank=this.activeUnits(this.players[t.i]).find(u=>u.redirect)
   if(tank)t=tank
  }
  if(t.barrier){t.barrier=false;this.event('change',{uid:t.uid,n:'屏障'});return 0}
  if(!t.hero&&native(src)===94&&hurt(t))n+=val(src).追加
  // Classify the incoming packet before shields. The breaking hit itself is capped.
  const protectedHit=t.tough>0
  if(protectedHit){
   const extra=attack?(src.pierce||0)+Number(kw(src,'击破'))+this.activeUnits(this.players[src.i]).filter(v=>v.breakAura).length:0
   const loss=t.hero?(n>=6?5:n>=3?1:0):Number(n>=6)
   n=Math.min(n,DB.toughness.values.cap)
   this.shred(t,loss+extra)
  }else if(t.vulnerable){t.vulnerable--;n++}
  const block=Math.min(t.sh,n)
  t.sh-=block
  n-=block
  if(block)this.event('change',{uid:t.uid,n:'护盾 −'+block})
  if(!n)return 0
  t.hp-=n
  this.event('change',{uid:t.uid,n:-n})
  const p=this.players[t.i],e=this.players[1-t.i]
  if(t.hero){
   this.rescue(p)
   for(const u of this.live(p))if([68,69].includes(native(u)))u.atk+=val(u).攻击
   if(native(p.field)===80&&!p.field.used){p.field.used=true;this.draw(p,val(p.field).抽牌)}
  }else{
   if(t.id===124)for(const guard of this.activeUnits(p)){
    if(guard.id===208)this.later(()=>{if(guard.hp>0&&!guard.freeze)this.trigger(p,guard,'clara',{unit:guard})})
   }
   if(t.hp>0&&!t.freeze&&!t.wounded&&C[t.id].effects?.some(r=>r.when==='wounded')){
    t.wounded=true
    this.later(()=>{if(t.hp>0&&!t.freeze&&p.board.includes(t))this.trigger(p,t,'wounded',{unit:t})})
   }
   if(native(p.field)===7&&!p.field.used){t.sh+=val(p.field).护盾;p.field.used=true}
   if(native(e.field)===9&&!e.field.used){t.dot=(t.dot||0)+val(e.field).侵蚀;e.field.used=true}
  }
  if(src){
   const owner=this.players[src.i]
   if(kw(src,'汲取'))this.heal(owner.hero,n)
   if(kw(src,'致命')&&!t.hero&&t.hp>0&&!protectedHit)this.destroy(t)
   if(src.i!==t.i&&C[src.id]?.params?.里程&&!native(src))this.milestone(src,owner,n)
   if(native(src)===50)this.milestone(src,owner,n,r=>{
    this.later(()=>this.all(p).forEach(u=>{this.hit(u,r.伤害);u.burn=(u.burn||0)+r.燃烧}))
   })
  }
  return n
 }
 milestone(obj,p,amount,apply){
  const r=val(obj)
  const sum=obj.progress+amount, times=Math.floor(sum/r.里程)
  obj.progress=sum%r.里程
  for(let i=0;i<times;i++){
   obj.crown=(obj.crown||0)+1
   this.log(C[obj.id].name+' · 第 '+obj.crown+' 次加冕')
   if(apply)apply(r)
   this.trigger(p,obj,'crown',{unit:obj})
  }
 }
 // Destroying a unit queues its normal death effect. Swallowing it skips death.
 arrival(p,u,t,action,n){
  const e=this.players[1-p.i],all=this.players.flatMap(a=>this.all(a))
  switch(action){
   case 'annihilate':
    for(const a of this.players){
     for(const v of a.board)if(v!==u)this.destroy(v)
     a.grave.push(...a.fields.splice(0))
    }
    break
   case 'purgeCreated':
    for(const a of this.players){
     for(const zone of ['deck','hand','grave'])a[zone]=a[zone].filter(c=>!c.gen)
     a.fields=a.fields.filter(f=>!f.gen)
     for(const v of a.board)if(v.card.gen){v.purged=true;v.hp=0}
    }
    break
   case 'melt':{
    let count=0
    for(const v of all){
     if(v.sh||v.barrier)count++
     v.sh=0;v.barrier=false
    }
    u.atk+=Math.min(count,n)
    break
   }
   case 'dissonance':
    for(const v of all)if(!v.hero){
     const base=C[v.id],bonus=Math.max(0,v.max-base.hp)
     this.loseMaxHealth(v,bonus)
     v.atk=Math.min(base.atk,Math.max(0,v.atk-(v.temp||0)))
     v.temp=0;v.grants=[]
    }
    break
   case 'ignite':{
    let total=0
    for(const v of all){
     total+=(v.dot||0)+(v.burn||0)
     v.dot=0;v.burn=0
    }
    this.hit(e.hero,Math.min(total,n),u)
    break
   }
   case 'betray':
    if(t){
     this.hit(e.hero,Math.min(n,this.atk(t)),t)
     t.atk=Math.min(1,t.atk);t.temp=0
    }
    break
   case 'scramble':
    for(const a of this.players){
     while(a.hand.length>n)a.deck.push(...a.hand.splice(Math.floor(Math.random()*a.hand.length),1))
     shuffle(a.deck)
    }
    break
   case 'swallow':
    if(t&&e.board.includes(t)){
     e.board.splice(e.board.indexOf(t),1)
     this.buff(u,0,Math.min(t.max,n))
     this.log('吞噬了「'+C[t.id].name+'」')
    }
    break
   case 'quake':
    for(const v of all)if(!v.hero&&v!==u)this.hit(v,n,u)
    break
  }
 }
 // Share the same tick and adjacency rules between natural ticks and Kafka's detonation.
 tick(u,line,consume){
  if(u.hp<=0)return
  if(u.shock){
   const n=u.shock
   if(consume)u.shock--
   this.hit(u,n)
   this.neighbours(u,line).forEach(v=>this.hit(v,n))
  }
  if(u.wind&&u.hp>0){
   this.loseMaxHealth(u,u.wind)
   if(consume)u.wind--
   if(u.hero)this.rescue(this.players[u.i])
  }
  if(u.burn){
   this.hit(u,u.burn)
   if(consume)u.burn--
  }
  if(!consume&&u.dot)this.hit(u,u.dot)
 }
 changeForm(p,form,cut){
  const card=p.hand.find(c=>variant(c.id,form))
  if(!card){this.log('没有可转化的手牌，抽1张牌');this.draw(p);return}
  const next=variant(card.id,form)
  this.log(C[card.id].name+' → '+next.name)
  Object.assign(card,{id:next.id,gen:true,cut})
 }
 blessing(p,row,t,ctx){
  const {action,n}=row,e=this.players[1-p.i],friends=this.live(p),foes=this.live(e)
  const frozen=u=>u.freeze||u.ice
  const highest=(list,key)=>list.reduce((a,b)=>!a||b[key]>a[key]?b:a,null)
  const mana=()=>p.mana=Math.min(10,p.mana+n)
  const area=()=>foes.forEach(u=>this.hit(u,n))
  switch(action){
   case 'horizon':{
    const {defender,attacker}=ctx
    if(!defender||defender.hp<=0||defender.hp*100>=defender.max*35||attacker.hp<=0||(p.horizons||0)>=n)break
    p.horizons=(p.horizons||0)+1
    this.log('事件视界 · 免费毁灭回响')
    this.hit(attacker,p.hero.hp<=15?2:1)
    this.echo(p,attacker)
    break
   }
   case 'echoTwice':
    ctx.field.echoTwice=true
    if(p.power&&!p.hero.doubled){p.hero.doubled=true;p.power=false}
    break
   case 'huntMark':
    if(ctx.belowHalf)this.hit(t,n)
    if(t?.hp<=0)p.mana=Math.min(10,p.mana+1)
    break
   case 'leadCharge':{
    const u=highest(friends,'atk')
    if(u){u.charge=true;u.spent=false}
    break
   }
   case 'meltdown':if(C[ctx.spell]?.key?.startsWith('hsr-s-'))this.hit(highest([e.hero,...foes],'max'),n);break
   case 'nirvana':ctx.field.nirvana=n;break
   case 'awaken':ctx.field.awake=true;break
   case 'awakenHeal':if(ctx.field.awake)this.all(p).forEach(v=>this.heal(v,n));break
   case 'dotMana':if(this.all(e).some(v=>v.shock||v.wind||v.burn||v.dot))mana();break
   case 'iceRiver':foes.filter(frozen).forEach(u=>this.hit(u,n));break
   case 'chorus':if(friends.length>=3)friends.forEach(u=>this.buff(u,n,n));break
   case 'frostDraw':if(foes.some(frozen))this.draw(p,n);break
   case 'lowHand':if(p.hand.length<=3)this.draw(p,n);break
   case 'mirror':{const u=pick(friends.filter(u=>!hurt(u)));if(u)u.sh+=n;break}
   case 'oath':if(friends.length===1)this.buff(friends[0],n,n);break
   case 'rose':if(t){this.heal(t,n);t.taunt=true}break
   case 'axis':if(friends.length<foes.length)area();break
   case 'scalesHeal':if(p.hero.hp<e.hero.hp)this.heal(p.hero,n);break
   case 'parity':if(p.hand.length<e.hand.length)this.draw(p,n);else p.hero.sh+=n;break
   case 'tide':friends.forEach(u=>this.heal(u,n,true));break
   case 'prophecy':if(p.deck.length<=10)this.hit(e.hero,n);else this.scry(p,1);break
   case 'lastPage':if(Math.min(p.hero.hp,e.hero.hp)<=10)area();break
   case 'hunger':if(foes.some(hurt))this.heal(p.hero,n);break
   case 'devour':if(t&&this.hit(t,n)&&t.hp<=0)this.draw(p);break
   case 'orderedShield':friends.forEach(u=>u.sh+=n);break
   case 'rest':{const u=highest(foes,'atk');if(u)u.atk=Math.max(0,u.atk-n);break}
   case 'seventh':if(this.round>=7)this.all(p).forEach(u=>this.heal(u,n));break
   default:throw Error('未知祝福效果 '+action)
  }
 }
 journey(p,row,t,src,ctx){
  const {action,n,token}=row,e=this.players[1-p.i],all=this.all(e).filter(v=>v.hp>0),friends=this.live(p),foes=this.live(e)
  const afflicted=v=>ailments.some(k=>v[k])||v.broken
  const hit=(v,x=n)=>this.hit(v,x,src)
  const area=x=>foes.forEach(v=>hit(v,x))
  const blast=x=>this.neighbours(t).forEach(v=>hit(v,x))
  const cleanse=v=>{for(const k of ailments.filter(k=>v[k]).slice(0,n))v[k]=0}
  const grant=(v,k)=>{v[k]=(v[k]||0)+n}
  const strip=v=>{v.sh=0;v.barrier=false}
  const status=(list,k)=>list.forEach(v=>grant(v,k))
  if(row.target&&!t)return
  if(row.target&&t?.hp<=0&&!['killMana','killHeal'].includes(action))return
  switch(action){
   case 'rift':case 'snapshot':{
    const rift=action==='rift'
    const cards=variantPool(rift?'错误':'完整').filter(c=>rift?c.group==='裂界造物':c.expansion==='踏上旅途')
    for(const c of shuffle(cards).slice(0,n))this.gain(p,{id:c.id,gen:true,cut:rift?0:1})
    break
   }
   case 'corrupt':case 'restoreForm':this.changeForm(p,action==='corrupt'?'错误':'完整',n);break
   case 'follow':case 'blast':case 'pierce':grant(t,action);break
   case 'taunt':case 'counter':case 'rush':case 'rerun':case 'lifesteal':case 'barrier':case 'stealth':case 'redirect':case 'ancient':case 'breakAura':case 'double':
    if(action==='double'&&!t.double&&t.spent){t.spent=false;t.doubled=true}
    if(action==='double'&&t.hero&&!t.double&&this.players[t.i].power){this.players[t.i].power=false;t.doubled=true}
    t[action]=true;break
   case 'tough':
    grant(t,'tough');grant(t,'maxTough');t.broken=false;t.vulnerable=0;break
   case 'revive':t.revive=n;break
   case 'advance':
    if(t.hero)this.players[t.i].power=false
    else{t.charge=true;t.spent=false}
    break
   case 'resurge':hit(t);if(!t.hero&&t.hp<=0)src.charge=true;break
   case 'reinforce':{
    const card=byKey.get(token)
    if(card)for(let k=0;k<n;k++)this.summon(p,{id:card.id,gen:true})
    break
   }
   case 'thunder':for(let k=0;k<n&&e.hero.hp>0;k++)hit(pick(this.all(e).filter(v=>v.hp>0)),1);break
   case 'hack':for(const v of all)if(this.shred(v,n))v.shock=(v.shock||0)+2;break
   case 'flowers':this.setSpecial(p,{kind:'flowers',name:'白花之刻',charges:n});this.rescue(p);break
   case 'fortune':p.fortune=n;break
   case 'dragon':{
    const x=ctx.boost||0
    hit(t,n+x)
    const others=shuffle(all.filter(v=>v.hp>0)).slice(0,x)
    others.forEach(v=>hit(v,x))
    break
   }
   case 'eclipse':
    if(foes.length>2){src.blast=n;src.rush=true}
    // fall through
   case 'freezeAll':foes.forEach(v=>v.freeze=true);break
   case 'ratio':{const again=afflicted(t);hit(t);if(again)hit(t);break}
   case 'expose':if(afflicted(t))hit(t);break
   case 'kindle':if(t.burn)hit(t);break
   case 'superHit':if(t.broken)hit(t);break
   case 'duelShot':hit(t,foes.length<=2?n*2:n);break
   case 'crowd':area(Math.min(5,foes.length));break
   case 'adjacent':blast(n);break
   case 'baseball':if(!t.hero)blast(2);hit(t);break
   case 'halfLife':t.hp=Math.min(t.hp,Math.ceil(t.max/2));hit(t);break
   case 'execute':if(t.hp<=n)this.destroy(t);break
   case 'solar':area(n);if(foes.some(v=>v.hp<=0))this.draw(p);break
   case 'profit':{
    const numby=friends.filter(v=>v.id===9001)
    if(!numby.length)this.summon(p,{id:9001,gen:true})
    for(const u of numby){
     this.buff(u,n,n)
     if(!u.freeze)this.trigger(p,u,'end',{unit:u})
    }
    break
   }
   case 'quakeShield':hit(t,Math.min(n,src.sh));break
   case 'strip':strip(t);break
   case 'stripAll':all.forEach(strip);break
   case 'shred':this.shred(t,n);break
   case 'shredAll':all.forEach(v=>this.shred(v,n));break
   case 'cleanse':cleanse(t);break
   case 'cleanseAll':this.all(p).forEach(cleanse);break
   case 'shockMinions':status(foes,'shock');break
   case 'shockAll':status(all,'shock');break
   case 'windAll':status(all,'wind');break
   case 'burnMinions':status(foes,'burn');break
   case 'extend':for(const v of all)for(const k of ['wind','burn','shock'])if(v[k])v[k]+=n;break
   case 'harvest':this.heal(p.hero,all.filter(v=>v.wind||v.burn||v.shock||v.dot).length);break
   case 'detonate':all.forEach(v=>this.tick(v,foes,false));break
   case 'detonateOne':this.tick(t,foes,false);break
   case 'teamPierce':status(friends,'pierce');break
   case 'healthTeam':friends.forEach(v=>this.buff(v,0,n));break
   case 'teamAtk':friends.filter(v=>v!==src).forEach(v=>this.buff(v,n,0));break
   case 'rally':for(const v of friends)if(v!==src){grant(v,'temp');this.buff(v,n,0)}break
   case 'overheal':this.heal(t,n,true);break
   case 'fortify':t.sh+=t.hp*2<=t.max?5:n;break
   case 'killHeal':if(t.hp<=0)this.heal(p.hero,n);break
   case 'killMana':if(t.hp<=0)p.mana=Math.min(10,p.mana+n);break
   case 'discount':p.cut+=n;break
   case 'discardSelf':this.discard(p);break
   case 'hunt':case 'ultimate':{
    const i=p.deck.findIndex(c=>action==='hunt'?Forge.inPath(C[c.id],'巡猎'):C[c.id].key.startsWith('hsr-s-'))
    if(i>=0){
     const [c]=p.deck.splice(i,1)
     if(action==='ultimate')c.cut=(c.cut||0)+n
     this.gain(p,c)
    }else if(action==='hunt')this.scry(p,2)
    break
   }
   case 'scales':{const c=p.hand.find(v=>C[v.id].extra);if(c)c.cut=(c.cut||0)+n;break}
   case 'fracture':if(p.hero.hp>15)this.hit(p.hero,2);else this.heal(p.hero,2);hit(e.hero);break
   case 'lottery':if(Math.random()<.5)this.draw(p,n);else this.hit(p.hero,n);break
   case 'glitch':this.buff(t,n-Number(C[t.id].rarity==='传说'),0);break
   case 'curio':for(const id of shuffle([1159,1160,1162,1163,1164,1166,1172,1181]).slice(0,n))this.gain(p,{id,gen:true});break
   default:this.blessing(p,row,t,ctx)
  }
 }
 trigger(p,source,when,ctx={}){
  if(!source)return
  if(isBlessing(C[source.id]))ctx={...ctx,field:source}
  const e=this.players[1-p.i],whenText=when==='play'&&isSpell(C[source.id])?'施放':Forge.triggers[when]
  for(const row of source.passiveEffect?[source.passiveEffect]:C[source.id]?.effects||[]){
   if(row.when!==when)continue
   if(when!=='enter'&&when!=='death'&&ctx.unit)ctx.unit.stealth=false
   if(row.action==='custom'){
    const t=this.pickTarget(p,source,row,ctx)
    this.log(C[source.id].name+' · '+whenText+' · '+(row.label||'自定义效果'))
    this.customEffect(p,source,row,ctx,t)
    continue
   }
   const n=row.n
   this.log(C[source.id].name+' · '+whenText+' · '+Forge.actions[row.action].replaceAll('{n}',n))
   if(Object.hasOwn(Forge.passives,row.action)){
    p.passive={id:source.id,passiveEffect:{...Forge.passives[row.action],n}}
    continue
   }
   let t=this.pickTarget(p,source,row,ctx)
   if(row.action==='buffT'&&t&&t.hero&&t.i===p.i&&ctx.unit)t=ctx.unit
   const src=when==='crown'?undefined:ctx.unit||ctx.owner
   if(Object.hasOwn(Forge.arrival,row.action)){
    this.arrival(p,ctx.unit,t,row.action,n)
    continue
   }
   if(Object.hasOwn(Forge.journey,row.action)){
    this.journey(p,row,t||(!row.target?src:null),src,ctx)
    continue
   }
   if(t?.hp<=0&&row.target)continue
   this.applyRowAction(p,row.action,n,t,src,row.token)
  }
  // A spell goes to the graveyard. Its granted abilities live on the recipient.
  if(when!=='play'&&when!=='crown'&&when!=='enter'){
   for(const id of source.grants||[])this.trigger(p,{id},when,{...ctx,unit:source})
  }
 }
 applyRowAction(p,action,n,t,src,token){
  const e=this.players[1-p.i]
  switch(action){
   case 'draw':if(p.pendingScry)this.later(()=>this.draw(p,n));else this.draw(p,n);break
   case 'damage':this.hit(e.hero,n);break
   case 'area':this.live(e).forEach(u=>this.hit(u,n,src));break
   case 'shield':p.hero.sh+=n;break
   case 'heal':this.heal(p.hero,n);break
   case 'self':this.hit(p.hero,n);break
   case 'buff':this.live(p).forEach(u=>this.buff(u,n,n));break
   case 'burnAll':this.all(e).forEach(v=>{if(v.hp>0)v.burn=(v.burn||0)+n});break
   case 'burn':e.hero.burn=(e.hero.burn||0)+n;break
   case 'scry':this.scry(p,n);break
   case 'mana':p.mana=Math.min(10,p.mana+n);break
   case 'strike':if(t)this.hit(t,n,src);break
   case 'splash':if(t)this.live(e).forEach(u=>{if(u!==t)this.hit(u,n,src)});break
   case 'sweep':this.hit(e.hero,n,src);this.live(e).forEach(u=>this.hit(u,n,src));break
   case 'shieldT':if(t)t.sh=(t.sh||0)+n;break
   case 'healT':if(t)this.heal(t,n);break
   case 'rallySurvivor':if(t&&!t.hero&&t.i===p.i&&t.hp>0)this.buff(t,n,0);break
   case 'attackUp':if(t&&!t.hero)this.buff(t,n,0);break
   case 'healthUp':if(t&&!t.hero)this.buff(t,0,n);break
   case 'buffT':if(t&&!t.hero)this.buff(t,n,n);break
   case 'weakenT':if(t&&!t.hero)t.atk=Math.max(0,t.atk-n);break
   case 'burnT':if(t)t.burn=(t.burn||0)+n;break
   case 'erodeT':if(t)t.dot=(t.dot||0)+n;break
   case 'iceT':if(t&&!t.hero)t.ice=true;break
   case 'shockT':if(t)t.shock=(t.shock||0)+n;break
   case 'windT':if(t)t.wind=(t.wind||0)+n;break
   case 'freezeT':if(t&&!t.hero)t.freeze=true;break
   case 'summon':{
    const tok=summonable(token)
    if(tok)for(let i=0;i<n;i++)this.summon(p,{id:tok.id,gen:true})
    break
   }
   case 'discard':for(let i=0;i<n;i++)this.discard(e);break
   case 'shieldAll':this.all(p).forEach(u=>u.sh=(u.sh||0)+n);break
   case 'healAll':this.all(p).forEach(u=>this.heal(u,n));break
   case 'buffAll':this.live(p).forEach(u=>this.buff(u,n,n));break
   case 'weakenAll':this.live(e).forEach(u=>u.atk=Math.max(0,u.atk-n));break
  }
 }
 customEffect(p,source,row,ctx,target){
  const e=this.players[1-p.i]
  const self=ctx.unit||(source&&source.uid?source:null)||null
  const env={p,e,source,self,target:target||null,scope:{n:row.n},steps:0,label:row.label||'自定义效果'}
  this.customRun(env,row.custom||[],0)
 }
 customRun(env,ops,depth){
  if(!Array.isArray(ops))return
  for(const op of ops){
   if(env.steps++>300)return
   this.customStep(env,op,depth)
   if(env.steps>300)return
  }
 }
 customStep(env,op,depth){
  if(!op||typeof op!=='object')return
  const p=env.p
  if(op.do==='nop')return
  if(op.do==='if'){
   if(this.customValue(op.cond,env))this.customRun(env,op.then||[],depth+1)
   else this.customRun(env,op.else||[],depth+1)
   return
  }
  if(op.do==='forEach'){
   const list=this.customSelect(op.from,env),name=op.as||'it'
   const hasIt=Object.hasOwn(env.scope,'it'),oldIt=env.scope.it
   const hasName=Object.hasOwn(env.scope,name),oldName=env.scope[name]
   for(const item of list){
    env.scope.it=item;env.scope[name]=item
    if(op.where&&!this.customValue(op.where,env))continue
    this.customRun(env,op.body||[],depth+1)
    if(env.steps>300)break
   }
   if(hasIt)env.scope.it=oldIt;else delete env.scope.it
   if(hasName)env.scope[name]=oldName;else delete env.scope[name]
   return
  }
  if(op.do==='repeat'){
   let n=Number(this.customValue(op.n,env))
   if(!Number.isFinite(n))n=0
   n=Math.max(0,Math.min(20,Math.floor(n)))
   for(let i=0;i<n;i++){this.customRun(env,op.body||[],depth+1);if(env.steps>300)break}
   return
  }
  if(op.do==='let'){env.scope[op.name]=this.customValue(op.value,env);return}
  if(op.do==='add'){
   const base=Number(env.scope[op.name]),inc=Number(this.customValue(op.value,env))
   env.scope[op.name]=(Number.isFinite(base)?base:0)+(Number.isFinite(inc)?inc:0)
   return
  }
  if(op.do==='delay'){
   this.timers.push({
    at:op.at,owner:p.i,dueSeq:op.at==='nextStart'?this.turnSeq+(this.turn===p.i?2:1):null,
    source:env.source,self:env.self,target:env.target,scope:{...env.scope},ops:op.body||[],label:env.label
   })
   return
  }
  if(op.do==='destroy'){
   const t=this.customTarget(env,op.to)
   if(t&&!t.hero){this.destroy(t);this.log('自定义效果尝试摧毁了「'+C[t.id].name+'」')}
   return
  }
  this.customPrimitive(env,op)
 }
 customPrimitive(env,op){
  const action=op.do
  if(action==='custom'||Object.hasOwn(Forge.arrival,action)||!Object.hasOwn(Forge.actions,action))return
  const template=String(Forge.actions[action])
  let n=1
  if(template.includes('{n}')){
   n=Number(this.customValue(op.n==null?1:op.n,env))
   if(!Number.isFinite(n))n=1
   n=Math.floor(n)
   n=action==='scry'?Math.max(0,Math.min(5,n)):Math.max(0,Math.min(99,n))
  }
  if(template.includes('{n}')&&n<1)return
  if(Object.hasOwn(Forge.passives,action)){
   const id=env.source?.id??env.self?.id
   if(id!=null)env.p.passive={id,passiveEffect:{...Forge.passives[action],n}}
   return
  }
  const needs=action==='rallySurvivor'||template.includes('目标')
  const t=needs?this.customTarget(env,op.to):null
  const src=env.self&&!env.self.hero&&env.self.hp>0&&this.players[env.self.i]?.board.includes(env.self)?env.self:null
  this.applyRowAction(env.p,action,n,t,src,op.token)
 }
 customSelect(name,env){
  const p=env.p,e=env.e
  if(name==='enemyMinions')return this.live(e)
  if(name==='enemyCharacters')return [e.hero,...this.live(e)]
  if(name==='allyMinions')return this.live(p)
  if(name==='allyCharacters')return [p.hero,...this.live(p)]
  if(name==='minions')return [...this.live(p),...this.live(e)]
  if(name==='characters')return [p.hero,...this.live(p),e.hero,...this.live(e)]
  return []
 }
 customCount(sel,env){
  if(typeof sel==='string'){
   const p=env.p,e=env.e
   if(['enemyMinions','enemyCharacters','allyMinions','allyCharacters','minions','characters'].includes(sel))return this.customSelect(sel,env).length
   if(sel==='ownHand')return p.hand.length
   if(sel==='enemyHand')return e.hand.length
   if(sel==='ownDeck')return p.deck.length
   if(sel==='enemyDeck')return e.deck.length
   if(sel==='ownGrave')return p.grave.length
   if(sel==='enemyGrave')return e.grave.length
   return 0
  }
  if(!sel||typeof sel!=='object')return 0
  const list=this.customSelect(sel.from,env)
  if(!sel.where)return list.length
  const hasIt=Object.hasOwn(env.scope,'it'),oldIt=env.scope.it
  let count=0
  for(const item of list){
   env.scope.it=item
   if(this.customValue(sel.where,env))count++
  }
  if(hasIt)env.scope.it=oldIt;else delete env.scope.it
  return count
 }
 customTarget(env,ref){
  if(typeof ref!=='string')return null
  if(ref==='target')return this.customAlive(env.target)
  if(ref==='source')return this.customAlive(env.source&&env.source.uid?env.source:null)
  if(ref==='self')return this.customAlive(env.self)
  if(ref==='myHero')return env.p.hero
  if(ref==='enemyHero')return env.e.hero
  if(Object.hasOwn(Forge.randomModes,ref)){
   const p=env.p,e=env.e
   const lists={random:[p.hero,...this.live(p),e.hero,...this.live(e)],randomMinion:[...this.live(p),...this.live(e)],randomEnemy:[e.hero,...this.live(e)],randomEnemyMinion:this.live(e),randomAlly:[p.hero,...this.live(p)],randomAllyMinion:this.live(p)}
   const choices=(lists[ref]||[]).filter(u=>u&&u.hp>0)
   return choices.length?pick(choices):null
  }
  const u=env.scope[ref]
  return u&&typeof u==='object'&&u.uid?this.customAlive(u):null
 }
 customAlive(u){
  if(!u)return null
  if(u.hero)return u.hp>0?u:null
  return u.hp>0&&this.players[u.i]?.board.includes(u)?u:null
 }
 customValue(v,env){
  if(typeof v==='number')return Number.isFinite(v)?v:0
  if(typeof v==='boolean')return v
  if(!v||typeof v!=='object')return 0
  if(Object.hasOwn(v,'stat')){
   const u=this.customTarget(env,v.of)
   if(!u)return 0
   if(v.stat==='mana'||v.stat==='cap')return u.hero?this.players[u.i][v.stat]:0
   if(v.stat==='hp')return u.hp
   if(v.stat==='max')return u.max
   if(v.stat==='atk')return u.hero?0:this.atk(u)
   if(v.stat==='sh')return u.sh||0
   if(v.stat==='burn')return u.burn||0
   if(v.stat==='dot')return u.dot||0
   if(v.stat==='shock')return u.shock||0
   if(v.stat==='wind')return u.wind||0
   if(v.stat==='crown')return u.crown||0
   return 0
  }
  if(Object.hasOwn(v,'count'))return this.customCount(v.count,env)
  if(Object.hasOwn(v,'var'))return env.scope[v.var]??0
  if(Object.hasOwn(v,'if'))return this.customValue(v.if,env)?this.customValue(v.then,env):this.customValue(v.else,env)
  if(Object.hasOwn(v,'not'))return !this.customValue(v.not,env)
  if(Object.hasOwn(v,'exists'))return !!this.customTarget(env,v.exists)
  if(Object.hasOwn(v,'alive'))return !!this.customTarget(env,v.alive)
  if(Object.hasOwn(v,'and'))return v.and.every(x=>!!this.customValue(x,env))
  if(Object.hasOwn(v,'or'))return v.or.some(x=>!!this.customValue(x,env))
  const pair=k=>[this.customValue(v[k][0],env),this.customValue(v[k][1],env)]
  if(Object.hasOwn(v,'add')){const [a,b]=pair('add');return Number(a)+Number(b)}
  if(Object.hasOwn(v,'sub')){const [a,b]=pair('sub');return Number(a)-Number(b)}
  if(Object.hasOwn(v,'mul')){const [a,b]=pair('mul');return Number(a)*Number(b)}
  if(Object.hasOwn(v,'div')){const [a,b]=pair('div');return Number(b)?Number(a)/Number(b):0}
  if(Object.hasOwn(v,'min')){const [a,b]=pair('min');return Math.min(Number(a),Number(b))}
  if(Object.hasOwn(v,'max')){const [a,b]=pair('max');return Math.max(Number(a),Number(b))}
  if(Object.hasOwn(v,'lt')){const [a,b]=pair('lt');return a<b}
  if(Object.hasOwn(v,'lte')){const [a,b]=pair('lte');return a<=b}
  if(Object.hasOwn(v,'gt')){const [a,b]=pair('gt');return a>b}
  if(Object.hasOwn(v,'gte')){const [a,b]=pair('gte');return a>=b}
  if(Object.hasOwn(v,'eq')){const [a,b]=pair('eq');return a===b}
  if(Object.hasOwn(v,'ne')){const [a,b]=pair('ne');return a!==b}
  return 0
 }
 takeStartTimers(owner){
  const due=this.timers.filter(t=>t.at==='nextStart'&&t.owner===owner&&t.dueSeq<=this.turnSeq)
  this.timers=this.timers.filter(t=>!due.includes(t))
  return due
 }
 runEndTimers(){
  for(let wave=0;wave<10;wave++){
   const due=this.timers.filter(t=>t.at==='end')
   if(!due.length)return
   this.timers=this.timers.filter(t=>t.at!=='end')
   for(const t of due)this.runCustomTimer(t)
  }
 }
 runCustomTimer(t){
  const p=this.players[t.owner]
  this.log((C[t.source?.id]?.name||'自定义效果')+' · 延时触发')
  const env={p,e:this.players[1-t.owner],source:t.source,self:t.self,target:t.target,scope:{...t.scope},steps:0,label:t.label}
  this.customRun(env,t.ops,0)
 }
 pickTarget(p,source,row,ctx={}){
  const e=this.players[1-p.i]
  const one=a=>a.length?a[Math.floor(Math.random()*a.length)]:null
  const s=row.target
  if(s==='chosen'||s==='foe'||s==='enemy'||s==='ally'||s==='allies'||s==='any')return ctx.target||null
  if(s==='self')return ctx.unit||ctx.owner||source
  if(s==='enemyHero')return e.hero
  if(s==='ownHero')return p.hero
  if(Object.hasOwn(Forge.randomModes,s)){
   const choices={random:this.all(p).concat(this.all(e)),randomMinion:p.board.concat(e.board),randomEnemy:this.all(e),randomEnemyMinion:e.board,randomAlly:this.all(p),randomAllyMinion:p.board}
   return one(choices[s].filter(v=>v.hp>0&&!(v.hero&&row.action==='iceT')))
  }
  if(s==='hurt')return one(e.board.filter(hurt))
  if(s==='broken')return one(e.board.filter(v=>hurt(v)||v.sh))
  if(s==='attack')return ctx.target||null
  return ctx.target||null
 }
 zoneTriggers(p,when,passive=p.passive,ctx={}){
  for(const u of this.live(p))if(!u.freeze){
   this.trigger(p,u,when,{unit:u})
  }
  for(const f of p.fields)this.trigger(p,f,when,ctx)
  if(p.specialField?.id)this.trigger(p,p.specialField,when)
  if(passive===p.passive)this.trigger(p,passive,when)
 }
 clean(){
  // Reserve revived units' slots and spend all charges before any death
  // effects run. Damage from those effects starts a new wave.
  while(true){
   const wave=[]
   for(const p of this.players){
    const grace=!p.savedByNirvana&&p.fields.find(f=>f.nirvana)
    if(grace){
     const v=this.all(p).find(u=>u.hp<=0&&!u.purged&&!u.revive&&u.max>0)
     if(v){p.savedByNirvana=true;v.hp=1;this.heal(v,grace.nirvana);this.log('无余涅槃 · 免于消灭')}
    }
    for(const u of p.board)if(u.hp<=0){
     wave.push({p,u})
     if(u.revive&&!u.purged&&u.max>0){
      u.hp=Math.min(u.max,u.revive);u.revive=0
      this.log(C[u.id].name+' · 长生复起，触发谢幕')
     }else{
      if(!u.purged)p.grave.push(u.card)
      this.log('「'+C[u.id].name+'」离场')
     }
    }
    if(p.board.some(u=>u.hp<=0))p.board=this.live(p)
   }
   if(!wave.length)break
   for(const {p,u} of wave){
    this.trigger(p,u,'death',{unit:u})
    if(native(u)===21)this.hit(this.players[1-p.i].hero,val(u).伤害)
    if(native(u)===24)this.scry(p,val(u).推演)
    if(native(u)===93)this.draw(p,val(u).抽牌)
    if(u.id===110)this.draw(p)
    if(u.id===109)this.heal(p.hero,1)
   }
  }
  const [a,b]=this.players.map(p=>p.hero.hp<=0)
  if(a||b){this.result=a&&b?2:a?1:0;this.choice=null}
 }
 slots(p){return p.board.length+p.fields.length}
 full(p){return this.slots(p)>=7}
 setSpecial(p,f){
  if(p.specialField?.id)p.grave.push(p.specialField)
  p.specialField=f
 }
 summon(p,c){
  if(this.full(p))return
  const {id}=c,d=C[id]
  const u={id,uid:'m'+(++this.seq),i:p.i,card:c,hp:d.hp,max:d.hp,atk:d.atk,sh:0,fresh:true,spent:false,progress:0,grants:[]}
  if(d.aeonSkills){u.rites=[];u.casts=0}
  if(kw(u,'长生'))u.revive=1
  u.barrier=kw(u,'屏障');u.stealth=kw(u,'隐匿')
  p.board.push(u)
  this.trigger(p,u,'enter',{unit:u})
  this.event('enter',{uid:u.uid})
  return u
 }
 atk(u){return u.atk+(native(u)===64?this.live(this.players[u.i]).filter(v=>v!==u&&kw(v,'虫群')).length*val(u).攻击:0)}
 aeonError(u,k){
  if(!Number.isInteger(k)||!u?.rites||!C[u.id].aeonSkills[k]||!this.me.board.includes(u)||!this.active||u.hp<=0)return '不可用'
  if(u.rites.includes(k))return '已使用'
  if(u.freeze)return '禁锢中'
  if(u.casts>=2)return '本回合已满'
  return ''
 }
 useAeon(u,k,t){
  if(this.aeonError(u,k))return false
  const s=C[u.id].aeonSkills[k],{action,n}=s,p=this.me,e=this.opp
  if(action==='strike'&&(t?!this.targets('enemy').includes(t):this.targets('enemy').length))return false
  u.rites.push(k);u.casts++
  this.log(C[u.id].name+' · '+s.name+' · '+Forge.aeonText(s))
  switch(action){
   case 'annihilate':this.arrival(p,u,null,'annihilate',1);break
   case 'halve':
    for(const a of this.players){
     const count=Math.floor(a.deck.length/2)
     a.grave.push(...a.deck.splice(0,count))
     this.log(this.label(a)+'的牌库被摧毁 '+count+' 张牌')
    }
    break
   case 'sweep':for(const v of [e.hero,...this.live(e)])this.hit(v,n,u);break
   case 'portal':this.setSpecial(p,{kind:'portal',name:'反物质军团传送门'});break
   case 'blood':this.hit(p.hero,n);this.draw(p,n);break
   case 'draw':this.draw(p,n);break
   case 'heal':this.heal(p.hero,n);break
   case 'damage':this.hit(e.hero,n,u);break
   case 'strike':if(t)this.hit(t,n,u);break
   case 'area':this.live(e).forEach(v=>this.hit(v,n,u));break
   case 'quake':for(const v of [...this.live(p),...this.live(e)])if(v!==u)this.hit(v,n,u);break
  }
  this.finish()
  return true
 }
 attackTargets(u,ignoreIce=false){
  if(u?.rites&&(u.rites.length<4||u.casts))return []
  if(!this.active||!u||u.hp<=0||u.hero||u.i!==this.turn||u.spent||u.freeze||(!ignoreIce&&u.ice)||!this.atk(u)||!this.me.board.includes(u))return []
  if(u.fresh&&!kw(u,'突进')&&!kw(u,'冲锋'))return []
  const line=this.live(this.opp)
  const parts=line.some(v=>[276,277,278,440].includes(v.id))
  const a=line.filter(v=>!v.stealth&&!(parts&&v.ancient&&!v.freeze))
  const taunts=a.filter(v=>kw(v,'嘲讽'))
  if(kw(u,'锁敌'))return u.fresh&&!kw(u,'冲锋')?[]:[this.opp.hero]
  if(taunts.length)return taunts
  return [...(kw(u,'锁敌')?[]:a),...(u.fresh&&!kw(u,'冲锋')?[]:[this.opp.hero])]
 }
 attack(u,t){
  if(!this.attackTargets(u).includes(t))return false
  u.spent=true;u.stealth=false
  this.log(C[u.id].name+' 攻击 '+(t.hero?'英雄':C[t.id].name))
  this.event('attack',{from:u.uid,to:t.uid})
  const p=this.players[u.i]
  if([131,300,339].includes(u.id)){
   for(const sword of this.activeUnits(p))if(sword.id===10001&&t.hp>0)this.trigger(p,sword,'sword',{target:t,unit:sword})
  }
  const engaged=t.hp>0
  const back=t.hero||!engaged?0:this.atk(t)
  const sides=t.hero?[]:this.neighbours(t)
  this.hit(t,this.atk(u)+(t.hero&&kw(u,'猎杀')?1:0),u,true)
  // A sword or another unit's follow-up cannot earn the attacker a kill.
  if(engaged&&!t.hero&&t.hp<=0&&kw(u,'再动')&&!u.reran){u.reran=true;u.spent=false}
  else if(u.double&&!u.doubled){u.spent=false;u.doubled=true}
  if(u.blast||kw(u,'扩散'))for(const v of sides)this.hit(v,u.blast||1,u)
  this.hit(u,back,t)
  if(engaged&&kw(t,'反击')&&!t.freeze&&!t.hero)this.hit(u,1,t)
  for(const v of this.activeUnits(p)){
   const n=v.follow||(kw(v,'追击')?1:0)
   if(n&&v!==u&&!v.followed&&t.hp>0){
    v.followed=true;v.stealth=false
    this.log(C[v.id].name+' · 追击 '+n)
    this.hit(t,n,v)
   }
  }
  this.later(()=>{
   if(u.hp>0&&!u.freeze){
    this.trigger(p,u,'attack',{target:t,unit:u})
   }
  })
  if(t.hp>0)for(const f of this.opp.fields)this.trigger(this.opp,f,'damaged',{attacker:u,defender:t})
  if(!t.hero&&!t.freeze&&t.hp>0){
   const q=this.players[t.i]
   this.later(()=>{
    if(t.hp>0){
     this.trigger(q,t,'damaged',{target:u,unit:t})
    }
   })
  }
  this.finish()
  return true
 }
 targets(m){
  const random=Object.hasOwn(Forge.randomModes,m)
  const a=this.live(this.me), b=this.live(this.opp).filter(u=>random||!u.stealth)
  switch(random?Forge.randomModes[m]:m){
   case 'character':return a.concat(b,this.me.hero,this.opp.hero)
   case 'ownHero':return [this.me.hero]
   case 'enemyHero':return [this.opp.hero]
   case 'allies':return this.all(this.me)
   case 'ally':return a
   case 'any':return a.concat(b)
   case 'foe':return b.concat(this.opp.hero)
   case 'enemy':return b
   case 'hurt':return b.filter(hurt)
   case 'broken':return b.filter(t=>hurt(t)||t.sh)
   default:return []
  }
 }
 cost(c){return Math.max(0,C[c.id].cost-(c.cut||0)-(isSpell(C[c.id])?this.me.cut:0))}
 options(id){
  if(!C[id].native||id===4&&this.me.unique)return null
  const r=C[id].params
  if(id===4)return ['全体随从 +'+r.攻击+'/+'+r.生命,'全体友方恢复 '+r.治疗+' 点生命']
  if(id===72)return ['自伤 '+r.自伤+' 点，抽 '+r.抽牌+' 张牌','对一个敌方随从造成 '+r.伤害+' 点伤害']
  if(id===101)return ['对一个敌方随从造成 '+r.伤害+' 点伤害','抽 '+r.抽牌+' 张牌并恢复 '+r.治疗+' 点生命']
  return null
 }
 allowed(k,boost=false){
  const p=this.me,c=p.hand[k]
  if(!this.active||!c)return '请等待你的回合'
  const d=C[c.id]
  const x=boost===true?d.extra:Number(boost)
  if(!Number.isInteger(x)||x<0||x>d.extra)return '无法强化'
  if(this.cost(c)+x>p.mana)return '战技点不足'
  if(boost&&!d.extra)return '无法强化'
  if(this.full(p)&&(isMinion(d)||isBlessing(d)&&d.field!=='特殊'))return '场上七个位置已满'
  if(!isMinion(d)&&mode(c.id)&&!this.targets(mode(c.id)).length)return targetLabels[mode(c.id)]+' · 当前无目标'
  if(c.id===107&&p.mana>=10)return '战技点已满'
  return ''
 }
 play(k,t=null,b=0,boost=false){
  if(this.allowed(k,boost))return false
  const p=this.me,c=p.hand[k],id=c.id,d=C[id],m=mode(id,b)
  if(this.options(id)&&(!this.options(id)[b]||m&&!this.targets(m).length))return false
  const choices=this.targets(m)
  if(Object.hasOwn(Forge.randomModes,m))t=choices.length?pick(choices):null
  if(m&&choices.length&&!choices.includes(t))return false
  if(!m||!choices.length)t=null
  boost=boost===true?d.extra:Number(boost)
  p.mana-=this.cost(c)+boost
  if(p.fortune)this.heal(p.hero,1)
  p.hand.splice(k,1)
  this.log(this.label(p)+'打出「'+d.name+'」'+(boost?' · 爆能强化 +'+boost:''))
  this.event('play',{id,i:p.i})
  if(isBlessing(d)){
   const field={...c,uses:d.uses,cd:0,used:false}
   if(d.field==='特殊')this.setSpecial(p,field)
   else p.fields.push(field)
   this.trigger(p,field,'play',{target:t})
  }else{
   const u=isMinion(d)?this.summon(p,c):null
   if(!u){p.grave.push(c);p.cut=0;p.spells++}
   if(d.native!==false)this.effect(id,t,u,b,boost)
   if(!u){const before=p.passive;this.later(()=>this.spellTriggers(p,before,id))}
   this.trigger(p,u||c,'play',{target:t,unit:u,boost})
   if(!u&&m==='ally'&&t&&d.effects?.some(r=>r.when!=='play'))t.grants.push(id)
  }
  this.finish()
  return true
 }
 spellTriggers(p,before=p.passive,spell){
  const e=this.players[1-p.i]
  for(const u of this.live(p)){
   if(u.freeze)continue
   if(!u.used&&native(u)===83){u.used=true;u.atk+=val(u).攻击}
   if(!u.used&&native(u)===87&&this.live(e).length){u.used=true;this.hit(pick(this.live(e)),val(u).伤害,u)}
  }
  this.zoneTriggers(p,'spell',before,{spell})
  const f=p.field
  if(f&&!f.used&&[6,35,92,106].includes(native(f))){
   f.used=true
   const r=val(f)
   if(f.id===6)p.unique?this.draw(p,r.抽牌):this.scry(p,r.推演)
   else if(f.id===35)pick([()=>this.draw(p,r.抽牌),()=>p.hero.sh+=r.护盾,()=>this.scry(p,r.推演)])()
   else this.scry(p,r.推演)
  }
 }
 effect(id,t,u,b,boost){
  const p=this.me,e=this.opp,h=p.hero,un=p.unique,r=C[id].params
  const area=n=>this.live(e).forEach(v=>this.hit(v,n,u))
  const draw=(k=1)=>this.draw(p,k)
  const make=(j,n=1)=>{while(n-->0)this.summon(p,{id:j,gen:true})}
  const gift=n=>{while(n-->0)e.deck.push({id:60,gen:true});shuffle(e.deck)}
  const poison=(v,extra=false)=>{if(v){this.hit(v,extra?r.强化伤害:r.伤害,u);v.dot=(v.dot||0)+(extra?r.强化侵蚀:r.侵蚀)}}
  switch(id){
   case 1:p.board.filter(v=>v!==u).forEach(v=>this.buff(v,r.攻击,un?r.生命:0));break
   case 2:if(hurt(h))draw(r.抽牌);break
   case 3:case 95:this.scry(p,r.推演);break
   case 4:
    if(!b||un)p.board.forEach(v=>this.buff(v,r.攻击,r.生命))
    if(b||un)this.all(p).forEach(v=>this.heal(v,r.治疗))
    break
   case 5:case 54:this.scry(p,r.推演,()=>{if(p.spells>=r.连携)draw(r.抽牌)});break
   case 16:this.scry(p,r.推演,()=>{if(un)draw(r.抽牌)});break
   case 17:area(r.伤害);this.heal(h,e.board.filter(v=>v.hp<=0).length*r.治疗);break
   case 20:case 74:this.hit(h,r.自伤);break
   case 23:case 97:this.hit(t,r.伤害,u);break
   case 27:this.buff(t,-r.削弱,0);break
   case 28:case 30:area(r.伤害);break
   case 29:this.hit(t,t?.sh?r.破盾伤害:r.伤害,u);break
   case 31:area(r.伤害);break
   case 32:make(108,2);break
   case 33:case 45:e.board.forEach(v=>v.dot=(v.dot||0)+(id===45&&hurt(v)?r.受伤侵蚀:r.侵蚀));break
   case 36:this.scry(p,r.推演,()=>{if(un)h.sh+=r.护盾});break
   case 37:this.all(p).forEach(v=>v.sh+=r.护盾+(un?r.额外护盾:0));break
   case 38:case 55:this.scry(p,r.推演,()=>draw(r.抽牌+(boost?r.强化抽牌:0)));break
   case 39:make(109,2);break
   case 43:{
    const v=pick(this.all(e));this.hit(v,r.伤害)
    if(!v.hero)this.hit(pick(this.live(e)),r.追加)
    break
   }
   case 44:{const wounded=hurt(t);this.hit(t,r.伤害);if(wounded)area(r.追加);break}
   case 46:t.freeze=true;t.delay=r.侵蚀;break
   case 49:this.buff(t,r.攻击,r.生命);if(un)draw(r.抽牌);break
   case 51:this.arrival(p,u,t,'purgeCreated',1);break
   case 56:this.discover(p,un?2:1);break
   case 57:gift(p.board.some(v=>v!==u&&C[v.id].group==='假面愚者')?r.额外礼物:r.礼物);break
   case 59:
    poison(t)
    if(boost)this.later(()=>{
     const list=this.targets('enemy')
     if(list.length===1)poison(list[0],true)
     if(list.length>1)this.choice={i:p.i,kind:'target',cards:list,done:k=>poison(list[k],true)}
    })
    break
   case 60:this.gift(p);break
   case 61:{
    const card=pick(e.hand.filter(c=>isMinion(C[c.id])))
    if(card&&!this.full(e))this.buff(this.summon(e,e.hand.splice(e.hand.indexOf(card),1)[0]),r.攻击,r.生命)
    break
   }
   case 62:this.discard(e);this.draw(e);break
   case 63:e.grave.push(...e.deck.splice(0,r.磨牌));gift(r.礼物);break
   case 65:this.heal(t,r.治疗,true);break
   case 66:make(110);break
   case 70:this.hit(h,r.自伤);if(hurt(h))u.atk+=r.攻击;break
   case 71:this.hit(t,r.伤害,u);break
   case 72:if(b)this.hit(t,r.伤害,u);else{this.hit(h,r.自伤);draw(r.抽牌)}break
   case 73:this.hit(t,t&&hurt(t)?r.受伤伤害:r.伤害,u);break
   case 75:this.hit(t,r.伤害,u);break
   case 76:this.hit(h,r.自伤);draw(r.抽牌);break
   case 77:area(r.伤害);this.hit(h,r.自伤);break
   case 78:this.hit(t,hurt(h)?r.受伤伤害:r.伤害);break
   case 81:{
    this.hit(t,r.伤害,u)
    const list=this.targets('enemy').filter(v=>v!==t)
    if(p.spells>=r.连携&&list.length){
     if(list.length===1)this.hit(list[0],r.追加,u)
     else this.choice={i:p.i,kind:'target',cards:list,done:k=>this.hit(list[k],r.追加,u)}
    }break
   }
   case 82:case 88:draw(r.抽牌+(un?r.额外抽牌:0));break
   case 84:if(p.spells)draw(r.抽牌);break
   case 85:this.discover(p,1);break
   case 86:this.scry(p,r.推演,()=>{if(p.power)draw(r.抽牌)});break
   case 89:this.buff(t,r.攻击,r.生命);if(p.spells>=2)draw(r.抽牌);break
   case 90:area(r.伤害+(p.spells>=r.连携?r.追加:0));break
   case 91:case 105:draw(r.抽牌+(un?r.额外抽牌:0));break
   case 96:this.heal(t,r.治疗);if(p.power)draw(r.抽牌);break
   case 98:p.cut+=r.减费;break
   case 99:if(t)t.sh+=r.护盾;break
   case 100:if(t){this.buff(t,r.攻击,r.生命);draw(r.抽牌)}break
   case 101:if(b){draw(r.抽牌);this.heal(h,r.治疗)}else this.hit(t,r.伤害,u);break
   case 102:this.scry(p,r.推演,()=>draw(r.抽牌));break
   case 103:this.heal(t,r.治疗);draw(r.抽牌);break
   case 104:{const wounded=hurt(t);this.hit(t,r.伤害);if(wounded)draw(r.抽牌);break}
   case 107:p.mana++;break
  }
 }
 skillMode(field=false){return field?(this.me.field?.id===58?'ally':''):powerModes[this.me.path]}
 skillError(field=false){
  const p=this.me,f=p.field
  if(!this.active)return '请等待你的回合'
  if(field){
   if(!f?.uses)return '没有可用次数'
   if(f.cd)return '祝福冷却中'
  }else if(p.power)return '本回合已使用'
  if(p.mana<(field?(val(f).激活??0):2))return '战技点不足'
  if(!field&&p.hero.freeze)return '冻结中'
  if(!field&&p.path==='繁育'&&this.full(p))return '场上七个位置已满'
  const m=this.skillMode(field)
  if(m&&!this.targets(m).length)return '没有合法目标'
  return ''
 }
 echo(p,target,belowHalf=false){
  for(const f of p.fields)this.trigger(p,f,'echo',{target,belowHalf})
 }
 skill(t,field=false){
  if(this.skillError(field))return false
  const p=this.me,e=this.opp,f=p.field,m=this.skillMode(field)
  if(m&&!this.targets(m).includes(t))return false
  const belowHalf=t&&t.hp*2<t.max
  p.mana-=field?(val(f).激活??0):2
  this.log(this.label(p)+'发动「'+(field?C[f.id].name:p.path+'回响')+'」')
  if(field){
   f.cd=val(f).冷却;f.uses--
   if(f.id===58)t.sh+=val(f).护盾
   if(f.id===10)this.scry(p,val(f).推演,()=>{if(p.unique)this.draw(p,val(f).抽牌)})
  }else{
   p.power=true
   switch(p.path){
    case '毁灭':this.hit(t,p.hero.hp<=15?2:1);break
    case '智识':this.scry(p,2,p.spells?()=>this.draw(p):null);break
    case '巡猎':this.hit(t,1);{const u=pick(this.live(p));if(u){u.atk+=2;u.temp=(u.temp||0)+2}};break
    case '同谐':this.buff(t,1,1);t.sh++;break
    case '存护':t.sh+=2;break
    case '丰饶':this.heal(t,2);this.buff(pick(this.live(p)),0,1);break
    case '虚无':this.hit(t,1);t.dot=(t.dot||0)+1;break
    case '记忆':t.freeze=true;break
    case '繁育':this.summon(p,{id:108,gen:true});break
    case '欢愉':{
     const list=[()=>this.hit(pick(this.all(e)),2),()=>this.draw(p)]
     if(p.board.length)list.push(()=>this.buff(pick(p.board),2,2))
     pick(list)()
    }
   }
  }
  if(!field){
   this.echo(p,t,belowHalf)
   if((p.hero.double||p.fields.some(f=>f.echoTwice))&&!p.hero.doubled){p.hero.doubled=true;p.power=false}
  }
  this.finish()
  return true
 }
 forecast(){
  if(!this.encounter)return null
  const script=this.encounter.script
  return script[this.stage%script.length]
 }
 enemyStep(){
  const [name,move,n]=this.forecast()
  const p=this.me,e=this.opp
  this.log(this.encounter.name+' · '+name)
  this.stage++
  switch(move){
   case 'call':this.summon(p,{id:n,gen:true});break
   case 'shield':p.hero.sh+=n;break
   case 'damage':this.hit(e.hero,n);break
   case 'sweep':this.all(e).forEach(v=>this.hit(v,n));break
   case 'freeze':{
    const target=this.live(e).sort((a,b)=>this.atk(b)-this.atk(a))[0]
    if(target)target.freeze=true
    break
   }
   case 'buff':this.live(p).forEach(v=>this.buff(v,n,n));break
  }
 }
 start(){
  const p=this.me
  this.turnSeq++
  const startTimers=this.takeStartTimers(p.i)
  if(this.first===this.turn)this.round++
  this.log('第 '+this.round+' 回合 · '+this.label(p)+'的回合')
  this.event('turn',{i:p.i})
  p.cap=Math.min(10,p.cap+1);p.mana=p.cap
  p.power=false;p.spells=0;p.cut=0;p.hero.doubled=false
  for(const a of this.players){
   if(a.field)a.field.used=false
   for(const v of a.board){v.used=false;v.wounded=false}
  }
  if(p.field?.cd)p.field.cd--
  for(const u of this.all(p)){
   if(u.dot){this.hit(u,u.dot);u.dot--}
   if(u.hero)continue
   u.fresh=false;u.spent=false;u.followed=false;u.reran=false;u.doubled=false
   if(u.rites)u.casts=0
   if(u.hp<=0||u.freeze)continue
   if(kw(u,'燃魂')){this.hit(u,1);u.atk++}
  }
  this.clean()
  if(this.result!==null)return
  if(this.encounter&&p.i===1&&this.round>=3&&this.round%2===1){
   this.enemyStep()
   this.clean()
   if(this.result!==null)return
  }
  this.draw(p)
  this.zoneTriggers(p,'start')
  if(native(p.field)===34&&p.unique)this.draw(p,val(p.field).抽牌)
  if(native(p.field)===67&&p.hand.length)this.later(()=>{
   this.choice={i:p.i,kind:'discard',cards:p.hand.slice(),done:k=>{p.grave.push(...p.hand.splice(k,1));this.draw(p)}}
  })
  if(startTimers.length)this.later(()=>startTimers.forEach(t=>this.runCustomTimer(t)))
 }
 end(){
  if(!this.active)return false
  if(this.practice){this.result=1;return true}
  const p=this.me
  // Snapshot adjacency before any deaths or end-of-turn summons.
  const line=p.board.slice()
  for(const u of line)if(u.ice&&this.attackTargets(u,true).length)u.ice=false
  for(const u of [p.hero,...line]){
   this.tick(u,line,true)
   if(u.temp){u.atk=Math.max(0,u.atk-u.temp);u.temp=0}
   if(u.delay){u.dot=(u.dot||0)+u.delay;u.delay=false}
  }
  this.zoneTriggers(p,'end')
  if(p.fortune)p.fortune--
  if(p.specialField?.kind==='portal'){
   const ally=pick(pool.filter(c=>isMinion(c)&&c.group==='反物质军团'&&!c.aeonSkills&&!derivative(c)))
   if(ally&&this.summon(p,{id:ally.id,gen:true}))this.log('传送门召唤了「'+ally.name+'」')
   else this.log('传送门未能召唤 · '+(ally?'场上七个位置已满':'没有可用随从'))
  }
  if(native(p.field)===8&&hurt(p.hero))this.heal(p.hero,val(p.field).治疗)
  this.runEndTimers()
  this.clean()
  const switchTurn=()=>{
   if(this.queue.length){this.later(switchTurn);return}
   for(const v of this.all(p))v.freeze=false
   for(const a of this.players)for(const v of this.all(a))if(v.broken){
    v.tough=v.maxTough;v.vulnerable=0;v.broken=false
   }
   this.turn=1-this.turn;this.start()
  }
  this.later(switchTurn)
  this.finish()
  return true
 }

 // Re-evaluate after each action. Never inspect the opponent's hand or future draws.
 ai(){
  const q=this.choice,p=this.me,e=this.opp
  const best=(list,score)=>list.slice().sort((a,b)=>score(b)-score(a))[0]
  if(q){
   const a=this.players[q.i]
   const score=k=>{
    const d=C[q.cards[k].id]
    return (d.cost<=a.cap+1?5:0)+d.cost*.45+(isMinion(d)?2:0)-(q.kind==='discard'&&d.id===107?10:0)
   }
   const indices=q.cards.map((_,k)=>k)
   if(q.kind==='scry')this.resolve(indices.sort((x,y)=>score(y)-score(x)),indices.filter(k=>score(k)>=5).length)
   else this.resolve(best(indices,k=>q.kind==='target'?10-q.cards[k].hp:q.kind==='discard'?-score(k):score(k)))
   return
  }
  if(!this.active)return
  for(const u of p.board)if(u.rites){
   const skills=C[u.id].aeonSkills
   const k=best(skills.map((_,i)=>i).filter(i=>!this.aeonError(u,i)),i=>{
    const {action,n}=skills[i]
    return {annihilate:14,portal:13,sweep:e.hero.hp+e.hero.sh<=n?30:12,halve:4,damage:10+n,strike:this.targets('enemy').length?9:0,area:e.board.length*3,quake:e.board.length-p.board.length+1,blood:p.hero.hp+p.hero.sh<=n?-100:2,heal:3,draw:2}[action]
   })
   if(k!=null){
    const s=skills[k]
    if(s.action==='blood'&&p.hero.hp+p.hero.sh<=s.n)continue
    return this.useAeon(u,k,s.action==='strike'?best(this.targets('enemy'),v=>this.atk(v)+(v.hp<=s.n?10:0)):null)
   }
  }
  const attackers=p.board.filter(v=>this.attackTargets(v).includes(e.hero))
  // Prefer breaking first, then spend rapid hits on vulnerability.
  attackers.sort((a,b)=>this.atk(b)-this.atk(a))
  if(attackers.length&&attackers.reduce((n,v)=>n+this.atk(v),0)>=e.hero.hp+e.hero.sh)return this.attack(attackers[0],e.hero)
  const choose=(m,id)=>best(this.targets(m),v=>{
   if(id===1198)return v.i!==p.i?-100:v.hero?1:this.atk(v)+(v.double?-10:0)
   if(id===118||id===176||id===196||id===1033)return v.hero?0:this.atk(v)+(v.spent||v.fresh?6:0)
   if(m==='character'&&C[id]?.effects.some(r=>['strike','shockT','windT','burnT','erodeT'].includes(r.action))&&v.i===p.i)return -100
   if(v.hero)return v.i===p.i?(m==='allies'&&id!==-2?(v.max-v.hp)*2+1:5):5+(v.max-v.hp)*.6
   if(id===139&&v.i===p.i)return (v.hp+v.sh<=1&&!v.barrier)?-100:(v.id===296&&!v.wounded?16:!v.fresh&&!v.spent?10:4)
   if(id===298&&v.i===p.i)return v.id===296&&v.hp>2&&!v.wounded?18:(v.hp+v.sh>2||v.barrier)?8:0
   if(m==='allies'&&id!==-2)return (v.max-v.hp)*2+(v.hero?1:0)
   if(v.i===p.i)return (m==='any'?-100:0)+(v.hero?5:this.atk(v)+v.hp*.3+(!v.spent?2:0))
   return this.atk(v)*1.1+(v.hp+v.sh<=2?6:0)+(kw(v,'嘲讽')?2:0)+(hurt(v)?2:0)
  })
  const acts=[]
  for(const [k,c] of p.hand.entries()){
   if(this.allowed(k))continue
   const {id}=c,d=C[id]
   if(id===107){
    if(p.hand.some(v=>this.cost(v)===p.mana+1&&!(isMinion(C[v.id])&&this.full(p))))acts.push([9,()=>this.play(k)])
    continue
   }
   const foe=this.targets('enemy')
   const b=id===101?+!foe.length:id===72?+!!foe.length:id===4?+this.all(p).some(v=>v.max-v.hp>=3):0
   const boost=Math.min(d.extra||0,p.mana-this.cost(c))
   const m=mode(id,b),t=id===315&&boost===3&&e.hero.tough?e.hero:choose(m,id)
   let score=2+this.cost(c)+(isMinion(d)?2:0)+(t?1:0)
   if([77,90,17,45].includes(id))score=e.board.length?e.board.length*3+2:-1
   if([20,74,70,76,77].includes(id)&&p.hero.hp<=2)score=-1
   if(id===76&&p.hand.length>=7||id===39&&this.full(p))score=-1
   if(isBlessing(d)&&d.field==='特殊'&&p.specialField?.id===id)score=-1
   if(id===98&&p.hand.some(v=>isSpell(C[v.id])))score+=3
   if(id===298&&!e.board.length||id===139&&t?.i===p.i&&t.hp+t.sh<=1&&!t.barrier)continue
   if(d.effects?.some(r=>r.action==='self'&&r.n>=p.hero.hp+p.hero.sh))continue
   if(d.effects?.some(r=>r.action==='annihilate')&&p.board.length>e.board.length+1)continue
   if(id===315)score+=boost
   if(id===1005&&!p.deck.some(v=>C[v.id].key.startsWith('hsr-s-')))continue
   if(id===107||score<0)continue
   acts.push([score,()=>this.play(k,t,b,boost)])
  }
  for(const field of [true,false]){
   if(this.skillError(field))continue
   const m=this.skillMode(field),t=choose(m,p.path==='存护'?-2:-1)
   if(m==='any'&&t.i===p.i||!field&&p.path==='丰饶'&&!hurt(t))continue
   if(!field&&p.path==='智识'&&!p.spells&&acts.length)continue
   if(!field&&p.path==='智识'&&(p.hand.length>=9||!p.deck.length))continue
   acts.push([field&&p.field.id===58?10:m==='any'&&t.hp<=2?6.5:1,()=>this.skill(t,field)])
  }
  if(acts.length&&best(acts,a=>a[0])[1]())return true
  const fights=[]
  for(const u of p.board)for(const v of this.attackTargets(u)){
   let score=3+(e.hero.hp<13?4:0)
   if(!v.hero){
    const kills=!v.barrier&&this.atk(u)>=v.hp+v.sh, dies=!u.barrier&&this.atk(v)>=u.hp+u.sh
    score=(kills?5+this.atk(v):1)+(dies?-this.atk(u):2)+(kw(v,'嘲讽')?3:0)
   }
   fights.push({u,v,score})
  }
  const f=best(fights,f=>f.score)
  if(f&&f.score>=0)return this.attack(f.u,f.v)
  return this.end()
 }
}
globalThis.Rail={families,variant,variantPool,Duel,playableDeck,pool,validate,fillDeck,classCount,sortDeck,kw,mode,targets:targetLabels,pick,count,maxCopies}
}
if(globalThis.DB?.cards)RailInit()
