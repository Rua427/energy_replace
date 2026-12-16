import React,{useEffect,useRef,useState} from 'react'
import {DemandDetail} from './Demand.jsx'

import {data} from 'deck-input'
import {num} from './Motion.jsx'

function HourlyDetail(){
 const {caps,demand,supply,hours,reserve,extraBudget}=data.example
 return <>
  <h3>2040년 균형안의 시간별 공급 시험</h3>
  <p>발전·저장·송전에 투자액을 75%, 17%, 8%씩 배분한 별도 시나리오입니다. 2100년 이후 비용 계산에는 이 결과를 적용하지 않습니다.</p>
  <p>연간 설치 한도를 {caps.join(' 또는 ')} GW로 두면 탐색 범위에서 연간 목표에 미달했습니다. 한도를 풀고 국비를 연 {num(extraBudget,1)}조 원씩 추가한 경우(2024년 가격 기준), 연간 수요 {num(demand,3)} TWh에 원전과 재생발전으로 {num(supply,3)} TWh를 공급할 수 있습니다.</p>
  <p>2025년 8,760시간의 수급 패턴에 맞춰 6시간형 저장장치와 양수의 충전·방전을 계산했습니다. 예비력을 제외하면 {num(hours)}시간, 예비력 4.5 GW를 포함하면 {num(reserve)}시간에 공급이 부족했습니다. 송전 제약과 필수 가동 조건은 검증하지 않았습니다.</p>
  <p>그래프는 부족 전력량의 합이 가장 큰 연속 168시간을 보여 줍니다. 점선은 자정입니다.</p>
  <p>계산 자료　D_target_extra_budget.csv · D_hourly_check_summary.csv · D_hourly_worst_week.csv</p>
 </>
}
export function Analysis({initial,close,revised}){
 const sections=['소비와 발전량', '설비와 비용']
 if(revised)sections.push('2040년 별도 시험')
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
   {page===2?<HourlyDetail/>:<DemandDetail pricing={page===1}/>}
  </div>
 </dialog>
}
