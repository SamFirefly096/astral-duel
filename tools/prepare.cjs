// Map the numeric slots of the original 0.7 card text to editable effects.
// A dash denotes fixed rules (e.g. once per turn) or token stats.
const slots={
 1:'攻击 生命',2:'抽牌',3:'推演',4:'攻击 生命 治疗',5:'推演 连携 抽牌',6:'- 推演 抽牌',7:'- 护盾',8:'治疗',9:'- 侵蚀',
 10:'冷却 次数 激活 推演 抽牌',11:'攻击 生命',12:'攻击 抽牌',13:'攻击 生命 治疗',14:'生命 攻击',15:'攻击 生命',16:'推演 抽牌',17:'伤害 治疗',18:'攻击 削弱',
 20:'自伤',21:'伤害',23:'伤害',24:'推演',27:'削弱',28:'伤害',29:'伤害 破盾伤害',30:'伤害',31:'伤害',33:'侵蚀',34:'抽牌',
 35:'- 抽牌 护盾 推演',36:'推演 护盾',37:'护盾 额外护盾',38:'推演 抽牌',40:'生命 推演',41:'攻击 生命 - 抽牌',42:'攻击 生命',
 43:'伤害 追加',44:'伤害 追加',45:'侵蚀 受伤侵蚀',46:'侵蚀',47:'护盾 - 额外护盾',48:'攻击 生命 追加攻击 追加生命',49:'攻击 生命 抽牌',
 50:'里程 伤害 燃烧',53:'攻击 生命 里程 加冕攻击 抽牌',54:'推演 连携 抽牌',55:'推演 抽牌',57:'礼物 额外礼物',58:'次数 冷却 护盾',
 59:'伤害 侵蚀',61:'攻击 生命',63:'磨牌 礼物',64:'攻击',65:'治疗',68:'攻击',69:'攻击',70:'自伤 攻击',71:'伤害',
 72:'自伤 抽牌 伤害',73:'伤害 受伤伤害',74:'自伤',75:'伤害',76:'自伤 抽牌',77:'伤害 自伤',78:'伤害 受伤伤害',79:'攻击 追加',
 80:'- 抽牌',81:'伤害 连携 追加',82:'抽牌 额外抽牌',83:'攻击 -',84:'抽牌',86:'推演 抽牌',87:'伤害 -',88:'抽牌 额外抽牌',
 89:'攻击 生命 抽牌',90:'伤害 连携 追加',91:'抽牌 额外抽牌',92:'- 推演',93:'抽牌',94:'追加',95:'推演',96:'治疗 抽牌',
 97:'伤害',98:'减费 -',99:'护盾',100:'攻击 生命 抽牌',101:'伤害 抽牌 治疗',102:'推演 抽牌',103:'治疗 抽牌',104:'伤害 抽牌',
 105:'抽牌 额外抽牌',106:'- 推演'
}
module.exports=function prepare({cards,decks,powers,keywords}){
 keywords.加冕='每累计满一次牌面指定的伤害里程就触发一次，可重复触发。溢出进度保留，离场后清零。加冕效果本身不推进里程。'
 for(const c of cards.slice(1)){
  const keys=slots[c.id]?.split(' ')||[]
  c.kw??=''
  c.params={}
  c.native=true
  c.effects=[]
  if(c.id===50||c.id===53)c.text=c.text.replace('累计','每累计')
  if(c.id===55)c.text=c.text.replace('一张','1 张')
  function parameter(key,value){
   if(!key||key==='-')return value
   c.params[key]=+value
   return '{'+key+'}'
  }
  c.text=c.text.replace(/\d+/g,n=>parameter(keys.shift(),n))
  if(keys.length)throw Error('原文与参数不匹配 '+c.name)
  if(c.id===55)c.boost=c.boost.replace('2',parameter('强化抽牌',2))
  if(c.id===59)c.boost=c.boost.replace('1',parameter('强化伤害',1)).replace('2',parameter('强化侵蚀',2))
  if(c.uses)delete c.uses
 }
 const schema=cards.slice(1).map(c=>[c.key,c.type,Object.keys(c.params).sort().join()])
 return {cards:cards.slice(1),rules:{decks,powers,keywords,schema}}
}
