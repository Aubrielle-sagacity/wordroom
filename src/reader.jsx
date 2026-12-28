"use client"
import React,{useState as state,useEffect as effect,useRef as ref} from 'react'
import { BookOpen, Volume2, Check, Square, Circle, Search, Bookmark, Plus, X, Settings2, BookMarked, LibraryBig, ChevronDown, ChevronLeft, ChevronRight, Lightbulb, Headphones, FileText, FilePenLine, Presentation, Columns2, MoreHorizontal, FolderOpen, Pencil, Download, Trash2, Pause, Play, AudioLines, MousePointerClick, RotateCcw, ListMusic, NotebookPen, Languages, TextSearch, Save, ExternalLink } from 'lucide-react'
import {courses} from './courses'
import audio from './lessons/audio.json'
import {chooseWordVoice} from './word-voice.mjs'
import SpellingPractice from './spelling'

const clear=s=>s.replace(/<[^>]*>/g,'').replaceAll('&nbsp;',' ').replaceAll('’',"'").trim()
const lower=s=>clear(s).toLowerCase().replace(/\s+/g,' ')
const valid=s=>/^[a-z][a-z .'&-]{0,88}$/.test(s)
const clipFor=t=>Object.hasOwn(audio,t)?audio[t]:Object.hasOwn(audio,t.toLowerCase())?audio[t.toLowerCase()]:null
const readerFor=t=>{
 const clip=clipFor(clear(t))
 return clip?.startsWith('midnight-')?'Midnight':clip?.startsWith('jessica-')?'Jessica':''
}
const nounNotes={use:['n. 使用；coupon use 指优惠券的使用情况','/juːs/'],overlap:['n. 重叠部分；共同之处','/ˈoʊvərlæp/'],relay:['n. 接力赛','/ˈriːleɪ/'],delegate:['n. 代表','/ˈdeləɡət/']}
const shards={};
const quick=Object.assign({},...courses.map(c=>c.dict))
const known=new Map(courses.flatMap(c=>c.words.concat(c.bonus.pair).map(w=>[w.word,w])))
async function lookup(w) {
 const key=lower(w), initial=key[0]
 const local=Object.hasOwn(quick,key)?quick[key]:''
 const found=known.get(key)
 if(found) return [local||found.meaning,found.ipa]
 if(!/^[a-z]$/.test(initial))return [local,'']
 try {
   shards[initial]??=fetch('./lex/'+initial+'.json').then(r=>r.json())
   const group=await shards[initial], m=Object.hasOwn(group,key)?group[key]:null
   if(m||local)return [local||m[0],({mower:'/ˈmoʊər/',lawn:'/lɔːn/',bike:'/baɪk/',campus:'/ˈkæmpəs/',plumber:'/ˈplʌmər/',lease:'/liːs/',resigned:'/rɪˈzaɪnd/',assigned:'/əˈsaɪnd/'})[key]||'']
   const lemmas=[key.replace(/ies$/,'y'),key.replace(/s$/,''),key.replace(/es$/,''),key.replace(/(ed|ing)$/,''),key.replace(/(ed|ing)$/,'e')]
   for(const lemma of lemmas)if(Object.hasOwn(group,lemma))return [lemma+' · '+group[lemma][0],'']
 }catch{delete shards[initial]}
 return [local,'']
}
const pairHint={'lawn':['lawn mower','割草机'],'mower':['lawn mower','割草机'],'hook':['on the hook for','负担费用，承担责任'],'ride':['give me a ride','捎我一程'],'ropes':['show someone the ropes','带新人熟悉工作'],'mailboxes':['by the mailboxes','在信箱旁边'],'cover':['cover it','承担这笔费用']}
const labels=['学习课堂','课程库','生词本'], sections=['词汇精讲','易混辨析','短文填空','课程资料']
const icons=[BookOpen,Columns2,FilePenLine,FolderOpen]
const pad=n=>String(n).padStart(2,'0')
function cache(k,v){try{if(v!==undefined)localStorage.setItem('wordroom.pages.v1.'+k,JSON.stringify(v));else return JSON.parse(localStorage.getItem('wordroom.pages.v1.'+k))}catch{}}
const stopSound=()=>window.speechSynthesis?.cancel()
function saveFile(name,txt){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',txt],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
export default function Reader(){
 const [page,setPage]=state(0),[part,setPart]=state(0),[idx,setIdx]=state(0),[lesson,setLesson]=state(0),[showCN,setCN]=state(true),[speed,setSpeed]=state(1)
 const [pop,setPop]=state(null),[modal,setModal]=state(''),[query,setQuery]=state(''),[searchBook,setSearchBook]=state(''),[entry,setEntry]=state(''),[edit,setEdit]=state(null)
 const [book,setBook]=state([]),[checked,setChecked]=state([]),[playing,setPlay]=state(''),[toast,setToast]=state(''),[busy,setBusy]=state(false),[slide,setSlide]=state(1),[network,setNetwork]=state('loading')
 const [answers,setAnswers]=state({}),[graded,setGraded]=state(false),[reveal,setReveal]=state(false),[flip,setFlip]=state([]),[error,setError]=state('')
 const player=ref(null),stamp=ref(0),timer=ref(null),box=ref(null),lastFocus=ref(null),lookupId=ref(0),bar=ref(null),rail=ref(null)
 const c=courses[lesson],w=c.words[idx],folder='./classes/'+c.id+'/',sel=word=>book.find(r=>r.word===lower(word))
 const report=(msg)=>{setToast(msg);clearTimeout(timer.current);timer.current=setTimeout(()=>setToast(''),2900)}
 function stop(){stamp.current++;if(player.current){player.current.pause();player.current.onended=null;player.current.onerror=null}stopSound();setPlay('')}
 function speak(text,special='',force=false){
  const t=clear(text),key=special||t,src=clipFor(t)
  stop();if(!force&&playing===key)return
  const turn=stamp.current;setPlay(key)
  const finish=()=>{if(turn===stamp.current)setPlay('')}
  const fail=()=>{if(turn!==stamp.current)return;finish();report('暂时无法播放，请使用带英文语音的浏览器。')}
  function voice(){
    if(turn!==stamp.current)return
    if(!window.speechSynthesis)return fail()
    try{
      const u=new SpeechSynthesisUtterance(t.replace(/ \[(noun|past)\]/,''))
      u.lang='en-US'
      u.rate=speed*.93
      const voices=speechSynthesis.getVoices()
      const selected=chooseWordVoice(voices)
      if(selected)u.voice=selected
      else if(voices.some(v=>/^en[-_]US$/i.test(v.lang))){
        finish()
        report('请在设备上启用标准美式英语语音，再试一次。')
        return
      }
      u.onend=finish
      u.onerror=fail
      speechSynthesis.speak(u)
    }catch{fail()}
  }
  if(!src)return voice()
  const a=player.current=new Audio('./audio/'+src);a.playbackRate=speed;a.onended=finish
  a.play().catch(()=>{if(turn===stamp.current){finish();report('这段录音未能加载，请刷新页面后再试。')}})
 }

 const bookKey='wordroom.pages.v1.book'
 function readBook(){
   const list=JSON.parse(localStorage.getItem(bookKey)??'[]')
   if(!Array.isArray(list)||list.some(item=>typeof item?.word!=='string'||typeof item?.note!=='string')) throw Error('无法读取生词本')
   return list
 }
 function loadBook(){
   try{setBook(readBook().reverse());setNetwork('ready')}
   catch{setNetwork('error')}
 }
 effect(()=>{
   window.speechSynthesis?.getVoices()
   setSpeed(cache('speed')||1);setCN(cache('cn')!==false)
   const recent=cache('lesson')
   const requested=new URLSearchParams(location.search).get('lesson')
   const target=courses.find(a=>a.id===requested)
   const resume=target&&recent?.id!==target.id?{id:target.id,idx:0}:recent
   const n=courses.findIndex(a=>a.id===resume?.id)
   if(target)cache('lesson',resume)
   const id=n===-1?c.id:courses[n].id
   if(n>=0){setLesson(n);setIdx(Math.min(Math.max(0,resume.idx||0),courses[n].words.length-1))}
   setChecked(cache('seen'+id)||[]);setAnswers(cache('quiz'+id)||{})
   loadBook()
   const focus=()=>{if(document.visibilityState==='visible')loadBook()}
   document.addEventListener('visibilitychange',focus)
   window.addEventListener('storage',loadBook)
   return ()=>{stop();clearTimeout(timer.current);document.removeEventListener('visibilitychange',focus);window.removeEventListener('storage',loadBook)}
 },[])
 effect(()=>{
  function dismiss(e){if(pop&&!e.target.closest('.lookup,.token'))setPop(null)}
  function keys(e){
   if(e.key==='Escape'){if(e.isComposing||modal==='spelling')return;if(pop)setPop(null);else close();return}
   if(e.target.closest('input,textarea,select'))return
   if(e.key==='/'&&!modal){e.preventDefault();open('search')}
   if(modal==='slides'&&['ArrowLeft','ArrowRight'].includes(e.key))setSlide(s=>Math.min(c.slides,Math.max(1,s+(e.key==='ArrowRight'?1:-1))))
  }
  document.addEventListener('pointerdown',dismiss);document.addEventListener('keydown',keys)
  return()=>{document.removeEventListener('pointerdown',dismiss);document.removeEventListener('keydown',keys)}
 },[pop,modal,lesson])
 effect(()=>{
   const list=rail.current, active=list?.querySelector('[aria-current=true]')
   if(!active||list.scrollWidth<=list.clientWidth)return
   const container=list.getBoundingClientRect(),item=active.getBoundingClientRect()
   if(item.left<container.left||item.right>container.right)
     list.scrollLeft+=item.left-container.left-(list.clientWidth-item.width)/2
 },[page,part,lesson,idx])
 effect(()=>{if(!pop||!box.current)return;const b=box.current,rect=b.getBoundingClientRect();const n=pop.pos;b.style.left=Math.max(12,Math.min(n.x+n.width/2-rect.width/2,innerWidth-rect.width-12))+'px';b.style.top=Math.max(12,Math.min(innerHeight-rect.height-12,n.bottom+rect.height+18>innerHeight?n.top-rect.height-10:n.bottom+10))+'px'},[pop])
 effect(()=>{document.body.style.overflow=modal?'hidden':'';return()=>{document.body.style.overflow=''}},[modal])
 function open(type){lastFocus.current=document.activeElement;setPop(null);setError('');stop();setQuery('');setModal(type)}
 function close(){stop();setModal('');setPop(null);setError('');lastFocus.current?.focus?.()}
 function jump(p){close();setPage(p);setPart(0);setSearchBook('');window.scrollTo(0,0)}
 function changePart(i){stop();setPop(null);setPart(i);if(bar.current?.getBoundingClientRect().top<0)bar.current.scrollIntoView({block:'start'})}
 function pick(i){stop();setIdx(i);setPop(null);cache('lesson',{id:c.id,idx:i});if(bar.current?.getBoundingClientRect().top<0)bar.current.scrollIntoView({block:'start'})}
 function lessonAt(n,tab){jump(0);setPart(tab);setLesson(n);const k=courses[n].id;const i=n===lesson?idx:0;
  const nextUrl=new URL(location.href);nextUrl.searchParams.set('lesson',k)
  history.replaceState(history.state,'',nextUrl)
  setIdx(i);cache('lesson',{id:k,idx:i});setChecked(cache('seen'+k)||[]);setAnswers(cache('quiz'+k)||{});setGraded(false);setReveal(false);setFlip([])}
 function learned(){let a=checked.includes(w.num)?checked.filter(n=>n!==w.num):[...checked,w.num];cache('seen'+c.id,a);setChecked(a)}
 async function write(op,items){
  if(busy)return false
  setBusy(true);setError('')
  try{

    const rows=new Map(readBook().map(row=>[row.word,row]))
    let count=0
    for(const {word,note,source} of items){
      if(op==='remove'){rows.delete(word);continue}
      if(op==='add'&&rows.has(word))continue
      if(op==='edit'&&!rows.has(word))continue
      rows.delete(word)
      rows.set(word,{word,note,source})
      count++
    }
    const saved=Array.from(rows.values())
    localStorage.setItem(bookKey,JSON.stringify(saved))
    setBook(saved.reverse())
    setNetwork('ready')
    report(op==='remove'?'已从生词本移除':op==='edit'?'释义已更新':count?'已加入 '+count+' 个生词'+(items.length>count?'，已跳过重复项':''):'生词本里已有这个词')
    return true
  }catch{const msg='保存失败，请检查浏览器的本地存储权限和剩余空间。';report(msg);setError(msg);return false}
  finally{setBusy(false)}
 }
 async function lookupAt(e,word,meaning='',source='',noun=false){
   const pos=e.currentTarget.getBoundingClientRect(),key=lower(word),id=++lookupId.current
   const past=key==='used'&&['day03','day04'].includes(c.id)
   const note=noun?nounNotes[key]:past?['v. 使用了（use 的过去式）','/juːzd/']:null
   const recording=past?'used [past]':noun?key+' [noun]':word
   speak(recording,'lookup:'+key,true)
   const record={word:key,recording,pos,source:source||'第 '+c.no+' 课',ipa:note?.[1]||known.get(key)?.ipa||'',meaning:note?.[0]||meaning||sel(key)?.note||(Object.hasOwn(c.dict,key)?c.dict[key]:Object.hasOwn(quick,key)?quick[key]:''),pending:true}
   setPop(record)
   const [def,ipa]=await lookup(key)
   if(id===lookupId.current)setPop(old=>old&&old.word===key?{...old,meaning:record.meaning||def,ipa:record.ipa||ipa,pending:false}:old)
 }
 function supplement(value='',record=null){setEntry(value);setEdit(record);open('add')}
 async function submit(){
  if(edit){if(!entry.trim()||entry.length>350)return setError('请填写 1 到 350 个字符的释义。');if(await write('edit',[{...edit,note:entry.trim()}]))close();return}
  const rows=entry.trim().split(/\r?\n/).filter(v=>v.trim()).flatMap(v=>/[\u3400-\u9fff\t]/.test(v)?[v]:v.split(/[,，;；]/))
  if(!rows.length||rows.length>300)return setError('请一次输入 1 到 300 个词或短语。')
  const data=[]
  for(const row of rows){
   const raw=row.trim(),m=raw.match(/^([a-zA-Z][a-zA-Z’'& .-]*?)(?:\s*[：:\t,，]\s*|\s*(?=[\u3400-\u9fff])|$)(.*)$/)
   if(!m||!valid(lower(m[1]))||m[2].length>350)return setError('请检查这一行：'+raw.slice(0,55))
   data.push({word:lower(m[1]),source:'手动添加',note:m[2].trim()})
  }
  setBusy(true);const results=await Promise.all(data.map(async a=>({...a,note:a.note||(await lookup(a.word))[0]||''})));setBusy(false)
  if(await write('add',results)){close();jump(2)}
 }
 function token(t,key,context='',noun=false){
  return <button className="token" lang="en" key={key} onClick={e=>{e.stopPropagation();lookupAt(e,t,context,'',noun)}}>{t}</button>
 }
 function words(s,context=null){
  return s.split(/(\b4B\b|[A-Za-z]+(?:[-’'][A-Za-z]+)*)/g).map((t,i,parts)=>{
   if(i%2===0)return t
   const noun=(t==='use'&&parts[i-2]==='coupon')||(t==='overlap'&&parts[i-2]==='an')||(t==='relay'&&parts[i+2]==='race')||(t==='delegate'&&parts[i-2]==='student')
   return token(t,i,context?.[lower(t)]||'',noun)
  })
 }
 function rich(s,context){
  return s.replaceAll('&nbsp;',' ').split(/(<(?:b|em)>.*?<\/(?:b|em)>|\/[^/\s]+\/|\b(?:n|v|adj|adv)\.|-ing\b|\/s\/|\/z\/)/g).map((p,i)=>{
   if(!p)return null
   if(i%2===0)return <React.Fragment key={i}>{words(p,context)}</React.Fragment>
   if(!p.startsWith('<'))return p
   const t=p.replace(/<[^>]+>/g,'')
   return <strong key={i}>{/^(n\.|v\.|-ing)$/.test(t)?t:words(t,context)}</strong>
  })
 }
 function sound(t,id,cls='speaker'){
   const is=playing===(id||clear(t)),label=is?'停止播放':'朗读 '+clear(t).replace(' [noun]',' 的名词读音').replace(' [past]',' 的过去式读音')
   return <button className={cls+(is?' active-sound':'')} aria-label={label} title={is?label:readerFor(t)||label} onClick={e=>{e.stopPropagation();speak(t,id)}}>{is?<Square size={15} fill="currentColor"/>:<Volume2 size={20}/>}</button>
 }
 function save(word,meaning,source='第 '+c.no+' 课',compact=false){
  const key=lower(word),item=sel(key)
  return <button title={item?'移出生词本':'加入生词本'} disabled={busy} className={'save '+(item?'saved ':'')+(compact?'compact':'')} onClick={()=>item?write('remove',[item]):valid(key)?write('add',[{word:key,note:meaning||'',source}]):report('请添加英文单词或短语')}><Bookmark size={18} fill={item?'currentColor':'none'}/>{compact?'':item?'已收藏':'加入生词本'}</button>
 }
 function examples(x){
  return x.ex.map(([l,en,cn],i)=>{const t=clear(en),context=x.senses?.[i]??(t.includes('height clearance')?{clearance:'n. 净空高度；这里问停车楼限高。'}:
    t.includes('left side')?{left:'adj. 左边的'}:
    t.includes('left your package')?{left:'v. 留下，放在（leave 的过去式）'}:
    t.includes('under Lee')?{under:'prep. 用……的名字登记'}:
    t.includes('coffee')&&t.includes('ground')?{ground:'研磨过的；grind 的过去分词'}:
    t.startsWith('My car')?{garage:'n. 汽车修理厂；车库'}:t.includes('parking garage')?{garage:'n. 车库。parking garage 指停车楼。'}:
    t.includes('history major')?{major:'n. 主修某专业的学生。a history major 指历史专业的学生。'}:
    t.includes('major barrier')?{major:'adj. 主要的，重大的。a major barrier 指一大障碍。'}:
    t.includes('proposed to him')?{proposed:'v. 向他求婚。propose 的过去式。'}:null)
   return <div className="example" key={i}><div className="ex-tag"><span className={l==='学术表达'?'academic':''}>{l}</span><small lang="en">{readerFor(t)}</small></div>
    <div className="exampleText" onClick={()=>speak(t)}><div className="english">{rich(en,context)}</div>{showCN&&<div className="translation">{cn}</div>}</div>
    {sound(t,null,'read')}</div>})
 }
 function explain(x,extra=false){
  return <article className="lesson-content card" key={x.word}><div className="word-top">
   <div className="wordname"><h2>{extra?token(x.word,0):
    <button className="spell-start" title="点击单词练习拼写" aria-haspopup="dialog"
      onClick={()=>{open('spelling');speak(x.word,'spelling',true)}}>
      <span lang="en">{x.word}</span><span className="spell-cue"><Pencil size={14}/>拼写</span>
    </button>}</h2>{sound(x.word)}<span className="ipa">{x.ipa}</span></div>
   {save(x.word,x.pos+' '+x.meaning)}</div>
   <div className="meaning"><i>{x.pos}</i> {x.meaning}</div>
   <div className="scene"><Lightbulb size={19}/><b>使用场景</b><div>{rich(x.scene)}</div></div>
   <div className="example-heading"><h3>场景例句</h3><small><MousePointerClick size={16}/>点词查义，点喇叭听整句</small></div>
   <div className="examples">{examples(x)}</div>
   <div className="details">{x.rows.map(([k,t])=><div key={k}><b>{k}</b><div>{rich(t)}{k==='词义与搭配'&&Object.hasOwn(nounNotes,x.word)&&<div className="noun">名词读音 {sound(x.word+' [noun]')}</div>}</div></div>)}</div>
   {!extra&&<div className="bottom"><button disabled={!idx} onClick={()=>pick(idx-1)}>上一个词</button><button className="green" onClick={learned}><Check size={17}/>{checked.includes(w.num)?'已学过，取消标记':'标为已学'}</button><button onClick={()=>idx+1===c.words.length?changePart(1):pick(idx+1)}>{idx+1===c.words.length?'易混辨析':'下一个词'}</button></div>}
  </article>
 }
 function content(){
   return <div className="workspace"><aside className="card wordlist">
    <div className="list-top"><h3>本课词汇</h3><span>{pad(idx+1)} <em>/ {c.words.length}</em></span></div>
    <div className="track"><i style={{width:(idx+1)*100/c.words.length+'%'}}/></div>
    <div ref={rail} className="wordchoices">{c.words.map((item,i)=><button key={item.num} aria-current={idx===i?'true':undefined} onClick={()=>{pick(i);speak(item.word,null,true)}}><small>{pad(i+1)}</small><span>{item.word}</span>{checked.includes(item.num)?<Check size={17}/>:idx===i?<AudioLines size={18}/>:null}</button>)}</div>
    <div className="list-bottom">本机已学 {checked.length} / {c.words.length}</div>
   </aside>{explain(w)}</div>
 }
 function bonus(){
  const b=c.bonus
  return <div className="stack"><div className="card pad"><h2>先试着听懂这三句话</h2>{b.recall.map(([t,q,a],i)=><div className="recall" key={t}>{sound(t)}<div><div className="english">{words(t)}</div><p>{q}</p>{flip.includes(i)&&<p className="answer">{a}</p>}</div><button className="link" onClick={()=>setFlip(flip.includes(i)?flip.filter(n=>n!==i):[...flip,i])}>{flip.includes(i)?'收起':'看答案'}</button></div>)}</div>
  {b.pair.map(x=>explain(x,true))}<div className="card pad"><h2>{b.title||'同样是问谁付钱，怎么说？'}</h2>{examples({ex:b.extra})}</div></div>
 }
 function quiz(){
  const {bank,keys,passage,trans,dict}=c.exercise
  const correct=(i)=>lower(answers[i]||'')===keys[i-1][1]
  return <div className="card pad quiz"><div className="between"><h2>{c.exercise.title||'刚搬家，袜子怎么湿了？'}</h2><a href={folder+'practice.pdf'} target="_blank"><FileText/>练习 PDF</a></div>
   <p>{c.exercise.instruction||'每个词用一次，必要时变换词形。故事用过去时，前台介绍日常分工时用一般现在时。'}</p>
   <div className="bank">{bank.map(t=>token(t,t))}</div>
   {passage.map((p,i)=><div key={i} className="para"><p>{p.split(/\{(\d+)\}/g).map((v,k)=>k%2===0?<React.Fragment key={k}>{words(v,dict)}</React.Fragment>:<span key={k} className={'blank '+(graded?(correct(+v)?'ok':'bad'):'')}><small>{v}</small><input aria-label={'第 '+v+' 空'} autoCapitalize="off" spellCheck="false" value={answers[v]||''} onChange={e=>{const a={...answers,[v]:e.target.value};setAnswers(a);cache('quiz'+c.id,a);setGraded(false)}}/></span>)}</p>{reveal&&sound(p.replace(/\{(\d+)\}/g,(_,n)=>keys[n-1][1]))}</div>)}
   <div className="buttons"><button className="green" onClick={()=>setGraded(true)}>核对答案</button><button className="outline" onClick={()=>setReveal(!reveal)}>{reveal?'收起答案':'答案与译文'}</button><button className="link" onClick={()=>{setGraded(false);setReveal(false);setAnswers({});cache('quiz'+c.id,{})}}><RotateCcw size={16}/>重做</button>{graded&&<b>答对 {keys.filter(([i])=>correct(i)).length} / {keys.length} 题</b>}</div>
   {reveal&&<div className="key"><h3>答案与解析</h3>{keys.map(([i,a,t])=><div className="keyrow" key={i}><b>{pad(i)}</b>{token(a,i)}<div>{words(t,dict)}</div></div>)}<h3>参考译文</h3>{trans.map(t=><p key={t}>{t}</p>)}</div>}</div>
 }
 function resources(){
  return <div className="card pad"><h2>第 {c.no} 课 · 课程资料</h2>{c.slides>0&&<div className="resource"><Presentation/><div><b>课堂演示文稿</b><p>{c.slides} 页，含场景例句、搭配和易混辨析</p></div><div className="buttons"><button onClick={()=>{setSlide(1);open('slides')}} className="outline">在线放映</button></div></div>}
   {[['notes','词汇精讲','使用场景、常用搭配和双语例句',FileText],['practice','短文填空与答案','练习、答案解析和参考译文',FilePenLine]].map(([path,name,desc,I])=><div className="resource" key={path}><I/><div><b>{name}</b><p>{desc}</p></div><a className="outline" href={folder+path+'.pdf'} target="_blank"><ExternalLink size={16}/>打开 PDF</a></div>)}<p>精讲 PDF 适合平板阅读和批注，练习答案与译文在题目之后。</p></div>
 }
 function library(){
  return <div className="separate"><h1>课程库</h1><p>已收录 {courses.length} 节课，按课次排列。</p>{courses.map((a,i)=><div className="card library" key={a.id}><img src={a.picture} alt=""/><div><small>DAY {a.no}</small><h2>{a.title}</h2><p>{a.words.length} 个核心词　{a.words.reduce((k,h)=>k+h.ex.length,0)} 条例句</p><div className="buttons">{sections.map((s,j)=><button key={s} className={j===0?'green':'outline'} onClick={()=>lessonAt(i,j)}>{s}</button>)}</div></div></div>)}</div>
 }
 function notebook(){
  let list=book.filter(b=>b.word.includes(searchBook.toLowerCase())||b.note.includes(searchBook))
  return <div className="separate"><div className="between"><h1>生词本</h1><button className="outline" disabled={!book.length} onClick={()=>saveFile('我的补充词.txt',book.map(b=>b.word+'\t'+b.note).join('\n'))}><Download size={17}/>导出词表</button></div><p>已收录 {book.length} 个词和短语。生词和进度只保存在当前浏览器。清除浏览数据前，请先导出词表。</p>
  <div className="card pad"><div className="between"><label className="searchfield"><Search size={18}/><input value={searchBook} onChange={e=>setSearchBook(e.target.value)} placeholder="搜索生词或释义"/></label><button className="green" onClick={()=>supplement()}><Plus size={18}/>补充生词</button></div>
  {network==='error'?<div className="empty">暂时无法读取生词。<button onClick={loadBook}>重新加载</button></div>:!list.length?<div className="empty"><BookMarked size={40}/><h3>{network==='loading'?'正在读取…':book.length?'没有找到匹配的词':'在这里积累自己的词汇'}</h3><p>点英文单词后选择「加入生词本」，也可以一次粘贴多个新词。</p></div>:list.map(b=><div className="record" key={b.word}><div className="term">{sound(b.word)}{token(b.word,b.word,b.note)}</div><span>{b.note||'待补充释义'}</span><small>{b.source}</small><div className="buttons"><button title="编辑释义" onClick={()=>supplement(b.note,b)}><Pencil size={17}/></button><button title="移除" onClick={()=>{setEdit(b);open('remove')}}><Trash2 size={17}/></button></div></div>)}</div></div>
 }
 const matches=Object.keys(quick).filter(k=>k.startsWith(lower(query))).sort((a,b)=>a.length-b.length).slice(0,6)
 const typed=lower(query)
 const results=typed?Array.from(new Set([typed,...matches])).slice(0,7):['garage','lawn mower','resign','assign','delegate']
 function popup(){
 return pop&&<div className="lookup" ref={box} role="dialog" aria-label="查词结果"><div className="between"><div className="term">{pop.word}{sound(pop.recording,'lookup:'+pop.word)}</div><button aria-label="关闭查词" onClick={()=>{stop();setPop(null)}}><X size={17}/></button></div>
  {pop.ipa&&<div className="ipa">{pop.ipa}</div>}<p>{pop.meaning||(pop.pending?'查找中…':'暂未收录，可手动添加释义。')}</p>
  {pairHint[pop.word]&&<p className="hint">{pairHint[pop.word].join('　')}</p>}
  {pop.meaning?save(pop.word,pop.meaning,pop.source):<button className="link" onClick={()=>supplement(pop.word+' ')}>补充释义</button>}</div>
 }
 function dialog(){
  if(!modal)return null
  if(modal==='spelling')return <SpellingPractice item={w} onClose={close}
   onListen={()=>speak(w.word,'spelling',true)} playing={playing==='spelling'}/>
  return <div className="shade" onClick={e=>{if(e.target===e.currentTarget)close()}}><div className={'dialog '+modal} role="dialog" aria-modal="true" aria-label="学习工具">
  <button className="close" aria-label="关闭" onClick={close}><X size={21}/></button>
  {modal==='slides'?<><img src={folder+'slides/slide-'+slide+'.png'} alt={'幻灯片 '+slide}/><div className="buttons"><button className="outline" disabled={slide<2} onClick={()=>setSlide(slide-1)}>上一页</button><span>{slide} / {c.slides}</span><button className="outline" disabled={slide===c.slides} onClick={()=>setSlide(slide+1)}>下一页</button></div></>:
  modal==='search'?<><h2>查单词</h2><label className="searchfield"><Search size={18}/><input autoFocus value={query} placeholder="输入英文单词或短语" onChange={e=>{setQuery(e.target.value);setPop(null)}} onKeyDown={e=>{if(e.key==='Enter'&&typed)lookupAt(e,typed,'','查词')}}/></label>
  <div className="mini">{typed?'点词查看释义并听发音':'本课常查词'}</div>
  {results.filter(valid).map(q=><button className="search-row" key={q} onClick={e=>lookupAt(e,q,'','查词')}><b>{q}</b><span>{Object.hasOwn(quick,q)?quick[q]:'查基础释义'}</span><Volume2 size={16}/></button>)}
  <a className="credit" href="https://github.com/skywind3000/ECDICT" target="_blank" rel="noreferrer">扩展词典 ECDICT</a> <a className="credit" href="./lex/ECDICT-license.txt" target="_blank">MIT License</a></>:
  modal==='remove'?<><h2>从生词本移除 {edit.word}？</h2><p>课程里的内容会保留。</p><div className="buttons"><button className="outline" onClick={close}>取消</button><button className="green" onClick={async()=>{if(await write('remove',[edit]))close()}}>移除</button></div></>:
  <><h2>{edit?'编辑释义 · '+edit.word:'补单词'}</h2><p>{edit?'把最适合你的解释记下来。':'每行一个单词或短语。可在后面写中文，留空会自动查义。'}</p>
   <textarea autoFocus value={entry} onChange={e=>setEntry(e.target.value)} rows={6} placeholder={edit?'输入释义':'serendipity\nparking spot  停车位\nresign  辞职'}/>
   <div className="between"><small>{edit?'仅修改生词本中的释义':'自动去重，每次最多 300 条'}</small><button className="green" disabled={!entry.trim()||busy} onClick={submit}>{busy?'正在保存…':edit?'保存':'加入生词本'}</button></div>
  </>}
  {error&&<p className="error">{error}</p>}
  </div></div>
 }
 return <>
 <header><div className="wrap navbar"><button className="logo" aria-label="词境首页" onClick={()=>jump(0)}><img src="./favicon.svg" alt=""/>词境</button>
 <nav>{labels.map((l,i)=><button key={l} className={page===i?'selected':''} onClick={()=>jump(i)}>{l}{i===2&&book.length>0?<sup>{book.length}</sup>:null}</button>)}</nav>
 <div className="actions"><button className="searchBtn" onClick={()=>open('search')} aria-label="查单词"><Search size={17}/><span>查单词</span><kbd>/</kbd></button><button className="green" onClick={()=>supplement()}><Plus size={17}/>补单词</button></div></div></header>
 <main className="wrap">
 {page===1?library():page===2?notebook():<>
 <section className="hero" data-lesson={c.id} style={{'--picture':'url('+c.picture+')'}}><div className="overline">DAY {c.no}<i/> 雅思托福词汇精讲</div><h1>{c.title}</h1>
 <div className="facts"><span><BookOpen size={17}/>{c.words.length} 个核心词</span><span><AudioLines size={18}/>{c.words.reduce((k,h)=>k+h.ex.length,0)} 条例句</span><span><Headphones size={17}/>双人美音</span></div></section>
 <div className="tabs" ref={bar}><div className="tabbar">{sections.map((s,i)=>{const I=icons[i];return <button key={i} className={part===i?'selected':''} onClick={()=>changePart(i)}><I size={18}/>{s}</button>})}</div>
 {part!==3&&<div className="tools">{part!==2&&<button className="cn" role="switch" aria-checked={showCN} onClick={()=>{cache('cn',!showCN);setCN(!showCN)}}>显示译文<i/></button>}<label className="speed"><select aria-label="朗读速度" value={speed} onChange={e=>{let v=Number(e.target.value);setSpeed(v);cache('speed',v);if(player.current)player.current.playbackRate=v}}>{[.7,.85,1,1.15,1.3].map(n=><option key={n} value={n}>{n===1?'1.0':n}×</option>)}</select><ChevronDown size={15}/></label></div>}</div>
 {part===0?content():part===1?bonus():part===2?quiz():resources()}
 </>}
 
 </main>
 {dialog()}{popup()}{toast&&<div role="status" className="toast">{toast}</div>}
 </>
}
