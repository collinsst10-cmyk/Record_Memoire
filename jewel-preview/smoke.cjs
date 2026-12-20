const {spawn}=require('node:child_process'),assert=require('node:assert/strict')
const child=spawn(process.execPath,['server.cjs'],{cwd:__dirname,env:{...process.env,PORT:'0',HOST:'127.0.0.1'}})
child.stderr.pipe(process.stderr)
child.stdout.once('data',async data=>{
 try{
 const url='http://127.0.0.1:'+String(data).match(/localhost:(\d+)/)[1]+'/room'
 const call=async body=>(await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json()
 for(let n of [2,3,4]){
 let r=await call({op:'create',n}),room=r.room,tokens=[r.token]
 for(let i=1;i<n;i++){r=await call({op:'join',room});tokens.push(r.token)}
 assert.ok((await call({op:'join',room})).error)
 for(let token of tokens)r=await call({op:'ready',room,token,desired:true,epoch:0})
 assert.equal(r.game.decks,undefined)
 assert.ok((await call({op:'play',room,token:tokens[1],take:[5],rev:r.rev})).error)
 for(let i=0;i<12*n;i++){
 const req={op:'play',room,token:tokens[i%n],take:[5],rev:r.rev}
 if(!i)assert.ok((await call({...req,take:[0,0]})).error)
 r=await call(req);assert.equal(r.game.step,i+1)
 assert.ok((await call(req)).error)
 }
 assert.equal(r.rows.length,n*12)
 console.log(n,'players OK')
 }
 }finally{child.kill()}
})
