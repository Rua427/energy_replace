import React,{useRef} from 'react'
import {data} from 'deck-input'
import {Count,eokMan,num,useSlideCount} from './Motion.jsx'
import './demand.css'

const {cells,rows,sales,renew,cpi,wage}=data.demand
export const demandTitles=[
 '재생발전이 전력소비 증가를 따라가지 못한다',
 '소비와 재생발전의 증가량을 어떻게 구했을까?',
 '목표 연도까지 매년 얼마나 늘려야 할까?',
 '발전소를 짓고 운영하는 데 얼마나 들까?',
 '인건비에는 임금, 나머지 비용에는 물가를 적용한다',
 '그래서 최종 비용은?',
 '2300년 비용, 연봉 10억으로 모으면?',
 '화석발전 100% 대체, 더 빠른 증설과 전환 비용'
]
export const demandLabels=['연간 증가 추세','소비량 분석','목표별 증설 속도','2024년 가격','명목비용 계산','최종 비용','비용 체감 비교','최종 결론']
export const demandSources=[
 '2020–2025년 증가량을 2300년까지 적용','지역에너지통계연보 · 한국전력 · OWID',
 '2026년부터 균등 증설','에너지경제연구원 · 제11차 전력수급기본계획',
 '2020–2025년 국가지표체계','2026년부터 목표 연도까지 · 명목 누계',
 '2300년 기준 · 연봉 10억 원 · 지구 나이 45.4억 년',
 '화석발전 100% 대체 시나리오 요약'
]
const names={setup:'소비량과 발전량 불러오기',growth:'연평균 증가량',timing:'두 추세 비교',pace:'목표 연도별 필요 발전량',
 params:'설비와 연도별 원가',cost:'2024년 가격 합계',nominal:'인건비와 물가를 적용한 명목 합계',summary:'목표 검산과 비용표 저장'}

function GrowthChart({inspect}){
 return <div className="growthLayout">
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
}

