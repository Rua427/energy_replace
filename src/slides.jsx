import React,{useRef} from 'react'
import {Count,money,num,useSlideCount} from './Motion.jsx'
import {data as d} from 'deck-input'
const {metrics:m,comparison:q}=d
const sorted=k=>[...d.zones].sort((a,b)=>b[k]-a[k])
const mint='#82f1c8',sun='#ffb17b',paper='#f6f7e9',blue='#83bafa'
export const titles=[
 '한국은 언제 화석발전을 멈출 수 있을까?',
 '왜 화석발전을 재생에너지로 바꿔야 할까?',
 '한국은 전기를 얼마나 쓸까?',
 '대체할 화석발전량은 얼마나 될까?',
 '전력 소비량 1위, 1인당으로 봐도 같을까?',
 '전기를 많이 쓰는 곳에서 많이 만들까?',
 '한·중·일의 발전 구성은 어떻게 다를까?',
 '재생발전량은 매년 얼마나 늘었을까?',
 '재생발전이 앞서도 화석발전은 남는다',
 '전량 대체 시 재생전력은 어디서 나올까?',
 '필요한 총 비용은 얼마일까?',
 '이 돈이면 뭘 살 수 있을까?',
 '연간 화석발전량을 모두 대체하려면',
 '풍력 비중을 높이면 대체 시점도 빨라질까?',
 '풍력 비중이 높아질수록 누적 비용은 늘어난다'
]
const labels=['한국의 전력 전환','전환 배경과 가정','전국 전력 소비','화석발전 실적','권역별 퀴즈','지역별 수급','국제 비교','발전량 증가 추세','발전 비중 비교','권역별 재생발전','누적 전환비용','비용 규모 비교','연간 기준 결론','풍력 비중과 대체 시점','풍력 비중과 누적 비용']
const source=['재생에너지 데이터 분석','2024 GIR  /  2025 OWID','2015–2024  /  KEEI · OWID','2025  /  OWID','2024  /  소비 잠정치','2024  /  지역에너지통계연보','2025  /  OWID','2015–2025  /  OWID','2025년 이후 추정  /  설치 상한 없음',m.full+'년 추정  /  2024년 시도별 실적 기준','2026–'+m.full+'  /  명목 지출 추정','커피 · 스마트폰 · 주식','2020–2025년 증가량 유지  /  총발전량 고정','추가 발전량 기준  /  OWID · 제11차 전력수급기본계획','2026–2102년  /  에너지경제연구원 · 국가지표체계']
function Bottom({children}){return <div className="bottom">{children}</div>}
function Chart({id,alt}){
 return <div className={'chart '+id+'Chart'} role="img" aria-label={alt} dangerouslySetInnerHTML={{__html:d.charts[id]}}/>
}
// === Cover illustration ===
function Wind({x,y,s,angle,fill}){
 return <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
  <path d="M-5 0L-15 680H15L5 0Z"/>
  <g transform={'rotate('+angle+')'}><g className="rotor">{[0,120,240].map(a=><path key={a} transform={'rotate('+a+')'} d="M-4 -10L-14 -55Q-18 -80 1 -318Q6 -332 6 -296L6 -10Z"/>)}</g></g><circle r="15"/>
 </g>
}
function Cover(){
 return <svg className="cover" aria-hidden="true" viewBox="0 0 1920 1080">
  <defs><linearGradient id="sun" x2="0" y2="1"><stop stopColor="#f9ef99"/><stop offset="1" stopColor="#ffa376"/></linearGradient></defs>
  <circle cx="1480" cy="591" r="333" fill="url(#sun)"/>
  <Wind x={1125} y={695} s={.55} angle={40} fill="#79b5ac"/><Wind x={1810} y={696} s={.59} angle={23} fill="#79b5ac"/><Wind x={1520} y={451} s={1.08} angle={12} fill="#325866"/>
  {Array.from({length:36},(_,i)=><path key={i} d={`M-10 ${810+i*10}Q380 ${740+i*16} 820 ${826+i*8} T1540 ${804+i*4} T1930 ${715+i*10}V1200H-10Z`} fill="#082933" stroke="#62e3c1" strokeOpacity=".56" strokeWidth="2"/>)}
 </svg>
}
function Framing(){
 return <><div className="row framing">
  <article className="framingCard problem">
   <small className="framingTag orange">전환 배경</small>
   <h2>화석연료 발전은 온실가스의 주요 배출원</h2>
   <strong className="orange"><Count value={31.6} digits={1} suffix="%"/><em> 전환 부문 비중</em></strong>
   <div className="framingRow"><span>전력 생산 온실가스 배출량 (2025년)</span><b className="orange"><Count value={m.ghg_mt} digits={2}/>백만 톤</b></div>
   <div className="framingRow"><span>총발전량 중 화석발전 비중</span><b className="orange"><Count value={m.fossil_share} digits={1} suffix="%"/> · <Count value={m.fossil_TWh} digits={2}/> TWh</b></div>
  </article>
  <span className="framingArrow" aria-hidden="true">→</span>
  <article className="framingCard solution">
   <small className="framingTag accent">분석 가정</small>
   <h2>화석발전량을 재생에너지로 모두 대체</h2>
   <strong><Count value={100} digits={0} suffix="%"/><em> 화석발전량 대체</em></strong>
   <div className="framingRow"><span>대체 후 발전 비중 (원전 발전량 고정)</span><b>재생 <Count value={m.target_renew_pct} digits={1} suffix="%"/> · 원전 <Count value={m.nuclear_pct} digits={1} suffix="%"/></b></div>
   <div className="framingRow"><span>계산할 항목</span><b>연간 대체 시점 · 풍력 비중별 비용</b></div>
  </article>
 </div>
 <Bottom>전환 부문 배출 비중은 온실가스종합정보센터(2024년 잠정치, 부문별 1위), 전력 배출량과 발전 비중은 OWID(2025년) 기준입니다.</Bottom></>
}

