'use strict'
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {randomBytes}=require('node:crypto')
const {create,act,quote,current}=require('./rules.cjs')
const html=fs.readFileSync(path.join(__dirname,'index.html'))
let lan=null
const rooms=new Map(),waiting=new Map(),rates=new Map(),ttl=6*3600000
const id=()=>randomBytes(18).toString('base64url')
const requireOK=(ok,msg)=>{if(!ok)throw Error(msg)}
function view(r,i){
 const {decks,...state}=r.game||{}
 return {lan,epoch:r.epoch,room:r.room,seat:i,n:r.n,rev:r.rev,ready:r.seats.map(v=>v.ready),online:r.seats.map(v=>Date.now()-v.last<32000),game:r.game?state:null,rows:r.rows}
}
function update(r){
 r.rev++;r.active=Date.now()
 for(const wake of [...r.pending])wake()
}
setInterval(()=>{
 rates.clear()
 for(const [key,r] of rooms)if(Date.now()-r.active>ttl&&!r.pending.size)rooms.delete(key)
},60000).unref()
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('Referrer-Policy','no-referrer')
 const reply=(data,code=200)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
 if(req.method==='GET'&&req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(html)}
 if(req.method!=='POST'||req.url!=='/room')return reply({},404)
 try{
 requireOK(req.headers['content-type']==='application/json','요청 형식 오류')
 if(req.headers.origin)requireOK(new URL(req.headers.origin).host===req.headers.host,'주소 확인 필요')
 let raw=''
 for await(const chunk of req){raw+=chunk;requireOK(raw.length<2048,'요청 크기 초과')}
 let b=JSON.parse(raw),ip=req.socket.remoteAddress
 rates.set(ip,(rates.get(ip)||0)+1);requireOK(rates.get(ip)<1200,'잠시 후 다시 시도하세요')
 let r=rooms.get(b.room)
 if(b.op==='create'){
 requireOK([2,3,4].includes(b.n)&&rooms.size<100,'방을 만들 수 없어요')
 r={epoch:0,room:id(),n:b.n,seats:[],rev:0,rows:[],pending:new Set()}
 rooms.set(r.room,r)
 }
 requireOK(r,'방이 종료되었어요')
 let i=r.seats.findIndex(v=>v.token===b.token)
 if(['create','join'].includes(b.op)&&i<0){
 requireOK(!r.game&&r.seats.length<r.n,'이미 시작했거나 자리가 없어요')
 i=r.seats.push({token:id(),ready:false,last:Date.now()})-1;update(r)
 }
 requireOK(i>=0,'참가 정보가 없어요')
 let seat=r.seats[i];seat.last=Date.now()
 if(['create','join'].includes(b.op))return reply({...view(r,i),token:seat.token})
 if(b.op==='watch'){
 if(b.rev!==r.rev)return reply(view(r,i))
 let timer
 const clean=()=>{clearTimeout(timer);r.pending.delete(wake);if(waiting.get(seat)===wake)waiting.delete(seat)}
 const wake=()=>{clean();if(!res.destroyed)reply(view(r,i))}
 requireOK(!waiting.has(seat),'같은 자리가 다른 창에 열려 있어요')
 waiting.set(seat,wake);r.pending.add(wake);timer=setTimeout(wake,12000);res.on('close',clean);return
 }
 requireOK(b.op==='ready'?b.epoch===r.epoch:b.rev===r.rev,'경기 상태가 바뀌었어요')
 const ended=r.game&&r.game.step===12*r.n
 if(b.op==='ready'){
 requireOK(!r.game||ended,'경기 진행 중')
 seat.ready=b.desired===true
 if(r.seats.length===r.n&&r.seats.every(v=>v.ready)){
 r.epoch++;r.game=create(r.n);r.rows=[];r.seats.forEach(v=>v.ready=false)
 }
 }else{
 requireOK(b.op==='play'&&r.game&&!ended&&r.game.step%r.n===i,'차례를 확인하세요')
 const a=Number.isInteger(b.buy)?{buy:b.buy}:{take:b.take}
 const p=current(r.game),before=p.score,k=r.game.market[a.buy],pay=k?quote(p,k):[]
 requireOK(act(r.game,a),'불가능한 행동이에요')
 r.rows.push({text:r.game.log,points:p.score-before,pay,seat:i,buy:a.buy,take:a.take,c:k?.c})
 }
 update(r);reply(view(r,i))
 }catch(e){reply({error:/^[가-힣]/.test(e.message)?e.message:'요청 오류'},400)}
})
server.listen(Number(process.env.PORT||8787),process.env.HOST||'0.0.0.0',()=>{
 let port=server.address().port
 console.log('JEWEL COLLECTER  http://localhost:'+port)
 let interfaces={};try{interfaces=os.networkInterfaces()}catch{}
 for(const n of Object.values(interfaces).flat())if(n.family==='IPv4'&&!n.internal){if(!lan||n.address.startsWith('192.168.'))lan=n.address;console.log('Wi-Fi  http://'+n.address+':'+port)}
})
