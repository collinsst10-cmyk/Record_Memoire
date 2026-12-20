'use strict'
const names=['다이아','사파이어','에메랄드','루비','오닉스','황금']
const seq=n=>Array.from({length:n},(_,i)=>i),zeros=()=>Array(6).fill(0)
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function card(t,c){
 let price=zeros()
 price[(c+1)%5]=[1,2,3][t];price[(c+2)%5]=[1,1,2][t]
 if(t)price[(c+4)%5]=t
 return {t,c,price,points:[1,4,9][t]}
}
function create(n){
 let decks=[0,1,2].map(t=>seq(12).flatMap(()=>shuffle(seq(5)).map(c=>card(t,c))))
 return {n,step:0,players:seq(n).map(()=>({bag:[1,1,1,1,1,0],bonus:zeros(),score:0,cards:[]})),decks,market:[0,0,0,0,0,1,1,1,2,2].map(t=>decks[t].pop()),orders:shuffle(seq(5)).slice(0,n).map(c=>({c,owner:null})),log:'시작 자원 · 기본 보석 각 1개'}
}
const current=s=>s.players[s.step%s.n]
function quote(p,k){
 let pay=k.price.map((v,i)=>Math.min(p.bag[i],Math.max(0,v-p.bonus[i])))
 pay[5]=k.price.reduce((r,v,i)=>r+Math.max(0,v-p.bonus[i]-pay[i]),0)
 return pay
}
function act(s,a){
 if(s.step>=12*s.n)return false
 let p=current(s),who=s.step%s.n,desc=''
 if(Number.isInteger(a.buy)){
 let k=s.market[a.buy];if(!k)return false
 let pay=quote(p,k);if(pay[5]>p.bag[5])return false
 p.bag=p.bag.map((v,i)=>v-pay[i]);p.bonus[k.c]++;p.cards.push(k);p.score+=k.points
 s.market[a.buy]=s.decks[k.t].pop();desc=names[k.c]+' 공방 +'+k.points+'점'
 let o=s.orders.find(o=>o.owner===null&&p.bonus[o.c]>=2&&p.bonus[(o.c+1)%5]>=1)
 if(o){o.owner=who;p.score+=4;p.bag[5]++;desc+=' · 주문 +4점, 황금 +1'}
 }else{
 let g=a.take
 if(!Array.isArray(g)||!(g.length===1&&g[0]===5||g.length===2&&g[0]!==g[1]&&g.every(i=>Number.isInteger(i)&&i>=0&&i<5)))return false
 g.forEach(i=>p.bag[i]++);desc=g.map(i=>names[i]).join(' + ')+' 획득'
 }
 s.log=(who+1)+'번 · '+desc;s.step++;return true
}
module.exports={create,act,quote,current}