// === Python and chart components ===
function Code({id,children}){
 const code=d.codes[id], size=Math.min(32,Math.floor(1190/Math.max(...code.split('\n').map(l=>l.length))))
 return <div className="codeBox"><div className="file"><b>Python</b>　prepare.py</div>
 <pre style={{fontSize:size}}><code>{code.split(/("[^"]*"|\b(?:for|in|and|from|import)\b|\b\d[\d_]*\b|\b\w+(?=\())/g).map((s,i)=>
 <span key={i} style={{color:i%2===0?paper:s.startsWith('"')?mint:/^\d/.test(s)?sun:blue}}>{s}</span>)}</code></pre>{children}</div>
}
function Rank({field,label}){
 const rows=sorted(field)
 return <div className="rank"><small>{label}</small>{rows.map((r,i)=><div key={r.zone} className={i===0?'top':''}><span>{i+1}　{r.zone}</span><b><Count value={r[field]}/></b></div>)}</div>
}

function Quiz({open,reveal}){
 return <>{!open&&<div className="question"><div><small>총 전력 소비량 1위</small><strong>경기권</strong></div><span>→</span><div><small>1인당 소비량 1위</small><strong>어느 권역?</strong></div><button onClick={reveal}>정답 공개　→</button></div>}
 <div className={'pair answer '+(open?'':'hidden')}><Code id="zones"><p>17개 시도 → 6개 권역</p></Code><div className="ranks"><Rank field="total" label="총소비량 (GWh)"/><Rank field="per" label="1인당 (kWh)"/></div></div></>
}

