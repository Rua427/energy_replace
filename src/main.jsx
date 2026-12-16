import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {createPortal} from 'react-dom'
import {Slide,titles,slideVersions,editedOriginalIndexes} from './slides.jsx'
import {Analysis} from './Analysis.jsx'
import {notes as originalNotes,revisedNotes,editedNotes} from 'deck-input'
import '@fontsource-variable/noto-sans-kr'
import './styles.css'
import './comparison.css'

const notesByVersion={A:originalNotes,B:revisedNotes,C:editedNotes}
const notesFiles={A:'발표대본.md',B:'발표대본-B.md',C:'발표대본-C.md'}
const titleKeys={
 A:'energy-consumption-17-conclusion-titles',
 B:'energy-revised-12-titles',
 C:'energy-edited-14-titles'
}

const readRoute=()=>{
 const match=location.hash.match(/^#([bc])(?:\/|$)/i)
 const version=match ? match[1].toUpperCase() : 'A'
 const page=parseInt(location.hash.slice(match?3:1),10)||1
 const length=slideVersions[version].slides.length
 return {version,index:Math.max(0,Math.min(length,page)-1)}
}
const route=(version,index)=> (version==='A'?'':version.toLowerCase()+'/')+String(index+1)
const fit=()=>{
 const scale=Math.min(innerWidth/1920,innerHeight/1080)
 return `translate(${(innerWidth-1920*scale)/2}px,${(innerHeight-1080*scale)/2}px) scale(${scale})`
}
const stepLabels={
 14:['2100년 공개','2200년 공개','2300년 공개'],
 15:['연봉 10억 가정 공개','필요 기간 공개','지구 나이 비교 공개']
}
const stepTexts={
 14:['2100년에는 2경 6,459조원...','2200년에는 136경 7,527조원...?','2300년에는 5,079경 4,188조원?????'],
 15:['2300년 비용 5,079경 4,188조원을 연봉 10억 원으로 모으는 가정입니다.','필요한 기간은 약 507.9억 년입니다.','지구 나이 약 45.4억 년보다 훨씬 깁니다.']
}
const getTitles=version=>{
 const defaults=slideVersions[version].slides.map(([,title])=>title)
 try{
  const current=JSON.parse(localStorage.getItem(titleKeys[version]))
  if(Array.isArray(current)&&current.length===defaults.length)return current
  if(version!=='A')return defaults
  const prev18=JSON.parse(localStorage.getItem('energy-consumption-18-framing-visual-titles'))
  if(Array.isArray(prev18)&&prev18.length===titles.length+1)return [...prev18.slice(0,2),...prev18.slice(3)]
  const prev16=JSON.parse(localStorage.getItem('energy-consumption-16-earth-10eok-titles'))
  if(Array.isArray(prev16)&&prev16.length===titles.length-1)return [...prev16,titles[titles.length-1]]
  const prev15=JSON.parse(localStorage.getItem('energy-consumption-15-pika-titles'))
  if(Array.isArray(prev15)&&prev15.length===titles.length-2)return [...prev15,...titles.slice(-2)]
  for(const key of ['energy-consumption-14-titles','energy-consumption-15-titles','energy-demand-22-titles','energy-wind-15-titles','energy-wind-14-titles','energy-mix-12-final-titles','energy-mix-17-titles']){
   const previous=JSON.parse(localStorage.getItem(key))
   if(Array.isArray(previous)&&previous.length>=8)return [...previous.slice(0,4),titles[4],...previous.slice(4,8),...titles.slice(9)]
  }
 }catch{}
 return defaults
}

// === Presenter notes stay in their own browser window ===
function Notes({popup,index,next,prev,open,step,headings,version,quizIndex,labels}){
 const notes=notesByVersion[version]
 const last=headings.length-1
 const [heading,...lines]=notes[index]
 useEffect(()=>{popup.scrollTo(0,0);popup.document.body.scrollTop=0},[index,popup,version])
 return createPortal(<article className="notes">
  <nav><button onClick={prev} disabled={!index}>← 이전</button><b>{version} {slideVersions[version].label}　{heading}</b><button onClick={next} disabled={index===last&&step>=labels.length}>{index===quizIndex&&!open?'정답 공개':step<labels.length?labels[step]:'다음'} →</button></nav>
  <h2>{headings[index]}</h2>{lines.map((p,i)=>p.startsWith('>')?<aside key={i}>{p.slice(2)}</aside>:<p key={i}>{p}</p>)}
  {index<last&&<aside>다음 장　{headings[index+1]}</aside>}</article>,popup.document.body)
}
function App(){
 const [{index,version},setRoute]=useState(readRoute)
 const revised=version==='B'
 const quizIndex={A:5,B:3,C:-1}[version]
 const originalIndex=version==='C'?editedOriginalIndexes[index]:index
 const labels=revised?[]:stepLabels[originalIndex]??[]
 const announcements=revised?[]:stepTexts[originalIndex]??[]
 const [open,setOpen]=useState(false),[step,setStep]=useState(0),[popup,setPopup]=useState(null)
 const [transform,scale]=useState(fit),[edit,setEdit]=useState(false),[allTitles,setTitles]=useState(()=>({A:getTitles('A'),B:getTitles('B'),C:getTitles('C')}))
 const headings=allTitles[version]
 const last=headings.length-1
 const choose=mode=>{
  if(!edit&&index===0&&mode!==version)location.hash=route(mode,0)
 }
 const [message,notify]=useState(''),[show,visible]=useState(true)
 const [detail,inspect]=useState(null)
 const touch=useRef(null),timer=useRef(null)
 const maxStep=labels.length
 const move=i=>{if(edit)return; if(i>=0&&i<=last&&i!==index)location.hash=route(version,i)}
 const analysisPage=revised&&index===10?2:(revised?index>=9:originalIndex>=12||index===last)?1:0
 const next=()=>index===quizIndex&&!open?setOpen(true):step<maxStep?setStep(s=>Math.min(maxStep,s+1)):move(index+1)
 const prev=()=>index===quizIndex&&open?setOpen(false):maxStep>0&&step>0?setStep(s=>Math.max(0,s-1)):move(index-1)
 const wake=()=>{visible(true);clearTimeout(timer.current);timer.current=setTimeout(()=>visible(false),2900)}
 const tell=s=>{notify(s);setTimeout(()=>notify(''),3500)}
 const present=()=>{
  if(popup&&!popup.closed){popup.focus();return}
  const win=window.open('','_blank','width=820,height=880')
  if(!win){tell('팝업을 허용하거나 '+notesFiles[version]+'를 열어 주세요.');return}
  win.document.title='발표자 대본'
  win.document.documentElement.lang='ko'
  const stylesheet=document.head.querySelector('style, link[rel="stylesheet"]')
  if(stylesheet){
   const copy=stylesheet.cloneNode(true)
   if(stylesheet instanceof HTMLLinkElement)copy.href=stylesheet.href
   win.document.head.append(copy)
  }
  win.document.documentElement.className='speaker'
  win.addEventListener('pagehide',()=>setPopup(null),{once:true})
  setPopup(win)
 }
 const full=async()=>{try{if(document.fullscreenElement) await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{tell('브라우저의 전체 화면 기능을 이용하세요.')}}
 const save=()=>{
  const text=document.querySelector('.active h1').innerText.trim()
  const values=headings.map((t,i)=>i===index?text||t:t)
  setTitles({...allTitles,[version]:values}); setEdit(false)
  try{localStorage.setItem(titleKeys[version],JSON.stringify(values));tell('이 브라우저에 제목을 저장했습니다.')}catch{tell('현재 창에서만 제목을 변경했습니다.')}
 }
 const startEdit=()=>{setEdit(true);requestAnimationFrame(()=>document.querySelector('.active h1').focus())}
 useEffect(()=>{
  const resized=()=>scale(fit())
  const sync=()=>{setRoute(readRoute());inspect(null);setOpen(false);setStep(0);setEdit(false)}
  window.addEventListener('resize',resized);window.addEventListener('hashchange',sync)
  window.addEventListener('pointermove',wake);wake()
  return ()=>{window.removeEventListener('resize',resized);window.removeEventListener('hashchange',sync);window.removeEventListener('pointermove',wake);clearTimeout(timer.current)}
 },[])
 useEffect(()=>{
  function keys(e){
   if(detail!==null){if(e.key==="Escape")inspect(null);return}
   if(edit){
    if(e.key==='Escape'){document.querySelector('.active h1').textContent=headings[index];setEdit(false)}
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save()}
    return
   }
   if(e.altKey||e.metaKey||e.ctrlKey)return
   if(e.target.closest?.('button:focus-visible')&&['Enter',' '].includes(e.key))return
   if(index===0&&['KeyA','KeyB'].includes(e.code)){
    e.preventDefault();choose(e.code.slice(-1));return
   }
   const shortcut=({KeyC:'c',KeyP:'p',KeyF:'f',KeyE:'e'})[e.code]??e.key
   const action={ArrowRight:next,ArrowDown:next,PageDown:next,' ':next,ArrowLeft:prev,ArrowUp:prev,PageUp:prev,Home:()=>move(0),End:()=>move(last),c:()=>inspect(analysisPage),p:present,f:full,e:startEdit}[shortcut]
   if(action){e.preventDefault();action()}
  }
  window.addEventListener('keydown',keys);popup?.addEventListener('keydown',keys)
  const close=()=>popup?.close()
  window.addEventListener('pagehide',close)
  return ()=>{window.removeEventListener('keydown',keys);popup?.removeEventListener('keydown',keys);window.removeEventListener('pagehide',close)}
 })
 return <div className="deck-viewport" onTouchStart={e=>{touch.current=e.touches[0].clientX}}
 onTouchEnd={e=>{const dx=e.changedTouches[0].clientX-touch.current;if(edit)return;if(Math.abs(dx)>48)dx<0?next():prev();else wake()}}>
  <main className="deck-stage" style={{transform}}>{headings.map((title,i)=><Slide key={i} version={version} choose={choose} index={i} title={title} inspect={inspect} active={i===index} open={open} reveal={()=>setOpen(true)} step={step} revealStep={()=>setStep(s=>Math.min(maxStep,s+1))} edit={edit}/>)}</main>
  <span className="sr" aria-live="polite">{version} {slideVersions[version].label}　{index+1} / {headings.length}　{headings[index]} {index===quizIndex&&open?'총소비량은 경기권, 1인당은 충청권이 1위입니다.':''}{step>0&&announcements[step-1]}</span>
  <nav aria-label="발표 조작" className={'controls '+(show||edit?'show':'')}>
   {edit?<button onClick={save}>제목 저장　⌘ / Ctrl + S</button>:<>
    <button onClick={prev} disabled={index===0} aria-label="이전 장">←</button>
    <button onClick={next} disabled={index===last&&step>=maxStep} aria-label={index===quizIndex&&!open?'퀴즈 정답 공개':step<maxStep?labels[step]:'다음 장'}>→</button>
    {index>0&&<button onClick={()=>move(0)} aria-label="표지에서 버전 선택">표지</button>}
    <button onClick={()=>inspect(analysisPage)}>분석 <kbd>C</kbd></button><button onClick={present}>대본 <kbd>P</kbd></button><button onClick={full}>전체 화면 <kbd>F</kbd></button>
   </>}
  </nav>
  {!edit&&<button className="editBtn" onClick={startEdit}>제목 편집 E</button>}
  {detail!==null&&<Analysis initial={detail} revised={revised} close={()=>inspect(null)}/>}
  {message&&<div className="toast" role="status">{message}</div>}
  {popup&&!popup.closed&&<Notes {...{popup,index,next,prev,open,step,headings,version,quizIndex,labels}}/>}
 </div>
}
createRoot(document.getElementById('root')).render(<App/>)

