'use strict'
const {create,act,current,quote}=require('./jewel-rules.cjs')
const crypto=require('node:crypto')
const secret=()=>crypto.randomBytes(24).toString('hex')
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const clean=x=>typeof x==='string'?x.replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9 ]/g,'').trim().slice(0,10):''
const live=(v,now)=>now-v.at<55000
const ended=r=>r.game&&r.game.step===12*r.game.n
const seat=(r,b)=>r.members.findIndex(m=>m.key===b.key)
function view(r,b,now){
 const me=seat(r,b)
 check(me>=0,'다시 입장해 주세요.')
 const {decks,...game}=r.game||{}
 return {rev:r.rev,epoch:r.epoch,seat:me,invite:r.members[me].uid?r.invite:null,game:r.game?game:null,rows:r.rows,
 members:r.members.map(m=>({name:m.name,ready:m.ready,online:live(m,now)}))}
}
function change(r,b,family,now,random=crypto.randomInt){
 const join=b.op==='join'
 if(!r||now-r.active>6*3600000){
 check(join&&family,'가족이 먼저 입장해 초대 링크를 보내 주세요.')
 r={rev:0,epoch:0,invite:secret(),members:[],game:null,rows:[],active:now}
 }
 let i=seat(r,b)
 if(join){
 if(family)i=r.members.findIndex(m=>m.uid===family.uid)
 else check(b.invite===r.invite,'새 초대 링크를 받아 주세요.')
 if(!r.game)r.members=r.members.filter((m,j)=>j===i||live(m,now))
 i=family?r.members.findIndex(m=>m.uid===family.uid):seat(r,b)
 if(i<0){
 check(!r.game,'이미 진행 중이에요. 다음 경기에 참여해 주세요.')
 check(r.members.length<4,'네 자리가 모두 찼어요.')
 let name=clean(family?.name||b.name)
 check(name,'이름을 입력하세요.')
 if(r.members.some(m=>m.name===name)){
 check(family,'다른 이름을 사용해 주세요.')
 while(r.members.some(m=>m.name===name))name+='·'
 }
 i=r.members.push({uid:family?.uid||null,name,key:secret(),ready:false,at:now})-1
 }
 b.key=r.members[i].key
 }
 check(i>=0,'다시 입장해 주세요.')
 let me=r.members[i];me.at=now
 if(b.op==='ready'){
 check(!r.game&&b.epoch===r.epoch,'대기실을 다시 확인하세요.')
 me.ready=b.ready===true
 if(r.members.length>=2&&r.members.every(v=>v.ready&&live(v,now))){
 let first=random(r.members.length)
 r.members=r.members.slice(first).concat(r.members.slice(0,first))
 r.game=create(r.members.length)
 r.game.players.forEach((p,j)=>{p.nickname=r.members[j].name;r.members[j].ready=false})
 r.epoch++;r.rows=[]
 }
 }else if(b.op==='play'){
 check(r.game&&!ended(r)&&b.epoch===r.epoch&&b.step===r.game.step,'이미 처리된 차례예요.')
 check(i===r.game.step%r.game.n,'다른 사람 차례예요.')
 let p=current(r.game),before=p.score,a=Number.isInteger(b.buy)?{buy:b.buy}:{take:b.take}
 let k=r.game.market[a.buy],pay=k?quote(p,k):[]
 check(act(r.game,a),'선택을 다시 확인하세요.')
 r.rows.push({text:r.game.log,points:p.score-before,pay,who:i,buy:a.buy,take:a.take,c:k?.c})
 }else if(b.op==='reset'){
 check(me.uid&&b.epoch===r.epoch,'가족 계정에서만 초기화할 수 있어요.')
 r.members=r.members.filter(m=>live(m,now));r.members.forEach(m=>m.ready=false)
 r.epoch++;r.game=null;r.rows=[];r.invite=secret()
 }else if(b.op==='leave'){
 check(!r.game,'경기 중에는 자리가 유지돼요.')
 r.members.splice(i,1)
 }else check(join||b.op==='pulse','알 수 없는 행동이에요.')
 if(b.op!=='pulse')r.rev++
 r.active=now
 return r
}
module.exports={change,view,seat}