function History(){
 return <><div className="wide row"><div><small>2024년 전력 소비량 · 잠정</small><strong><Count value={549.8} digits={1}/></strong><h3>TWh</h3><p>2015년보다 <Count value={13.7} digits={1} suffix="%"/> 증가</p></div>
 <Chart id="history" alt="2015~2024년 전력 소비량은 483.7에서 549.8TWh로, 총발전량은 547.8에서 625.4TWh로 증가"/></div>
 <Bottom>단위는 TWh입니다. 집계 범위가 다르고 송배전 손실과 발전소 자체 소비도 있어 두 수치에 차이가 납니다.</Bottom></>
}
function Fuel(){
 return <><div className="pair compact"><div><small>2025년 총발전량의 <Count value={60} digits={1} suffix="%"/></small><strong className="orange"><Count value={375.06} digits={2}/><em> TWh</em></strong></div>
 <Chart id="fuel" alt="화석발전량 중 석탄 194.53, 가스 174.58, 석유 5.95TWh"/></div>
 <div className="strip"><span>총발전량　<b><Count value={624.66} digits={2}/> TWh</b></span><span>원전　<b><Count value={184.67} digits={2}/> TWh</b></span><span>재생　<b><Count value={64.93} digits={2}/> TWh</b></span></div>
 <Bottom>총발전량과 원전 발전량을 고정하면 재생발전량이 439.99 TWh에 이를 때 화석발전량은 0이 됩니다.</Bottom></>
}
function Region(){
 return <><Chart id="zones" alt={sorted('total').map(z=>z.zone+' 소비 '+num(z.total/1000,1)+' TWh, 재생발전 '+num(z.renew/1000,1)+' TWh, 소비 대비 '+num(z.ratio,1)+'%').join(', ')}/>
 <Bottom>전력은 경기권이 가장 많이 쓰고 재생에너지 발전량은 전라권이 가장 많습니다. 권역 간 전력 이동은 반영하지 않았습니다.</Bottom></>
}
function Countries(){
 return <><Chart id="countries" alt="재생·화석·원전 비중 순으로 한국 10.4·60.0·29.6%, 중국 37.0·58.3·4.6%, 일본 23.6·67.3·9.1%"/>
 <Bottom>각국의 총발전량에서 재생에너지가 차지하는 비중은 한국이 10.4%로 세 나라 중 가장 낮습니다.</Bottom></>
}
function Trend({inspect}){
 return <><div className="pair"><div><Code id="trend"><p>OUT = data/v2　·　한국 발전량만 추출</p></Code><button className="inspect" onClick={()=>inspect(1)}>전체 Python 코드 보기　C</button></div>
 <div><Chart id="trend" alt="한국 재생발전량은 2015년 15.2, 2020년 40.40, 2025년 64.93TWh"/><p className="formula">연평균 <b>+<Count value={m.TWh_per_year} digits={3}/> TWh</b></p></div></div>
 <Bottom>2020년 40.40 TWh에서 2025년 64.93 TWh로 늘었습니다. 이후에는 해마다 연평균 증가량만큼 늘어난다고 가정합니다.</Bottom></>
}
function Cross({inspect}){
 return <><div className="row crossing"><Chart id="cross" alt="총발전량 중 화석과 재생 비중이 2056~2057년 사이 약 35.2%에서 교차. 2102년 재생 70.4%, 화석 0%"/>
 <div><small>재생발전이 화석발전을 처음 앞서는 해</small><strong><Count value={m.first_above} mode="year"/><em>년</em></strong><p>재생 <Count value={m.renew_pct} digits={1} suffix="%"/>　화석 <Count value={m.fossil_pct} digits={1} suffix="%"/></p>
 <hr/><small>연간 화석발전량을 모두 대체하는 해</small><strong><Count value={m.full} mode="year"/><em>년</em></strong><p>재생 <Count value={70.4} digits={1} suffix="%"/>　원전 <Count value={29.6} digits={1} suffix="%"/></p></div></div>
 <Bottom><div className="yearCalc"><code>{d.codes.year}</code><span>375.06 ÷ 4.906을 올림하면 77년이 걸립니다.</span><button className="inspect" onClick={()=>inspect(7)}>기존안 Python</button></div></Bottom></>
}
function MapView(){
 return <><div className="row geo"><Chart id="map" alt="전국 재생발전량에서 6개 권역이 각각 차지하는 비중을 나타낸 지도입니다. 같은 수치를 오른쪽 표에서도 볼 수 있습니다."/>
 <table><caption>전국 재생발전량 439.99 TWh 중 권역별 몫</caption><thead><tr>{['권역','발전량 (TWh)','전국 비중','권역 내 1위 및 비중'].map(x=><th key={x}>{x}</th>)}</tr></thead>
 <tbody>{d.regional.map(r=><tr key={r.zone}><th scope="row">{r.zone}</th><td>{num(r.TWh,1)}</td><td className="accent"><Count value={r.share} digits={1} suffix="%"/></td><td>{r.top}　<Count value={r.top_pct} digits={1} suffix="%"/></td></tr>)}</tbody></table></div>
 <Bottom>추가 발전량은 태양광 91.2%, 풍력 8.8%로 나눠 2024년 전원별 지역 비중을 적용했습니다.　경계 KOSTAT 2018</Bottom></>
}
function BaseCost({inspect}){
 const {last:c,cpi,wage}=d.prices
 return <><div className="row baseCost"><div><small className="costDetail">매년 지불할 금액을 합한 명목비용</small>
 <div className="costHeadline">
  <strong className="costTotal"><Count value={c.cum_nominal} mode="money"/><em>조 원</em></strong>
  <div className="annualSpend costDetail"><small>연평균 명목 지출</small><b><Count value={d.prices.average} digits={1}/>조 원</b></div>
 </div>
 <Chart id="cost" alt={m.full+'년 명목 누계 '+money(c.cum_nominal)+'조 원과 2024년 가격 기준 누계 '+num(c.cum_total_2024)+'조 원 비교'}/></div>
 <div className="costDetail"><small>2020~2025년 연평균 상승률 유지 가정</small>
 <div className="rates">소비자물가 <b><Count value={cpi} digits={2}/>%</b>　명목임금 <b><Count value={wage} digits={2}/>%</b></div>
 <div className="amount">2024년 가격 기준<b><Count value={c.cum_total_2024} digits={1}/>조 원</b></div>
 <div className="amount">기타 비용의 물가 상승분<b>+<Count value={c.cum_price_extra} digits={1}/>조 원</b></div>
 <div className="amount">인건비의 임금 상승분<b>+<Count value={c.cum_wage_extra} digits={1}/>조 원</b></div>
 <p>총액에 포함된 추정 인건비<br/><b><Count value={c.cum_labor_2024} digits={1}/>조 원</b>에서 <b><Count value={c.cum_labor_paid} digits={1}/>조 원</b>으로 증가</p>
 <div className="costBtns"><button className="inspect" onClick={()=>inspect(2)}>비용 구성과 가정</button>
 <button className="inspect" onClick={()=>inspect(3)}>CSV와 Python 코드　C</button></div></div></div>
 <Bottom>연평균은 2026~{m.full}년 명목 총액을 {d.prices.years}년으로 나눈 값입니다. 연도별 지출은 설비 교체 일정과 물가·임금에 따라 달라집니다.</Bottom></>
}
const priceExamples=[
 {kind:'coffee',name:'스타벅스 아메리카노',basis:'톨 사이즈',price:4700,unit:'잔',source:'https://www.hankyung.com/article/202501207419g'},
 {kind:'phone',name:'iPhone 18 Pro Max',basis:'256GB',price:2190000,unit:'대',source:'https://www.apple.com/kr/shop/buy-iphone/iphone-18-pro'},
 {kind:'shares',name:'삼성전자 보통주',basis:'2026.12.14 정규장 종가',price:175500,unit:'주',source:'https://kr.investing.com/equities/samsung-electronics-co-ltd-historical-data'}
]
const compactCount=new Intl.NumberFormat('ko-KR',{notation:'compact',maximumFractionDigits:2})
function CostScale(){
 const total=d.prices.last.cum_nominal
 return <>
  <p className="purchaseBudget">2026~{m.full}년 누적 명목비용 <b>{money(total)}조 원</b>을 각각 써 본다면</p>
  <ul className="purchaseGrid">
   {priceExamples.map(({kind,name,basis,price,unit,source})=><li key={kind}>
    <div className={'purchaseArt '+kind} aria-hidden="true"/>
    <h2>{name}</h2>
    <strong><span className="sr">약 </span>{compactCount.format(total*1e12/price)}<em>{unit}</em></strong>
    <p>{basis} · <a href={source} aria-label={`${name} ${num(price)}원 가격 출처`} target="_blank" rel="noreferrer">{num(price)}원</a></p>
   </li>)}
  </ul>
  <Bottom>명목 총액을 각 항목의 단가로 나눈 대략적인 수량입니다.</Bottom>
 </>
}
function Annual(){
 return <>
 <div className="annualResult">
 <div>연간 화석발전량 전량 대체<strong><Count value={m.full} mode="year"/><em>년</em></strong></div>
 <div>2026~{m.full}년 누적 명목 지출<strong><Count value={d.prices.last.cum_nominal} mode="money"/><em>조 원</em></strong></div>
 </div>
 <Bottom>기존안에서 재생발전량이 매년 4.906 TWh씩 늘고 연간 설치 한도가 없다고 가정했습니다. 추가 송전선 공사비는 제외했습니다.</Bottom>
 </>
}
function WindComparison({cost=false,inspect}){
 const rows=d.windCases
 const [baseline,,,high]=rows
 const totalGW=r=>r.solar_GW+r.wind_GW
 const alt=rows.map(r=>`풍력 ${num(r.wind_pct,1)}%, ${r.full_year}년, `+
  (cost?`명목 ${num(r.nominal_trillion,1)}조 원, 2024년 가격 ${num(r.real_trillion,1)}조 원`
       :`태양광 ${num(r.solar_GW,1)} GW, 육상풍력 ${num(r.wind_GW,1)} GW, 총 ${num(totalGW(r),1)} GW`)).join('. ')
 return <>
  <div className="windStudy">
   <Chart id={cost?'wind_cost':'wind_capacity'} alt={alt}/>
   <div className="windResult">
    {cost?<><small>풍력 90%의 명목 지출 증가분</small>
     <strong>+<Count value={high.nominal_trillion-baseline.nominal_trillion}/><em>조 원</em></strong>
     <p>풍력 8.8%와 비교한 금액입니다.<br/>1 MW당 설치비는 태양광 12.81억 원, 육상풍력 29.10억 원입니다.</p>
    </>:<><small>네 경우 모두 연간 100% 대체</small>
     <strong><Count value={high.full_year} mode="year"/><em>년</em></strong>
     <p>매년 4.906 TWh씩 늘면<br/>375.06 TWh를 채우는 데 77년이 걸립니다. 이용률이 높은 풍력을 늘리면 필요한 설비는 줄어듭니다.</p>
    </>}
    <button className="inspect" onClick={()=>inspect(11)}>계산표와 Python 코드　C</button>
   </div>
  </div>
  <Bottom>{cost?<>저장장치 설치 일정은 네 경우 모두 같습니다. 물가는 연 {num(d.prices.cpi,2)}%, 임금은 연 {num(d.prices.wage,2)}%씩 오른다고 가정했습니다.<br/>풍력 30~90%는 국내 육상풍력 시장잠재량(2020년 추정 {num(d.windPotential,1)} TWh/년)을 넘습니다. 시간별 공급·송전·필수 가동은 미검증입니다.</>:<>풍력 비중은 추가 발전량에서 차지하는 몫입니다. 나머지는 태양광이며 이용률은 태양광 14.3%, 육상풍력 21.5%입니다.<br/>연간 설치 한도가 없을 때의 결과입니다. 교체 포함 연 8 GW 한도에서는 모두 미달하고, 11 GW에서는 풍력 90%만 목표에 도달합니다.</>}</Bottom>
 </>
}
function WindCost({inspect}){
 return <WindComparison cost inspect={inspect}/>
}
const views=[Cover,Framing,History,Fuel,Quiz,Region,Countries,Trend,Cross,MapView,BaseCost,CostScale,Annual,WindComparison,WindCost]

export function Slide({index:i,active,open,reveal,title,edit,inspect}){
 const View=views[i]
 const slide=useRef(null)
 useSlideCount(slide,active&&(i!==4||open)&&(i!==10||!edit),i===10)
 return <section ref={slide} className={'slide s'+i+(active?' active':'')} aria-hidden={!active} inert={!active} aria-label={i+1+'장 '+title}>
 <header><span>{labels[i]}　 <i>/</i>　{source[i]}</span><span>{String(i+1).padStart(2,'0')}　/　{views.length}</span></header>
 <h1 key={String(edit&&active)} contentEditable={edit&&active} suppressContentEditableWarning spellCheck="false">{!i&&title===titles[0]&&!edit?<>한국은 언제<br/><span>화석발전을</span><br/>멈출 수 있을까?</>:title}</h1>
 <View inspect={inspect} open={open} reveal={reveal}/>
 </section>
}

