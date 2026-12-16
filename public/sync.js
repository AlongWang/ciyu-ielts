const cloud=(()=>{
 const guest='island90.v1',api='/api/progress',panel=document.querySelector('#account'),badge=document.querySelector('#sync')
 const read=k=>JSON.parse(localStorage.getItem(k)||'null')
 let user=null,name='',rev=0,json='',dirty=false,busy=false,pending=null,offline=false,timer,key=guest,launch=false
 const status=s=>badge.textContent=s
 function show(title,desc,actions=[],link){
   panel.replaceChildren()
   function el(tag,text){let n=document.createElement(tag);n.textContent=text;panel.append(n);return n}
   el('h2',title);el('p',desc)
   for(const [label,fn] of actions){const b=el('button',label);b.className='soft action';b.onclick=fn}
   if(link){let a=el('a',link[0]);a.href=link[1];a.target='_top'}
   if(launch)el('button','关闭').onclick=()=>panel.close()
   if(!panel.open)panel.showModal()
 }
 panel.oncancel=e=>{if(!launch)e.preventDefault()}
 const has=d=>!!d&&(d.length||['tasks','stars','errors','pos','sessions'].some(k=>Object.keys(d[k]||{}).length))
 function summary(d){if(!d)return '暂无记录';let n=d.schedule?.reduce((sum,a,i)=>sum+(d.tasks[i+'-0']?a.length:d.pos[i+'-0']||0),0)||0;return (d.length||90)+' 天计划，已学 '+n+' 词，完成 '+Object.values(d.tasks).filter(Boolean).length+' 项'}
 async function remote(){
  const res=await fetch(api,{cache:'no-store',signal:AbortSignal.timeout(10000)})
  if(!res.ok)throw Error()
  return res.json()
 }
 function cache(){
   if(user)localStorage.setItem(key,JSON.stringify({rev,dirty,data:JSON.parse(json)}))
   else localStorage.setItem(guest,json)
 }
 function write(data){
   const next=JSON.stringify(data)
   if(json===next)return
   json=next;dirty=!!user;cache()
   if(user){status(pending?'待选择':'同步中');clearTimeout(timer);timer=setTimeout(push,450)}
 }
 async function push(){
   if(!dirty||busy||pending||!user)return
   busy=true;const sent=json
   try{
     const res=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json','X-Island-Sync':'1'},body:JSON.stringify({user,rev,data:JSON.parse(sent)}),signal:AbortSignal.timeout(12000),keepalive:sent.length<20000})
     if(res.status===409){const r=await remote();if(r.user!==user)throw Error();if(JSON.stringify(r.data)!==sent){pending=r;status('待选择');conflict();return}rev=r.rev}
     else{if(!res.ok)throw Error();rev=(await res.json()).rev}
     dirty=sent!==json;cache();status(dirty?'同步中':'已同步')
     if(dirty)setTimeout(push,0)
   }catch{status('待同步')}finally{busy=false}
 }
 function conflict(){
   const local=JSON.parse(json),r=pending
   show('两台设备的进度不同','本机为 '+summary(local)+'。云端为 '+summary(r.data)+'。请选择保留的版本，另一份会先备份到此浏览器。',[
    ['使用云端',()=>{localStorage.setItem(key+'.backup',json);rev=r.rev;json=JSON.stringify(r.data);dirty=false;cache();location.reload()}],
    ['以本机覆盖云端',()=>{if(!confirm('确定用本机进度替换此账号的云端记录？'))return;localStorage.setItem(key+'.backup',JSON.stringify(r.data));rev=r.rev;pending=null;dirty=true;cache();panel.close();if(!launch)start(JSON.parse(json));push()}]
   ])
 }
 function restore(d){if(!confirm('使用所选记录替换当前账号的进度，并同步到其他设备？'))return
   localStorage.setItem(key+'.backup',json);write(d);location.reload()}
 function account(){
   if(pending)return conflict()
   if(!user)return show(offline?'暂时无法连接':'跨设备同步','游客进度仅保存在当前浏览器。登录同一 ChatGPT 账号，即可同步学习计划、单词进度、打卡、收藏和错题。',offline?[['重新连接',()=>location.reload()]]:[],['使用 ChatGPT 登录',panel.dataset.login])
   let actions=[['立即同步',()=>{panel.close();refresh(true)}]]
   if(has(read(guest)))actions.push(['导入游客记录',()=>restore(read(guest))])
   if(read(key+'.backup'))actions.push(['恢复本机备份',()=>restore(read(key+'.backup'))])
   show('学习同步',name+' · '+badge.textContent+'。'+(dirty?'请同步完成后再切换设备。':'在另一台设备登录同一账号即可继续学习。'),actions,dirty?null:['退出登录',panel.dataset.logout])
 }
 async function refresh(manual=false){
   if(!user||busy||pending)return
   if(dirty)return push()
   busy=true
   try{let r=await remote()
     if(r.user!==user){location.reload();return}
     if(!dirty&&r.rev>rev){
       if(manual||!document.querySelector('dialog[open]'))location.reload()
       else status('云端已更新')
     }else if(!dirty)status('已同步')
   }catch{status('连接中断')}finally{busy=false;if(dirty)push()}
 }
 function start(data){
   launch=true;panel.close();cloud.initial=data;cloud.user=user
   badge.disabled=false;badge.onclick=account
   status(user?(dirty?'待同步':'已同步'):(offline?'重新连接':'登录同步'))
   if(data){json=JSON.stringify(data);cache()}
   let script=document.createElement('script');script.src='/app.js?v=sync2';document.body.append(script)
   if(dirty)push()
 }
 async function boot(){
   let r
   try{r=await remote()}catch{offline=true;return start(read(guest))}
   if(!r.user)return start(read(guest))
   user=r.user;name=r.name;key=guest+'.user.'+user
   let saved=read(key);rev=r.rev
   if(saved?.dirty){
     json=JSON.stringify(saved.data)
     if(json!==JSON.stringify(r.data)){
       dirty=true
       if(saved.rev!==rev){pending=r;return conflict()}
       return start(saved.data)
     }
   }
   if(!r.data&&has(read(guest))){
     show('同步已有进度？','当前账号为 '+name+'。此浏览器的游客记录为 '+summary(read(guest))+'。导入后可在其他设备继续学习。',[['导入并同步',()=>{dirty=true;start(read(guest))}],['从头开始',()=>start(null)]])
     return
   }
   start(r.data)
 }
 window.addEventListener('online',()=>refresh())
 document.addEventListener('visibilitychange',()=>document.hidden?push():refresh())
 window.addEventListener('pagehide',push)
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 setInterval(()=>{if(!document.hidden)refresh()},45000)
 return {write,boot}
})()
cloud.boot()
