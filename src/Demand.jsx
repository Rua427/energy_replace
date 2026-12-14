import React,{useRef} from 'react'
import {data} from 'deck-input'
import {Count,num,useSlideCount} from './Motion.jsx'
import './demand.css'

const {cells,rows,sales,renew,gap,cpi,wage}=data.demand
export const demandTitles=[
 '재생발전이 전력소비 증가를 따라가지 못한다',
 '소비와 재생발전의 증가량을 어떻게 구했을까?',
 '목표 연도까지 매년 얼마나 늘려야 할까?',
 '발전소를 짓고 운영하는 데 얼마나 들까?',
 '인건비에는 임금, 나머지 비용에는 물가를 적용한다',
 '그래서 최종 비용은?'
]
export const demandLabels=['연간 증가 추세','소비량 분석','목표별 증설 속도','2024년 가격','명목비용 계산','최종 비용']
export const demandSources=[
 '2020–2025년 증가량을 2300년까지 적용','지역에너지통계연보 · 한국전력 · OWID',
 '2026년부터 균등 증설','에너지경제연구원 · 제11차 전력수급기본계획',
 '2020–2025년 국가지표체계','2026년부터 목표 연도까지 · 명목 누계'
]
const names={setup:'소비량과 발전량 불러오기',growth:'연평균 증가량',timing:'두 추세 비교',pace:'목표 연도별 필요 발전량',
 params:'설비와 연도별 원가',cost:'2024년 가격 합계',nominal:'인건비와 물가를 적용한 명목 합계',summary:'목표 검산과 비용표 저장'}

function GrowthChart({inspect}){
 return <>
 <div className="growthLayout">
  <div className="chart growthChart" role="img" aria-label="2025년 대비 전력소비와 재생발전 증가량. 2050~2300년 그래프에서 소비 증가선이 항상 재생발전 증가선보다 위에 있어 만나지 않습니다."
   dangerouslySetInnerHTML={{__html:data.charts.growth}}/>
  <div className="growthResult">
   <small>2020~2025년 연평균 증가량</small>
   <p>전력소비 <b className="orange">+<Count value={sales} digits={3}/> TWh/년</b></p>
   <p>재생발전 <b className="accent">+<Count value={renew} digits={3}/> TWh/년</b></p>
   <h2>연간 전량 대체 미도달</h2>
   <p>두 증가선의 차이가 매년 <b><Count value={sales-renew} digits={3}/> TWh</b>씩 커집니다.</p>
   <button className="inspect" onClick={()=>inspect(0)}>주피터 계산 보기　C</button>
  </div>
 </div>
 <div className="bottom">2025년 대비 증가량을 2050년부터 표시했습니다. 같은 추세를 유지하면 2102년에 화석발전으로 채워야 할 전력은 {num(gap,1)} TWh입니다.</div>
 </>
}

