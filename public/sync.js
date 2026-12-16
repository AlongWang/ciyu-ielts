const cloud=(()=>{
 const pages=window.pagesAccount
 const guest=pages?'island90.v1:'+new URL(pages.home).pathname:'island90.v1',api='/api/progress',panel=document.querySelector('#account'),badge=document.querySelector('#sync')
 const accountContent=panel.querySelector('#account-content'),accountClose=panel.querySelector('#account-close')
 const settings=document.querySelector('#progress-settings'),settingsButton=document.querySelector('#progress-toggle')
 const importButton=document.querySelector('#progress-import'),exportButton=document.querySelector('#progress-export')
 const undoResetButton=document.querySelector('#progress-undo-reset')
 accountClose.onclick=()=>panel.close()
 settingsButton.onclick=()=>{
   exportButton.disabled=!json
   undoResetButton.hidden=!read(key+'.reset-backup')
   settings.showModal()
 }
 importButton.onclick=importProgress
 exportButton.onclick=exportProgress
 undoResetButton.onclick=()=>{
   const backup=read(key+'.reset-backup')
   if(backup)restore(backup)
 }
 function read(k){
   try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}
 }
 let user=null,name='',rev=0,json='',dirty=false,busy=false,pending=null,offline=false,timer,key=guest,launch=false
 const status=s=>badge.textContent=s
 function show(title,desc,actions=[],link){
   accountContent.replaceChildren()
   function el(tag,text){let n=document.createElement(tag);n.textContent=text;accountContent.append(n);return n}
   el('h2',title).id='account-title';el('p',desc)
   for(const [label,fn] of actions){const b=el('button',label);b.className='soft action';b.onclick=fn}
   if(link){let a=el('a',link[0]);a.href=link[1];a.target='_top'}
   settings.close()
   if(!panel.open)panel.showModal()
 }
 panel.oncancel=e=>{if(!launch)e.preventDefault()}
 const has=d=>!!d&&(d.length||['tasks','stars','errors','pos','sessions'].some(k=>Object.keys(d[k]||{}).length))
 function summary(d){if(!d)return '暂无记录';let n=d.schedule?.reduce((sum,a,i)=>sum+(d.tasks[i+'-0']?a.length:d.pos[i+'-0']||0),0)||0;return (d.length||90)+' 天计划，已学 '+n+' 词，完成 '+Object.values(d.tasks).filter(Boolean).length+' 项'}
 async function remote(){
  if(pages){
    const current=await pages.session()
    return current?pages.read(current):{user:null}
  }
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
     let saved
     if(pages){
       saved=await pages.write(user,rev,sent)
     }else{
       const res=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json','X-Island-Sync':'1'},body:JSON.stringify({user,rev,data:JSON.parse(sent)}),signal:AbortSignal.timeout(12000),keepalive:sent.length<20000})
       if(res.status===409)saved=null
       else if(res.ok)saved=(await res.json()).rev
       else throw Error()
     }
     if(saved===null){
       const r=await remote()
       if(r.user!==user)throw Error()
       if(JSON.stringify(r.data)!==sent){pending=r;status('待选择');conflict();return}
       saved=r.rev
     }
     rev=saved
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
 function replaceProgress(data,backupKey){
   localStorage.setItem(key+backupKey,json)
   write(data)
   location.reload()
 }
 function restore(data){
   if(!confirm(user?'使用所选记录替换当前账号的进度，并同步到其他设备？':'使用所选记录替换此浏览器的游客进度？'))return
   replaceProgress(data,'.backup')
 }
 function reset(progress){
   if(pending)return conflict()
   if(JSON.stringify(progress)===json){
     alert('学习进度已是初始状态。')
     return
   }
   const scope=user?'重置会同步到其他设备。':'重置仅影响此浏览器的游客进度。'
   if(!confirm('从今天重新开始学习？这会清除打卡、学习记录和错题，保留学习周期和收藏。'+scope+'重置前的进度会备份到此浏览器。'))return
   replaceProgress(progress,'.reset-backup')
 }
 function exportProgress(){
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob([json],{type:'application/json'}))
   link.download='词屿-学习进度.json'
   link.click()
   setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
 function importProgress(){
   const file=document.createElement('input')
   file.type='file'
   file.accept='.json,application/json'
   file.onchange=async()=>{
     if(!file.files.length)return
     let data
     try{
       if(file.files[0].size>500000)throw Error()
       data=JSON.parse(await file.files[0].text())
       if(!validProgress(data))throw Error()
     }catch{
       alert('无法读取学习进度，请选择词屿导出的 JSON 文件。')
       return
     }
     restore(data)
   }
   file.click()
 }
 function validProgress(data){
   const integer=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max
   const record=(value,key,valueOk)=>value&&typeof value==='object'&&!Array.isArray(value)
     &&Object.entries(value).every(([k,v])=>key.test(k)&&valueOk(v))
   const word=value=>integer(value,0,2999)
   const wordKey=/^(0|[1-9][0-9]{0,2}|[12][0-9]{3})$/
   const taskKey=/^[1-9][0-9]{0,2}-[012]$/
   const flag=value=>typeof value==='boolean'
   const length=data?.length??90
   if(!integer(data?.start,-100000000,99999634)||!integer(length,1,365)
      ||!Array.isArray(data.schedule)||data.schedule.length!==length+1
      ||data.schedule.some(day=>!Array.isArray(day))||data.schedule[0].length)return false
   const words=data.schedule.flat()
   if(words.length!==3000||new Set(words).size!==3000||!words.every(word))return false
   return record(data.tasks,taskKey,flag)&&record(data.stars,wordKey,flag)
     &&record(data.errors,wordKey,flag)&&record(data.pos,taskKey,v=>integer(v,0,3000))
     &&(data.sessions===undefined||record(data.sessions,taskKey,s=>s&&Array.isArray(s.queue)
       &&s.queue.length<=3000&&s.queue.every(word)&&integer(s.idx,0,s.queue.length-1)
       &&Array.isArray(s.again)&&s.again.length<=s.idx&&s.again.every(word)))
 }
 async function exit(){
   if(dirty)return
   try{await pages.signOut()}catch{alert('退出未完成，请重试。')}
 }
 function account(){
   if(pending)return conflict()
   if(!user&&pages){
     pages.form(accountContent)
     if(!panel.open)panel.showModal()
     return
   }
   if(!user)return show(offline?'暂时无法连接':'跨设备同步','游客进度仅保存在当前浏览器。登录同一 ChatGPT 账号，即可同步学习计划、单词进度、打卡、收藏和错题。',offline?[['重新连接',()=>location.reload()]]:[],['使用 ChatGPT 登录',panel.dataset.login])
   let actions=[['立即同步',()=>{panel.close();refresh(true)}]]
   if(pages&&!dirty)actions.push(['退出登录',exit])
   if(has(read(guest)))actions.push(['导入游客记录',()=>restore(read(guest))])
   if(read(key+'.backup'))actions.push(['恢复本机备份',()=>restore(read(key+'.backup'))])
   show('学习同步',name+' · '+badge.textContent+'。'+(dirty?'请同步完成后再切换设备。':'在另一台设备登录同一账号即可继续学习。'),actions,dirty||pages?null:['退出登录',panel.dataset.logout])
 }
 async function refresh(manual=false){
   if(!user||busy||pending)return
   if(dirty)return push()
   busy=true
   try{let r=await remote()
     if(r.user!==user){location.reload();return}
     if(!dirty&&r.rev!==rev){
       if(manual||!document.querySelector('dialog[open]'))location.reload()
       else status('云端已更新')
     }else if(!dirty)status('已同步')
   }catch{status('连接中断')}finally{busy=false;if(dirty)push()}
 }
 function start(data){
   launch=true;panel.close();cloud.initial=data;cloud.user=user
   badge.disabled=false;badge.onclick=account
   settingsButton.disabled=false;accountClose.hidden=false
   status(user?(dirty?'待同步':offline?'连接中断':'已同步'):(offline?'重新连接':'登录同步'))
   if(data){json=JSON.stringify(data);cache()}
   let script=document.createElement('script');script.src='app.js?v=sync8';document.body.append(script)
   if(dirty)push()
 }
 async function boot(){
   let r,current
   try{
     if(pages){
       current=await pages.session()
       if(current&&await pages.recovery()){
         pages.form(accountContent,'recovery')
         panel.showModal()
         return
       }
       r=current?await pages.read(current):{user:null}
     }else r=await remote()
   }catch{
     offline=true
     if(current){
       user=current.user.id;name=current.user.email;key=guest+'.user.'+user
       const saved=read(key)
       rev=saved?.rev??0;dirty=!!saved?.dirty
       return start(saved?.data??null)
     }
     return start(read(guest))
   }
   if(!r.user){
     start(read(guest))
     if(pages?.callbackError)account()
     return
   }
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
 return {write,reset,boot}
})()
cloud.boot()
