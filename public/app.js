const $=s=>document.querySelector(s),main=$('main'),box=$('#study'),paths={
home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',book:'M12 6Q8 3 2 5V19Q8 17 12 20Q16 17 22 19V5Q16 3 12 6V20',quiz:'M8 5H5V22H19V5H16M8 3H16V7H8ZM8 14L11 17L16 11',cal:'M3 5H21V21H3ZM7 3V7M17 3V7M3 10H21M8 15L11 18L16 13',fire:'M10 2Q17 6 15 11L19 8C26 22 9 26 5 18Q2 14 7 8L8 12Q12 9 10 2Z',info:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 11V17M12 7V7.5',rev:'M3 4V10H9M3 10A9 9 0 1 1 4 17M12 7V13L16 15',sound:'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',left:'M15 6L9 12L15 18',right:'M9 6L15 12L9 18',close:'M6 6L18 18M18 6L6 18',star:'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z'}
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[k]}"/></svg>`
const button=(t,f,c='',label='')=>`<button class="${c}" onclick="${f}" ${label?'aria-label="'+label+'"':''}>${t}</button>`
const key='island90.v1',stamp=()=>{let n=new Date;return Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())/86400000}
let st=cloud.initial||{start:stamp(),tasks:{},stars:{},errors:{},pos:{}}
function save(){cloud.write(st)}
let N=st.length||90,steps=n=>[1,2,4,7,15].filter(k=>k<=Math.floor(n/2)),offsets=steps(N);const range=n=>Array.from({length:n},(_,i)=>i),batch=d=>st.schedule[d]||[],review=d=>offsets.flatMap(k=>batch(d-k)),date=d=>new Date((st.start+d-1)*86400000),today=()=>Math.min(N,Math.max(1,stamp()-st.start+1)),fmt=d=>date(d).toLocaleDateString('zh-CN',{month:'long',day:'numeric',timeZone:'UTC'}),types=d=>[...(batch(d).length?[0]:[]),...(review(d).length?[1]:[]),2],id=(d,t)=>d+'-'+t,done=d=>types(d).every(t=>st.tasks[id(d,t)]),count=d=>types(d).filter(t=>st.tasks[id(d,t)]).length,all=range(N).map(i=>i+1),titles=['新词学习','间隔复习','单词自测']
function layout(n,keep=0,minFirst=0,firstBatch=[]){
  const schedule=[[],...(st.schedule||[]).slice(1,keep+1)]
  const assigned=new Set([...schedule.flat(),...firstBatch])
  const remaining=[...firstBatch,...wordOrder.filter(word=>!assigned.has(word))]
  let used=0
  const free=n-keep
  let days=free-(steps(free).at(-1)||0)
  if(days>1&&minFirst>Math.floor((remaining.length-used)/days)){
    schedule.push(remaining.slice(0,minFirst))
    used+=minFirst
    days--
  }
  for(let i=0;i<days;i++){
    const lo=used+Math.floor(i*(remaining.length-used)/days),hi=used+Math.floor((i+1)*(remaining.length-used)/days)
    schedule.push(remaining.slice(lo,hi))
  }
  while(schedule.length<=n)schedule.push([])
  return schedule
}
function dayHasProgress(d){
  return types(d).some(t=>st.tasks[id(d,t)]||st.pos[id(d,t)]||st.sessions?.[id(d,t)])
}
const keepDays=()=>Math.max(
  0,
  Math.min(N,stamp()-st.start),
  ...all.filter(d=>d>today()&&dayHasProgress(d))
)
if(!st.schedule){
  st.schedule=layout(N)
}else{
  // Keep days with recorded progress and the daily workload of the remaining plan.
  const keep=Math.max(keepDays(),dayHasProgress(today())?today():0)
  const remainingIds=new Set(st.schedule.slice(keep+1).flat())
  const ordered=wordOrder.filter(word=>remainingIds.has(word))
  let offset=0
  st.schedule=st.schedule.map((words,d)=>{
    if(d<=keep)return words
    const start=offset
    offset+=words.length
    return ordered.slice(start,offset)
  })
}
save()
const resetButton=$('#progress-reset')
resetButton.onclick=()=>cloud.reset({
  start:stamp(),
  tasks:{},
  stars:st.stars,
  errors:{},
  pos:{},
  ...(st.length?{length:st.length}:{}),
  schedule:layout(N),
})
resetButton.disabled=false
function pace(){let sizes=st.schedule.slice(today()).map(a=>a.length).filter(Boolean);if(!sizes.length)return '集中巩固';let lo=Math.min(...sizes),hi=Math.max(...sizes);return '每天 '+lo+(lo===hi?'':'–'+hi)+' 个新词'}
function minimumToday(){
  const d=today(),k=id(d,0),old=batch(d),session=st.sessions?.[k]
  if(st.tasks[k])return old.length
  if(!session)return st.pos[k]||0
  const firstPass=session.queue.length===old.length&&session.queue.every((word,i)=>word===old[i])
  return firstPass?session.idx:old.length
}
function resizeToday(next){
  const d=today(),k=id(d,0),old=batch(d),session=st.sessions?.[k]
  if(next.length===old.length)return
  const learned=st.tasks[k]?old.length:st.pos[k]||0
  if(!learned&&!session){
    delete st.tasks[k]
    return
  }
  let updated=session
    ? {queue:[...session.queue.filter(word=>next.includes(word)),...next.slice(old.length)],idx:session.idx,again:session.again}
    : {queue:next,idx:learned,again:[]}
  if(updated.idx===updated.queue.length&&updated.again.length){
    updated={queue:updated.again,idx:0,again:[]}
  }
  if(updated.idx===updated.queue.length){
    st.tasks[k]=true
    delete st.pos[k]
    delete st.sessions?.[k]
    return
  }
  delete st.tasks[k]
  st.pos[k]=learned
  st.sessions||={}
  st.sessions[k]=updated
}
function settings(){
modal('设置学习周期',`<p>从 ${fmt(1)} 起，计划用多少天学完 3,000 词？</p><div class="flex">${[30,60,90,120].map(n=>button(n+' 天','preset('+n+')','soft grow')).join('')}</div><label class="flex sp">总天数 <input type="number" id="length" min="1" max="365" step="1" value="${N}" oninput="preview()"> 天</label><div id="estimate"></div><button id="apply" class="btn action" onclick="applyPlan()">保存计划</button>`);preview()}
function preset(n){$('#length').value=n;preview()}
function preview(){
  const n=Number($('#length').value),k=keepDays(),msg=$('#estimate'),apply=$('#apply')
  apply.disabled=true
  if(!Number.isInteger(n)||n<1||n>365){msg.innerText='请输入 1 至 365 的整数。';return}
  if(n!==N&&n<=k){msg.innerText='新周期需要超过已保留的 '+k+' 天。';return}

  const currentDay=today()
  const newWordTask=id(currentDay,0)
  const keepTodayPrefix=k<currentDay&&(minimumToday()>0||st.sessions?.[newWordTask])
  const schedule=n===N?st.schedule:layout(
    n,k,k<currentDay?minimumToday():0,keepTodayPrefix?batch(currentDay):[]
  )
  const offsets=steps(n)
  const sizes=schedule.slice(k+1).map(words=>words.length).filter(Boolean)
  const peak=Math.max(0,...range(n-k).map(i=>offsets.reduce((total,offset)=>total+(schedule[k+i+1-offset]?.length||0),0)))
  const lo=Math.min(...sizes),hi=Math.max(...sizes)
  const plannedToday=Math.min(n,Math.max(1,stamp()-st.start+1))
  msg.innerHTML=`<p>预计完成日 <b>${date(n).toLocaleDateString('zh-CN',{timeZone:'UTC'})}</b> · 今日安排 <b>${schedule[plannedToday].length}</b> 个新词</p><p>${sizes.length?sizes.length+' 天学新词，每天 '+lo+(lo===hi?'':'–'+hi)+' 词':'集中巩固'}。单日最多复习 ${peak} 词。</p><p class="muted">${offsets.length?'初学后第 '+offsets.join('、')+' 天复习，超出周期的轮次省略。':'一天内完成，无跨日复习。'}${k?'保留前 '+k+' 天的学习记录，漏学内容可在日历补学。':''}收藏与错题保留。</p>`
  apply.disabled=false
  return {n,schedule}
}
function applyPlan(){
  const plan=preview()
  if(!plan)return
  if(plan.n===N){box.close();return}
  resizeToday(plan.schedule[today()])
  st.schedule=plan.schedule
  st.length=plan.n
  save()
  location.reload()
}
document.title="词屿 · 雅思词汇 "+N+" 天计划";let day=today(),month=date(day),tab=0,filter=0,term='',page=0
function go(t,d=today()){box.close();tab=t;day=d;month=date(d);render();scrollTo(0,0)}
function render(){
$('nav').innerHTML=['今日学习','学习计划','单词词库','单词自测'].map((n,i)=>button(icon(['home','cal','book','quiz'][i])+n,'go('+i+')',i===tab?'active':'')).join('')
let streak=0;for(let d=done(today())?today():today()-1;d>0&&done(d);d--)streak++
$('#stats').innerHTML=button(icon('fire')+'连续 '+streak+' 天','go(1)','orange')+button(icon('info'),'info()','','计划说明')
if(tab===2)return library()
if(tab===3)return quizSetup()
if(tab===1)return plan()
let learned=all.reduce((a,d)=>a+(st.tasks[id(d,0)]?batch(d).length:st.pos[id(d,0)]||0),0),pct=+(learned/30).toFixed(2)
main.innerHTML=`<section class="hero"><div class="flex"><span class="tag">第 ${day} / ${N} 天</span><button onclick="settings()" style="color:#944414;text-decoration:underline">调整周期</button></div><h1>雅思词汇 ${N} 天计划</h1><div class="muted">${pace()} · 艾宾浩斯间隔复习</div><div style="width:min(355px,77%);margin-top:27px"><div class="row"><span>已学 <b>${learned.toLocaleString()}</b> / 3,000 词</span><b>${pct}%</b></div><div class="bar"><div style="width:${pct}%"></div></div></div></section>
<div class="grid"><section class="panel"><div class="row"><div class="flex"><h2>${day===today()?'今日任务':'第 '+day+' 天'}</h2><small>${fmt(day)} 周${'日一二三四五六'[date(day).getUTCDay()]}</small></div>${day===today()?`<small>已完成 <b>${count(day)} / ${types(day).length}</b></small>`:button('回到今天','go(0)','soft')}</div>
${[0,1,2].map(t=>{let n=[batch(day).length,review(day).length,10][t],k=id(day,t),ok=st.tasks[k],p=st.pos[k]||0;return `<div class="flex task">${n?`<input type="checkbox" aria-label="${titles[t]}打卡" onchange="check(${t},this.checked)" ${ok?'checked':''}>`:'<span style="width:21px"></span>'}<div class="tile ${['','green','purple'][t]}">${icon(['book','rev','quiz'][t])}</div><div class="grow"><h3>${titles[t]}</h3><small>${n?(t===2?'10 题 · 双向练习':(ok?n:p)+' / '+n+' 词'):(t===1?'明天开始首次复习':'已进入巩固阶段')}</small></div>${n?button(ok?'再练一次':p?'继续学习':['开始学习','开始复习','开始自测'][t],t===2?'go(3,day)':'study('+t+')','action '+(ok?'':t===0?'btn':'soft')):'<small>暂无任务</small>'}</div>`}).join('')}
${done(day)?'<div class="sp orange">✓ 本日任务全部完成，已打卡</div>':''}</section><section class="panel" id="calendar"></section></div><footer>${cloud.user?"登录同一账号即可跨设备同步":"游客记录仅保存在此浏览器"} · ${button('计划说明','info()')}</footer>`
calendar()}
function check(t,v){let k=id(day,t);st.tasks[k]=v;delete st.pos[k];delete st.sessions?.[k];save();render()}
function shift(n){month=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+n,1));calendar()}
function calendar(){
let y=month.getUTCFullYear(),m=month.getUTCMonth(),first=Date.UTC(y,m,1)/86400000-st.start+1,last=Date.UTC(y,m+1,1)/86400000-st.start
$('#calendar').innerHTML=`<div class="row"><h2>打卡日历</h2><div class="flex">${first>1?button(icon('left'),'shift(-1)','','上个月'):''}<strong style="font-size:14px">${y}年${m+1}月</strong>${last<N?button(icon('right'),'shift(1)','','下个月'):''}</div></div><div class="days">${[...'一二三四五六日'].map(s=>'<small>'+s+'</small>').join('')}${'<i></i>'.repeat((date(first).getUTCDay()+6)%7)}${range(last-first+1).map(i=>{let d=i+first;return `<button ${d<1||d>N?'disabled':''} class="${d===day?'selected ':''}${d===today()?'today ':''}${done(d)?'done':''}" onclick="go(0,${d})">${i+1}</button>`}).join('')}</div><div class="row thin"><small>累计打卡 <b>${all.filter(done).length}</b> 天</small>${button('查看计划','go(1)','orange')}</div>`}
function plan(){main.innerHTML=`<section class="panel"><div class="row"><h2>${N} 天学习计划</h2>${button("调整周期","settings()","soft")}</div><p>${pace()}，每天自测 10 题。${offsets.length?"初学后第 "+offsets.join("、")+" 天安排复习。":""}</p><p class="muted">点击日期查看任务。补学或提前学习时，后续复习仍按计划日期安排。</p>${all.map(d=>`<div class="word row">${button('第 '+d+' 天 · '+fmt(d),'go(0,'+d+')',d===today()?'soft':'')}<small>新词 ${batch(d).length} · 复习 ${review(d).length} · 自测 10</small>${button(done(d)?'✓ 已打卡':count(d)+' / '+types(d).length+' 项','go(0,'+d+')','orange')}</div>`).join('')}</section>`}
function modal(title,body){box.innerHTML=`<div class="row"><h2>${title}</h2>${button(icon('close'),'box.close()','','关闭')}</div>${body}`;if(!box.open)box.showModal();box.scrollTop=0}
function info(){modal('计划说明',`<p>从 ${fmt(1)} 到 ${fmt(N)}，每组词按艾宾浩斯遗忘曲线的思路先密后疏复习。${offsets.length?"第 1 天的词会在第 "+offsets.map(x=>x+1).join("、")+" 天重现。":""}</p><p>完成练习会自动勾选，也可手动勾选或取消。当天所有有效任务完成即打卡。登录后，计划、学习进度、打卡、收藏和错题会自动同步。游客记录仅保存在此浏览器。</p><p>发音使用设备的英语语音。词库选自 <a href="https://github.com/RealKai42/qwerty-learner/blob/master/public/dicts/IELTS_3_T.json" target="_blank">Qwerty Learner · IELTS_3_T</a>，经筛选、去重和格式调整，收录 3,000 词。<a href="LICENSE.txt" target="_blank">GPL v3</a></p>`)}
function speak(i){
function fail(){let n=$('#note');n.textContent='无法发音，请检查设备是否已安装英语语音';n.showPopover();setTimeout(()=>n.hidePopover(),4000)}
if(!window.speechSynthesis)return fail()
speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(words[i][0]);u.lang='en-GB';u.rate=.87;u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))fail()};speechSynthesis.speak(u)}
function audio(i){return button(icon('sound'),'speak('+i+')','soft','播放发音')}
function star(i){st.stars[i]=!st.stars[i];save();if(box.open)card();else list()}
function fav(i){return button(st.stars[i]?'★':icon('star'),'star('+i+')',st.stars[i]?'orange':'',st.stars[i]?'取消收藏':'收藏')}
function library(){
  main.innerHTML=`<section class="panel"><div class="row"><h2>雅思词库</h2><small>3,000 词 · 词根分组</small></div><input id="word-search" type="search" aria-label="搜索词库" placeholder="搜索英文单词或中文释义" class="sp"><div class="flex wrap">${['全部','已学','收藏','错题'].map((s,i)=>button(s,'filter='+i+';page=0;library()',filter===i?'active':'')).join('')}</div><div id="list"></div></section>`
  const search=$('#word-search')
  search.value=term
  search.addEventListener('input',()=>{
    term=search.value
    page=0
    list()
  })
  list()
}
function learned(i){let d=st.schedule.findIndex(a=>a.includes(i)),k=id(d,0);return st.tasks[k]||(st.sessions?.[k]?.queue.slice(0,st.sessions[k].idx).includes(i)&&!st.sessions[k].again.includes(i))||(!st.sessions?.[k]?.queue.includes(i)&&st.sessions?.[k])}
function list(){
  const query=term.trim().toLowerCase()
  const matchesFilter=[()=>true,learned,i=>st.stars[i],i=>st.errors[i]][filter]
  const a=wordOrder.filter(i=>{
    const [word,,definition]=words[i]
    return (word.toLowerCase().includes(query)||definition.toLowerCase().includes(query))&&matchesFilter(i)
  })
  page=Math.min(page,Math.max(0,Math.ceil(a.length/20)-1))
$('#list').innerHTML=`<p class="muted">共 ${a.length} 词</p>${a.slice(page*20,page*20+20).map(i=>`<div class="word flex"><strong>${words[i][0]}</strong>${audio(i)}<small class="grow">/${words[i][1]}/</small>${fav(i)}<span class="grow">${words[i][2]}</span></div>`).join('')}<div class="row sp">${page?button('上一页','page--;list();scrollTo(0,0)','soft'):''}${a.length?page+1+' / '+Math.ceil(a.length/20):'暂无匹配单词'}${a.length>(page+1)*20?button('下一页','page++;list();scrollTo(0,0)','soft'):''}</div>`}
let queue,t,idx,again,mode,score,answered,opts,pool
function study(type){t=type;queue=t?review(day):batch(day);idx=st.pos[id(day,t)]||0;again=[];let cached=st.sessions?.[id(day,t)];if(cached){queue=cached.queue;idx=cached.idx;again=cached.again}card()}
function card(){let i=queue[idx],w=words[i];modal(titles[t]+' · '+(idx+1)+' / '+queue.length,`<div class="bar"><div style="width:${idx/queue.length*100}%"></div></div><div class="center"><h1>${w[0]}</h1><div class="flex" style="justify-content:center"><small>/${w[1]}/</small>${audio(i)}${fav(i)}</div><div style="margin-top:30px">${w[2]}</div></div>${'<div class="flex">'+button('再记一次','nextWord(true)','soft grow action')+button('记住了','nextWord(false)','btn grow action')+'</div>'}`)}
function remember(){st.sessions||={};st.sessions[id(day,t)]={queue,idx,again};save()}
function nextWord(repeat){if(repeat)again.push(queue[idx]);idx++;reveal=false
if(idx===queue.length){if(again.length){queue=again;idx=0;again=[];st.pos[id(day,t)]=(t?review(day):batch(day)).length-again.length-queue.length;remember();card();return}
check(t,true);modal('学习完成','<p>已完成本组练习，任务已勾选。</p>'+button('返回任务','go(0,day)','btn action'));return}
st.pos[id(day,t)]=(t?review(day):batch(day)).length-queue.length+idx-again.length;remember();card()}
function quizSetup(){main.innerHTML=`<section class="panel" style="max-width:660px;margin:auto"><h2>单词自测</h2><p>第 ${day} 天 · ${fmt(day)}</p><label>练习范围<select id="scope"><option>当日新词与复习</option><option>已学单词</option><option>全部词库</option><option>收藏单词</option><option>错题重练</option></select></label><p class="muted">每次随机抽取 10 题，不足 10 词时全部练习。完成当日范围的测试后自动打卡。</p><div class="flex wrap sp">${button('英 → 中','startQuiz(0)','btn action grow')+button('中 → 英','startQuiz(1)','soft action grow')}</div>${button('返回当日任务','go(0,day)')}<p id="warn"></p></section>`}
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function startQuiz(m){mode=m;pool=$('#scope').selectedIndex;let a=range(words.length);queue=shuffle([[...batch(day),...review(day)],a.filter(learned),a,a.filter(i=>st.stars[i]),a.filter(i=>st.errors[i])][pool]).slice(0,10);if(!queue.length){$('#warn').textContent='当前范围暂无单词，请切换范围。';return}idx=score=0;question()}
function question(){
let i=queue[idx],w=words[i];answered=false;opts=[i];for(let j of shuffle(range(words.length))){if(!opts.some(k=>words[k][2]===words[j][2]))opts.push(j);if(opts.length===4)break}
modal((mode?'中 → 英':'英 → 中')+' · '+(idx+1)+' / '+queue.length,`<div class="center"><h2>${w[mode?2:0]} ${mode?'':audio(i)}</h2></div>${shuffle(opts).map(j=>button(words[j][mode?0:2],'answer('+j+')','choice')).join('')}<div id="result"></div>`)}
function answer(j){if(answered)return;answered=true;let i=queue[idx],ok=i===j;if(ok)score++;st.errors[i]=!ok;save();box.querySelectorAll('.choice').forEach((b,k)=>{b.disabled=true;if(opts[k]===i)b.classList.add('correct');else if(opts[k]===j)b.classList.add('wrong')})
if(idx+1===queue.length&&!pool)check(2,true)
$('#result').innerHTML=`<p>${ok?'回答正确':'已加入错题'} · ${words[i][0]} ${audio(i)}</p>${button(idx+1===queue.length?'查看成绩':'下一题','nextQuiz()','btn action')}`}
function nextQuiz(){if(++idx<queue.length)return question();modal('自测完成',`<div class="center"><h1>${score} / ${queue.length}</h1>${pool?'练习结束':'当日自测已打卡'}</div><div class="row">${button('再测一次','go(3,day)','soft action')+button('返回任务','go(0,day)','btn action')}</div>`)}
render()