function PythonCell({id,inspect,page=0,children,foot}){
 const {source,number,output}=cells[id]
 return <>
  <div className="lab">
   <div className="cell">
    <div className="labFile"><b>In [{number}]</b> demand.ipynb <span>Python 3</span></div>
    <pre><code>{source.split(/("[^"]*"|\b(?:for|in|print|sum|annual_cost|price_schedule)\b|\b\d+(?:\.\d+)?\b)/g).map((s,i)=><span key={i} style={{color:i%2===0?'inherit':s.startsWith('"')?'var(--mint)':/^\d/.test(s)?'var(--sun)':'#9bc9ff'}}>{s}</span>)}</code></pre>
    <pre className="cellOut" aria-label="실행 결과">{output}</pre>
   </div>
   <div className="labStory">{children}
    <button className="inspect" onClick={()=>inspect(page)}>전체 코드와 실행 결과　C</button>
   </div>
  </div>
  <div className="bottom">{foot}</div>
 </>
}

function Growth({inspect}){
 return <PythonCell id="growth" inspect={inspect} foot="소비는 지역에너지통계연보와 한국전력통계의 판매전력량, 재생발전은 OWID의 한국 발전량입니다.">
 <small>한국의 연간 전력소비량</small>
 <h2><Count value={data.demand.previousSales} digits={3}/> → <Count value={data.demand.currentSales} digits={3}/> <em>TWh</em></h2>
 <p>2025년과 2020년 소비량의 차이를 5년으로 나눴습니다.</p>
 <strong>+<Count value={sales} digits={3}/> <em>TWh/년</em></strong>
 </PythonCell>
}

function Pace({inspect}){
 return <PythonCell id="pace" inspect={inspect} foot="출력의 첫 수치는 목표 연도에 2025년보다 더 필요한 연간 재생발전량입니다. 이를 목표까지 남은 연수로 나눕니다.">
 <small>2100년까지 75년 동안</small>
 <h2>375.06 ÷ 75 + {num(sales,3)}</h2>
 <strong>+<Count value={rows[0].step} digits={3}/> <em>TWh/년</em></strong>
 <p>2025년 화석발전량과 그 뒤 늘어난 소비량을 채우려면 기존 속도의 <b><Count value={rows[0].step/renew} digits={2} suffix="배"/></b>가 필요합니다.</p>
 </PythonCell>
}

function Cost({inspect}){
 return <PythonCell id="cost" inspect={inspect} page={1} foot="비용 범위는 2026년 이후 추가 설비의 신설·교체·운영·임대입니다. 화석발전소 철거비와 연료비 절감은 계산 범위 밖입니다.">
 <small>2100년 목표의 연간 순증 설비</small>
 <strong><Count value={rows[0].new_GW} digits={2}/> <em>GW</em></strong>
 <p>태양광과 육상풍력의 이용률을 적용해 필요한 설비 용량을 구했습니다.</p>
 <p>발전설비는 <b><Count value={20}/>년</b>, 저장장치는 <b><Count value={15}/>년</b>, 송전망은 <b><Count value={40}/>년</b>마다 교체합니다.</p>
 </PythonCell>
}

function Nominal({inspect}){
 return <PythonCell id="nominal" inspect={inspect} page={1} foot="2024년에서 2025년까지는 실제 지수를 적용했습니다. 이후에는 2020~2025년 연평균 상승률을 유지하는 가정입니다.">
 <small>2020~2025년 연평균 상승률</small>
 <h2 className="accent">임금 +<Count value={wage} digits={2} suffix="%"/></h2>
 <h2 className="orange">물가 +<Count value={cpi} digits={2} suffix="%"/></h2>
 <p>직접 노무비와 안전관리비 등 인건비를 원가에서 분리합니다. 각 비용을 지출 연도의 가격으로 바꾼 뒤 더합니다.</p>
 </PythonCell>
}

function CostTable({breakdown=false}){
 return <table><thead><tr>
 <th scope="col">목표</th>
 {!breakdown&&<th scope="col">매년 늘릴 재생발전량</th>}
 <th scope="col">2024년 가격</th>
 {breakdown&&<><th scope="col">물가 상승분</th><th scope="col">임금 상승분</th></>}
 <th scope="col">명목 합계</th>
 </tr></thead>
 <tbody>{rows.map(r=><tr key={r.target}><th scope="row">{r.target}년</th>
 {!breakdown&&<td>+{num(r.step,3)} TWh</td>}
 <td>{num(r.real,1)}</td>
 {breakdown&&<><td>{num(r.inflation,1)}</td><td>{num(r.wage_growth,1)}</td></>}
 <td className="accent">{num(r.nominal,1)}</td></tr>)}</tbody></table>
}

const finalTails=['...','...?','?????']
const finalDurations=[1100,1250,1450]

function FinalCostLine({year,value,tail,visible,index}){
 const lineRef=useRef(null)
 useSlideCount(lineRef,visible,false,finalDurations[index])
 return <li ref={lineRef} className={'finalCostRow tier'+index+(visible?' revealed':'')} aria-hidden={!visible}>
  <span className="finalYear">{year}년에는</span>
  <strong className="finalAmount"><Count value={value} mode="money" suffix="조원"/><span className="finalTail">{tail}</span></strong>
 </li>
}

function FinalCost({active,step,revealStep}){
 return <ol className={'finalCosts'+(step<rows.length?' clickable':'')} onClick={()=>{if(step<rows.length)revealStep()}}>
  {rows.map((r,idx)=><FinalCostLine key={r.target} year={r.target} value={Math.floor(r.nominal)} tail={finalTails[idx]} visible={active&&step>idx} index={idx}/>)}
 </ol>
}

export const demandViews=[GrowthChart,Growth,Pace,Cost,Nominal,FinalCost]

export function DemandDetail({pricing}){
 const ids=pricing?['params','cost','nominal','summary']:['setup','growth','timing','pace']
 return <>
 <h3>{pricing?'발전설비 원가와 명목 지출':'소비 증가량과 대체 시점'}</h3>
 {pricing?<>
  <p>에너지경제연구원 조사 단가와 설비 수명을 적용했습니다. 연간 설치 상한은 없으며 2026년부터 목표 연도까지 같은 용량을 매년 추가합니다. 저장장치와 송전망의 신설·교체·운영비도 포함합니다.</p>
  <p>2020~2025년 소비자물가지수는 연 {num(cpi,2)}%, 월평균 명목임금은 연 {num(wage,2)}% 상승했습니다. 추정한 인건비에 임금 지수를 적용하고 나머지 비용에 소비자물가지수를 적용합니다.</p>
  <div className="scrollTable"><CostTable breakdown/></div>
  <p>비용 단위는 조 원입니다. 2100년 목표의 2024년 가격 합계에 추정 인건비 {num(rows[0].labor_2024,1)}조 원이 포함됩니다. 명목 합계는 지출 연도의 가격으로 바꾼 뒤 더한 값입니다.</p>
 </>:<>
  <p>한국의 전력소비 지표로 판매전력량을 사용했습니다. 2020년은 지역에너지통계연보, 2025년은 <a href="https://www.kepco.co.kr/home/customer/library/electricity-statistics/kepco-stats/boardList.do" target="_blank" rel="noreferrer">한국전력통계</a>입니다. 화석 및 재생 발전량은 <a href="https://github.com/owid/energy-data" target="_blank" rel="noreferrer">OWID</a>의 한국 자료입니다.</p>
  <p>2025년 화석발전량 375.06 TWh를 대체할 기준량으로 두고, 2025년 이후 소비량의 증가분을 TWh 그대로 더했습니다. 원전과 기존 재생발전량은 유지합니다.</p>
 </>}
 {ids.map(key=>{const c=cells[key];return <details key={key} open={['growth','timing','nominal','pace'].includes(key)}>
 <summary>In [{c.number}]　{names[key]}</summary><pre><code>{c.source}</code></pre>{c.output&&<pre className="accent">{c.output}</pre>}</details>})}
 </>
}
