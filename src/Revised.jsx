import React from 'react'
import {data} from 'deck-input'
import {Count,num} from './Motion.jsx'
import {Listing} from './Demand.jsx'

const {sales,renew,previousSales,currentSales,cells,rows,cpi,wage}=data.demand
const first=rows[0]
const {example}=data

export function Sales(){
 return <div className="bSplit salesSplit">
  <div className="chart" role="img" aria-label={`2015~2025년 판매전력량. 2020년 ${num(previousSales,3)}에서 2025년 ${num(currentSales,3)} TWh로 증가`} dangerouslySetInnerHTML={{__html:data.charts.history}}/>
  <div className="bStory">
   <small>2020년부터 2025년까지</small>
   <h2>{num(previousSales,1)} → {num(currentSales,1)} TWh</h2>
   <hr/>
   <small>해마다 늘어난 소비량</small>
   <strong>+<Count value={sales} digits={3}/> <em>TWh</em></strong>
   <p>앞으로도 해마다 같은 양만큼 소비가 늘어난다고 가정합니다.</p>
  </div>
 </div>
}

export function CompareGrowth({inspect}){
 const cell=cells.growth
 return <div className="bSplit growthSplit">
  <div className="cell">
   <div className="labFile"><b>In [{cell.number}]</b> demand.ipynb <span>Python 3</span></div>
   <Listing source={cell.source}/>
   <pre className="cellOut" aria-label="실행 결과">{cell.output}</pre>
  </div>
  <div className="bStory">
   <small>5년간의 변화량 ÷ 5년</small>
   {[[sales,'전력소비','orange'],[renew,'재생발전','accent']].map(([value,label,color])=>
    <div key={label} className={'bMeasure '+color}>
     <div>{label}<b>+<Count value={value} digits={3}/> TWh/년</b></div>
     <div className="bTrack"><div style={{width:value/sales*100+'%'}}/></div>
    </div>)}
   <button className="inspect" onClick={()=>inspect(0)}>전체 코드와 실행 결과　C</button>
  </div>
 </div>
}

export function Targets({inspect}){
 return <div className="bSplit targetSplit">
  <div className="bStory">
   <small>2100년까지 75년간 매년 늘릴 발전량</small>
   <h2>375.06 ÷ 75 + {num(sales,3)}</h2>
   <strong>+<Count value={first.step} digits={3}/> <em>TWh/년</em></strong>
   <p>기존 화석발전량을 75년에 나눠 대체하고,<br/>매년 늘어나는 소비도 채워야 합니다.</p>
   <button className="inspect" onClick={()=>inspect(0)}>목표별 계산 보기　C</button>
  </div>
  <div className="targetBars">
   <small>가상 목표별 재생발전량 증가 속도</small>
   {[{target:0,step:renew},...rows].map(({target,step})=>
    <div key={target} className={'bMeasure '+(target?'accent':'')}>
     <div>{target?target+'년 목표':'현재 추세'}<b>+{num(step,3)} TWh/년</b></div>
     <div className="bTrack"><div style={{width:step/first.step*100+'%'}}/></div>
    </div>)}
  </div>
 </div>
}

export function Costs({inspect}){
 return <div className="bCosts">
  <div className="bCostIntro">2100년 목표라면 매년 재생발전량을 <b>13.030 TWh</b> 늘리기 위해 설비를 <b>{num(first.new_GW,2)} GW</b>씩 더 짓습니다.</div>
  <table aria-label="목표별 설비 순증과 누적 비용">
   <thead><tr><th scope="col">목표 연도</th><th scope="col">연간 설비 순증</th><th scope="col">2024년 가격 합계</th><th scope="col">지출 연도별 명목 합계</th></tr></thead>
   <tbody>{rows.map(r=><tr key={r.target}><th scope="row">{r.target}년</th>
    <td>{num(r.new_GW,2)} GW</td><td className="accent">{num(r.real,1)}조 원</td><td>{num(r.nominal,1)}조 원</td></tr>)}</tbody>
  </table>
  <footer><p>발전·저장·송전 설비의 신설, 교체, 운영과 임대 비용을 더했습니다.<br/>
   명목액은 임금 연 {num(wage,2)}%, 물가 연 {num(cpi,2)}% 상승을 목표 연도까지 가정한 값입니다.</p>
   <button className="inspect" onClick={()=>inspect(1)}>비용 계산 보기　C</button></footer>
 </div>
}

function WeekPlot(){
 const {week,startHour}=example
 const dx=960/week.length
 const max=Math.ceil(Math.max(...week)/20)*20
 return <figure>
  <figcaption>전력이 가장 많이 부족했던 연속 7일 <span>부족 전력 · GW</span></figcaption>
  <svg viewBox="0 0 1050 390" role="img" aria-label={`2040년 시험에서 부족량이 가장 컸던 일주일. 시간당 최대 부족 전력 ${num(Math.max(...week),1)} GW`}>
   {[0,.25,.5,.75,1].map(f=><g key={f}>
    <line x1="64" x2="1024" y1={330-f*286} y2={330-f*286} stroke="var(--line)" strokeWidth="2"/>
    <text x="45" y={339-f*286} textAnchor="end">{f*max}</text>
   </g>)}
   {week.map((v,i)=><rect key={i} x={64+i*dx} width={dx-.6} y={330-286*v/max} height={286*v/max} fill="var(--sun)"/>)}
   {week.map((v,i)=>(startHour+i)%24===0&&<g key={i}>
    <path d={`M${64+i*dx} 35v300`} stroke="var(--soft)" opacity=".6" strokeDasharray="5 6"/>
    <text x={64+i*dx} y="372" textAnchor="middle">0시</text>
   </g>)}
  </svg>
 </figure>
}

export function Hourly(){
 return <div className="bHourly">
  <p>연 {example.caps.join('·')} GW 한도에서는 탐색 범위 내 미달. <b>한도를 풀고 국비를 연 {num(example.extraBudget,1)}조 원 늘리면 연간 목표를 충족합니다.</b></p>
  <div className="bSplit">
   <WeekPlot/>
   <div className="bStory">
    <small>저장장치와 양수로도 부족한 시간</small>
    <strong className="orange"><Count value={example.hours}/> <em>/ 8,760시간</em></strong>
    <p>예비력 4.5 GW까지 확보하려면<br/>부족한 시간은 <b>{num(example.reserve)}시간</b>으로 늘어납니다.</p>
   </div>
  </div>
  <footer>2040년 균형안의 시간별 부분검증 결과입니다. 송전 제약과 필수 가동 조건은 검증하지 않았습니다.</footer>
 </div>
}

export function Answer({showAnnualCost=false}){
 const averageNominalCost=Math.floor(first.nominal/(first.target-2025))
 return <div className="bAnswer">
  <div className="answerLead">
   <small>현재 추세를 유지하면</small>
   <h2>늘어나는 소비를 따라잡지 못해<br/><span>전량 대체에 도달하지 못합니다.</span></h2>
  </div>
  <div className="answerRatio">
   <small>2100년까지 대체하려면</small>
   <strong><Count value={first.step/renew} digits={1}/><em>배</em></strong>
   <p>지금보다 빠른 재생발전량 증가 속도</p>
   {showAnnualCost&&<div className="answerBudget">
    <small>연평균 명목 투자비</small>
    <b><Count value={averageNominalCost} suffix="조 원"/></b>
   </div>}
  </div>
  <footer>실제 폐쇄 시점을 정하려면 밤에도 저장한 전기를 공급할 수 있는지,<br/>송전망과 예비력이 충분한지, 계속 가동해야 할 발전소가 있는지 확인해야 합니다.</footer>
 </div>
}
