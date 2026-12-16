import React,{useEffect,useRef,useState} from 'react'
import {DemandDetail} from './Demand.jsx'

const sections=['소비와 발전량', '설비와 비용']

export function Analysis({initial,close}){
 const [page,setPage]=useState(initial)
 const dialog=useRef(null)
 const body=useRef(null)
 useEffect(()=>{
  const el=dialog.current
  el.showModal()
  return ()=>el.close()
 },[])
 useEffect(()=>{body.current.scrollTop=0},[page])
 return <dialog ref={dialog} className="analysis" aria-labelledby="analysisTitle" onCancel={close}
  onTouchStart={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()}>
  <div className="analysisHead"><h2 id="analysisTitle">주피터 분석과 실행 결과</h2><button onClick={close}>닫기　Esc</button></div>
  <nav aria-label="분석 과정">{sections.map((name,i)=><button key={name} aria-pressed={i===page} onClick={()=>setPage(i)}>{name}</button>)}</nav>
  <div className="detailBody" ref={body} tabIndex={0} aria-label={sections[page]}>
   <DemandDetail pricing={page===1}/>
  </div>
 </dialog>
}