export function Listing({source}){
 return <pre><code>{source.trim().split(/("[^"]*"|\b(?:for|in|print|sum|annual_cost|price_schedule|from|import|def|return|assert|read_csv|query|set_index|concat)\b|\b\d+(?:\.\d+)?\b)/g).map((s,i)=><span key={i} style={{color:i%2===0?'inherit':s.startsWith('"')?'var(--mint)':/^\d/.test(s)?'var(--sun)':'#9bc9ff'}}>{s}</span>)}</code></pre>
}

function PythonCell({id,inspect,page=0,children}){
 const {source,number,output}=cells[id]
 const prior={growth:'setup',pace:'timing',cost:'params'}[id]
 const prefix=prior?cells[prior].source:[data.codes.indices,data.codes.factors].join('\n')
 const split=id==='cost'
 const result=<>
  <div className="labFile"><b>In [{number}]</b> demand.ipynb <span>Python 3</span></div>
  <Listing source={source}/>
  <pre className="cellOut" aria-label="실행 결과">{output}</pre>
 </>
 return <div className={'lab lab-'+id}>
  <div className="cell">
   <div className="labFile"><b>{prior?'In ['+cells[prior].number+']':'Python'}</b>
    {prior?'demand.ipynb':'nominal.py 발췌'}
    <span>{{growth:'판매량·발전량 불러오기',pace:'연도별 증가량 비교',cost:'설비 용량과 연간 비용',nominal:'물가·임금 지수 계산'}[id]}</span>
   </div>
   <Listing source={prefix}/>
   {!split&&result}
  </div>
  <div className="labStory">
   {split&&<div className="cell">{result}</div>}
   {children}
   <button className="inspect" onClick={()=>inspect(page)}>전체 코드와 실행 결과　C</button>
  </div>
 </div>
}

function Growth({inspect}){
 return <PythonCell id="growth" inspect={inspect}>
 <small>한국의 연간 전력소비량</small>
 <h2><Count value={data.demand.previousSales} digits={3}/> → <Count value={data.demand.currentSales} digits={3}/> <em>TWh</em></h2>
 <p>2025년과 2020년 소비량의 차이를 5년으로 나눴습니다.</p>
 <strong>+<Count value={sales} digits={3}/> <em>TWh/년</em></strong>
 </PythonCell>
}

function Pace({inspect}){
 return <PythonCell id="pace" inspect={inspect}>
 <small>2100년까지 75년 동안</small>
 <h2>375.06 ÷ 75 + {num(sales,3)}</h2>
 <strong>+<Count value={rows[0].step} digits={3}/> <em>TWh/년</em></strong>
 <p>2025년 화석발전량과 그 뒤 늘어난 소비량을 채우려면 기존 속도의 <b><Count value={rows[0].step/renew} digits={2} suffix="배"/></b>가 필요합니다.</p>
 </PythonCell>
}

function Cost({inspect}){
 return <PythonCell id="cost" inspect={inspect} page={1}>
 <small>2100년 목표의 연간 순증 설비</small>
 <strong><Count value={rows[0].new_GW} digits={2}/> <em>GW</em></strong>
 <p>태양광과 육상풍력의 이용률을 적용해 필요한 설비 용량을 구했습니다.</p>
 <p>발전설비는 <b><Count value={20}/>년</b>, 저장장치는 <b><Count value={15}/>년</b>, 송전망은 <b><Count value={40}/>년</b>마다 교체합니다.</p>
 </PythonCell>
}

function Nominal({inspect}){
 return <PythonCell id="nominal" inspect={inspect} page={1}>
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

const landPaths=x=><g transform={`translate(${x} 0)`}>
 <path d="M26 118c18-16 42-14 54-2 10 10 4 28-8 36-10 8-8 22 4 30 14 10 10 34-4 46-12 10-28 2-34-14-6-16-20-26-26-44-4-18 2-38 14-52z" fill="#93f0ce"/>
 <path d="M136 100c22-14 54-10 76 6 18 12 34 6 44 20 8 12 2 30-16 36-18 6-22 18-32 32-8 12-22 14-30 4-10-12-4-28-14-38-12-12-34-10-40-26-4-12 2-26 12-34z" fill="#b3fae0"/>
 <path d="M158 196c18-8 36 4 42 22 6 18-6 42-22 48-16 6-30-8-32-28-2-18 0-36 12-42z" fill="#7ad8c5"/>
 <path d="M254 206c14-10 32-4 38 10 6 14-4 30-18 32-16 2-30-12-28-26 0-6 2-12 8-16z" fill="#93f0ce"/>
 <path d="M68 78c16-4 36-2 52 4-10 8-28 10-44 8-8-2-12-8-8-12z" fill="#fbfcf2" opacity=".82"/>
 <path d="M204 274c24-4 50-2 68 4-14 8-42 10-64 6-8-2-10-8-4-10z" fill="#fbfcf2" opacity=".76"/>
</g>

const cloudPaths=x=><g transform={`translate(${x} 0)`} fill="#fbfcf2" opacity=".46">
 <rect x="18" y="128" width="66" height="12" rx="6"/>
 <rect x="122" y="162" width="84" height="14" rx="7"/>
 <rect x="234" y="114" width="58" height="11" rx="5.5"/>
 <rect x="76" y="226" width="76" height="13" rx="6.5"/>
 <rect x="206" y="242" width="64" height="11" rx="5.5"/>
</g>

function EarthGraphic(){
 return <svg className="earthSvg" viewBox="0 0 360 360" role="img" aria-label="천천히 회전하며 궤도를 도는 파스텔톤 지구 일러스트">
  <defs>
   <radialGradient id="earthAuraGrad" cx="50%" cy="50%" r="50%">
    <stop offset="56%" stopColor="#a6f7dc" stopOpacity=".34"/>
    <stop offset="82%" stopColor="#b3fae0" stopOpacity=".11"/>
    <stop offset="100%" stopColor="#082933" stopOpacity="0"/>
   </radialGradient>
   <radialGradient id="earthOceanGrad" cx="38%" cy="32%" r="72%">
    <stop offset="0%" stopColor="#8be0ec"/>
    <stop offset="56%" stopColor="#57b5c8"/>
    <stop offset="100%" stopColor="#2f788c"/>
   </radialGradient>
   <radialGradient id="earthShadowGrad" cx="30%" cy="28%" r="76%">
    <stop offset="52%" stopColor="#062834" stopOpacity="0"/>
    <stop offset="84%" stopColor="#062834" stopOpacity=".24"/>
    <stop offset="100%" stopColor="#041c25" stopOpacity=".46"/>
   </radialGradient>
   <linearGradient id="earthRimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stopColor="#fcf3b6" stopOpacity=".75"/>
    <stop offset="38%" stopColor="#a6f7dc" stopOpacity=".42"/>
    <stop offset="78%" stopColor="#a6f7dc" stopOpacity="0"/>
   </linearGradient>
   <clipPath id="earthGlobeClip"><circle cx="180" cy="180" r="102"/></clipPath>
  </defs>
  <g className="earthStars">
   <circle className="earthStar s1" cx="46" cy="64" r="2.6" fill="#fcf3b6"/>
   <circle className="earthStar s2" cx="312" cy="76" r="2.2" fill="#a6f7dc"/>
   <circle className="earthStar s3" cx="62" cy="286" r="2.1" fill="#fbfcf2"/>
   <circle className="earthStar s4" cx="306" cy="272" r="2.8" fill="#ffc8a3"/>
   <circle className="earthStar s5" cx="184" cy="30" r="1.9" fill="#fbfcf2"/>
   <circle className="earthStar s2" cx="272" cy="40" r="1.6" fill="#fcf3b6"/>
   <circle className="earthStar s3" cx="32" cy="188" r="1.7" fill="#a6f7dc"/>
  </g>
  <g transform="rotate(-22 180 180)">
   <path d="M36 180A144 42 0 0 1 324 180" fill="none" stroke="#a6f7dc" strokeOpacity=".28" strokeWidth="2" strokeDasharray="5 7"/>
  </g>
  <circle cx="180" cy="180" r="134" fill="none" stroke="#62939d" strokeOpacity=".48" strokeWidth="1.5" strokeDasharray="4 8"/>
  <g className="earthFloat">
   <circle className="earthAura" cx="180" cy="180" r="126" fill="url(#earthAuraGrad)"/>
   <g clipPath="url(#earthGlobeClip)">
    <circle cx="180" cy="180" r="102" fill="url(#earthOceanGrad)"/>
    <g stroke="#fbfcf2" strokeOpacity=".18" strokeWidth="1" fill="none">
     <line x1="74" y1="130" x2="286" y2="130"/><line x1="74" y1="180" x2="286" y2="180"/><line x1="74" y1="230" x2="286" y2="230"/>
     <ellipse cx="180" cy="180" rx="52" ry="102"/>
    </g>
    <g className="earthSpin">{landPaths(0)}{landPaths(320)}</g>
    <g className="earthClouds">{cloudPaths(0)}{cloudPaths(320)}</g>
    <circle cx="180" cy="180" r="102" fill="url(#earthShadowGrad)"/>
    <circle cx="180" cy="180" r="99.5" fill="none" stroke="url(#earthRimGrad)" strokeWidth="5"/>
   </g>
   <circle cx="180" cy="180" r="102" fill="none" stroke="#a6f7dc" strokeOpacity=".55" strokeWidth="1.8"/>
  </g>
  <g transform="rotate(-22 180 180)">
   <path d="M36 180A144 42 0 0 0 324 180" fill="none" stroke="#a6f7dc" strokeOpacity=".58" strokeWidth="2.2"/>
  </g>
  <g className="earthOrbit">
   <circle cx="180" cy="46" r="7.5" fill="#ffc8a3"/>
   <circle cx="180" cy="46" r="13" fill="#ffc8a3" fillOpacity=".24"/>
   <circle cx="180" cy="314" r="4.5" fill="#a6f7dc"/>
  </g>
 </svg>
}

function EarthCompare({active,step,revealStep}){
 const row2300=rows.find(r=>r.target===2300)??rows[2]
 const cost2300=Math.floor(row2300.nominal)
 const yearsEok=cost2300/100000
 const yearsMan=Math.round(cost2300/10)
 const periodRef=useRef(null)
 const earthRef=useRef(null)
 useSlideCount(periodRef,active&&step>=2,false,1250)
 useSlideCount(earthRef,active&&step>=3,false,1100)
 const s1=active&&step>=1
 const s2=active&&step>=2
 const s3=active&&step>=3
 return <div className={'earthCompare'+(step<3?' clickable':'')} onClick={()=>{if(step<3)revealStep()}}>
  <article className={'salaryCard earthReveal'+(s1?' revealed':'')} aria-hidden={!s1}>
   <div className="salaryHead">
    <small>2300년 기준 · 5,079경 4,188조원</small>
    <strong>연봉 10억 원</strong>
   </div>
   <div ref={periodRef} className={'salaryPeriod earthReveal'+(s2?' revealed':'')} aria-hidden={!s2}>
    <small>필요한 기간</small>
    <strong><Count value={yearsEok} digits={1} suffix="억 년"/></strong>
    <p>약 {eokMan(yearsMan)} 년</p>
   </div>
  </article>
  <span className={'compareSign earthReveal'+(s3?' revealed':'')} aria-hidden={!s3} aria-label="보다 크다">&gt;</span>
  <article ref={earthRef} className={'earthVisual earthReveal'+(s3?' revealed':'')} aria-hidden={!s3}>
   <figure className="earthMedia"><EarthGraphic/></figure>
   <div className="earthAge">
    <small>지구 나이</small>
    <strong><Count value={45.4} digits={1} suffix="억 년"/></strong>
    <p>약 45억 4,000만 년</p>
   </div>
  </article>
 </div>
}

function FinalConclusion(){
 const m=data.metrics
 const ratios=rows.map(r=>r.step/renew)
 const minRatio=Math.min(...ratios),maxRatio=Math.max(...ratios)
 const minStep=Math.min(...rows.map(r=>r.step)),maxStep=Math.max(...rows.map(r=>r.step))
 return <div className="conclusionWrap">
  <div className="conclusionLead">
   <article className="conclusionCard problem">
    <small className="conclusionTag orange">전환 이유 · 온실가스의 핵심 배출원</small>
    <h2>화석연료 발전은 탄소배출의 핵심 원인</h2>
    <div className="conclusionRow"><span>전환 부문 온실가스 (2024 · 2025)</span><b className="orange"><Count value={31.6} digits={1} suffix="%"/> · <Count value={m.ghg_mt} digits={2}/>백만 톤</b></div>
    <div className="conclusionRow"><span>화석연료 발전량 (2025)</span><b className="orange"><Count value={m.fossil_share} digits={1} suffix="%"/> · <Count value={m.fossil_TWh} digits={2}/> TWh</b></div>
   </article>
   <article className="conclusionCard solution">
    <small className="conclusionTag accent">100% 대체 조건 · 더 빠른 증설 필수</small>
    <h2>재생에너지 발전량을 훨씬 더 많이 증설해야 함</h2>
    <div className="conclusionRow"><span>현재 연간 증가 (소비 · 재생)</span><b>+<Count value={sales} digits={3}/> · +<Count value={renew} digits={3}/> TWh</b></div>
    <div className="conclusionRow"><span>필요 연간 증설 (현재 대비)</span><b>+<Count value={minStep} digits={2}/>~<Count value={maxStep} digits={2}/> TWh (<Count value={minRatio} digits={1}/>~<Count value={maxRatio} digits={1}/>배)</b></div>
   </article>
  </div>
  <section className="conclusionCosts" aria-label="목표 연도별 100% 대체 필요 비용">
   <div className="conclusionCostHead">
    <span>2100 · 2200 · 2300년 화석발전 100% 대체 필요 비용</span>
    <small>2026년부터 목표 연도까지 누적 명목 총비용 · 2024년 가격 병기</small>
   </div>
   <ol className="conclusionGrid">
    {rows.map((r,idx)=><li key={r.target} className={`conclusionTier cTier${idx}`}>
     <div className="conclusionTierHead">
      <span>{r.target}년 목표</span>
      <em className="conclusionBadge">증설 <Count value={r.step/renew} digits={2} suffix="배"/></em>
     </div>
     <strong className="conclusionCostValue"><Count value={Math.floor(r.nominal)} mode="money" suffix="조원"/></strong>
     <div className="conclusionMeta"><span>연간 재생 증설</span><b>+<Count value={r.step} digits={3}/> TWh ({num(r.new_GW,2)} GW)</b></div>
     <div className="conclusionMeta"><span>2024년 가격 기준</span><b><Count value={r.real} digits={1} suffix="조원"/></b></div>
    </li>)}
   </ol>
  </section>
 </div>
}

export const demandViews=[GrowthChart,Growth,Pace,Cost,Nominal,FinalCost,EarthCompare,FinalConclusion]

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
 {pricing&&<details><summary>nominal.py · CSV 입력과 연도별 지수</summary><Listing source={data.codes.indices+'\n\n'+data.codes.factors}/></details>}
 {ids.map(key=>{const c=cells[key];return <details key={key} open={['growth','timing','nominal','pace'].includes(key)}>
 <summary>In [{c.number}]　{names[key]}</summary><pre><code>{c.source}</code></pre>{c.output&&<pre className="accent">{c.output}</pre>}</details>})}
 </>
}
