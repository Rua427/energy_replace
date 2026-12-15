import {demandViews,demandTitles,demandLabels,demandSources} from './Demand.jsx'
import React,{useRef} from 'react'
import {Count,num,useSlideCount} from './Motion.jsx'
import pikaImg from '../assets/pika-2x.webp'
import {data as d} from 'deck-input'
const {metrics:m}=d
const sorted=k=>[...d.zones].sort((a,b)=>b[k]-a[k])
const mint='#82f1c8',sun='#ffb17b',paper='#f6f7e9',blue='#83bafa'
export const titles=[
 '한국은 언제 화석발전을 멈출 수 있을까?',
 '왜 화석발전을 재생에너지로 바꿔야 할까?',
 '한국은 전기를 얼마나 쓸까?',
 '대체할 화석발전량은 얼마나 될까?',
 '375.06 TWh, 피카츄 백만볼트로 몇 번일까?',
 '전력 소비량 1위, 1인당으로 봐도 같을까?',
 '전기를 많이 쓰는 곳에서 많이 만들까?',
 '한·중·일의 발전 구성은 어떻게 다를까?',
 '재생발전량은 매년 얼마나 늘었을까?',
 ...demandTitles
]
const labels=['한국의 전력 전환','전환 배경과 가정','전국 전력 소비','화석발전 실적','화석발전량 체감','권역별 퀴즈','지역별 수급','국제 비교','발전량 증가 추세',...demandLabels]
const source=['재생에너지 데이터 분석','2024 GIR  /  2025 OWID · data/v2/raw/owid.csv','2020–2025 KEEI · 한국전력 · A_power.csv + sales_2025.csv  /  스마트폰 5,000 mAh (19.25 Wh) 기준','2025  /  OWID · generation_TWh.csv','100만 V · 10,000 A · 1회 1초 가정','2024  /  소비 잠정치','2024  /  지역에너지통계연보 · B_region.csv','2025  /  OWID · generation_TWh.csv','2015–2025  /  OWID · generation_TWh.csv',...demandSources]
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
 return <div className="row framing">
  <article className="framingCard problem">
   <small className="framingTag orange">전환 배경</small>
   <h2>화석연료 발전은 온실가스의 주요 배출원</h2>
   <strong className="orange"><Count value={31.6} digits={1} suffix="%"/><em> 전환 부문 비중</em></strong>
   <div className="framingRow"><span>전력 생산 온실가스 배출량 (2025년)</span><b className="orange"><Count value={m.ghg_mt} digits={2}/>백만 톤</b></div>
   <div className="framingRow"><span>총발전량 중 화석발전 비중</span><b className="orange"><Count value={m.fossil_share} digits={1} suffix="%"/> · <Count value={m.fossil_TWh} digits={2}/> TWh</b></div>
   <pre className="ghgCode"><code>{d.codes.ghg}</code></pre>
  </article>
  <span className="framingArrow" aria-hidden="true">→</span>
  <article className="framingCard solution">
   <small className="framingTag accent">분석 가정</small>
   <h2>화석발전량을 재생에너지로 모두 대체</h2>
   <strong><Count value={100} digits={0} suffix="%"/><em> 화석발전량 대체</em></strong>
   <div className="framingRow"><span>대체 목표에 포함할 전력량</span><b>기존 화석발전량 + 소비 증가분</b></div>
   <div className="framingRow"><span>계산할 항목</span><b>수요 증가에 따른 대체 시점과 비용</b></div>
  </article>
 </div>
}

// === Python and chart components ===
function Code({id,children}){
 const {setup,growth}=d.demand.cells
 const code=id==='trend'?[setup.source.split('\n').filter(line=>/^(data |v2 |kr |green )/.test(line)).join('\n').replace('.query(', ' \\\n    .query('),growth.source.split('\n')[1]].join('\n'):d.codes[id].trim()
 const size=id==='trend'?21:24
 return <div className="codeBox"><div className="file"><b>Python</b>　{id==='trend'?'demand.ipynb':'check_demand.py'}</div>
 <pre style={{fontSize:size}}><code>{code.split(/("[^"]*"|\b(?:for|in|and|from|import)\b|\b\d[\d_]*\b|\b\w+(?=\())/g).map((s,i)=>
 <span key={i} style={{color:i%2===0?paper:s.startsWith('"')?mint:/^\d/.test(s)?sun:blue}}>{s}</span>)}</code></pre>{children}</div>
}
function Rank({field,label}){
 const rows=sorted(field)
 return <div className="rank"><small>{label}</small>{rows.map((r,i)=><div key={r.zone} className={i===0?'top':''}><span>{i+1}　{r.zone}</span><b><Count value={r[field]}/></b></div>)}</div>
}

function Quiz({open,reveal}){
 return <>{!open&&<div className="question"><div><small>총 전력 소비량 1위</small><strong>경기권</strong></div><span>→</span><div><small>1인당 소비량 1위</small><strong>어느 권역?</strong></div><button onClick={reveal}>정답 공개　→</button></div>}
 <div className={'pair answer '+(open?'':'hidden')}><Code id="zones"><p>17개 시도를 6개 권역으로 묶어 각각 정렬</p></Code><div className="ranks"><Rank field="total" label="총소비량 (GWh)"/><Rank field="per" label="1인당 (kWh)"/></div></div></>
}

function PhoneGraphic(){
 return <svg className="phoneSvg" viewBox="0 0 300 400" role="img" aria-label="충전 중인 일반 스마트폰 벡터 일러스트">
  <defs>
   <radialGradient id="phoneAuraGrad" cx="50%" cy="48%" r="50%">
    <stop offset="48%" stopColor="#82f1c8" stopOpacity=".28"/>
    <stop offset="80%" stopColor="#82f1c8" stopOpacity=".08"/>
    <stop offset="100%" stopColor="#082933" stopOpacity="0"/>
   </radialGradient>
   <linearGradient id="phoneFrameGrad" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stopColor="#356875"/>
    <stop offset="50%" stopColor="#1b434f"/>
    <stop offset="100%" stopColor="#2c5c69"/>
   </linearGradient>
   <linearGradient id="phoneScreenGrad" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stopColor="#082e39"/>
    <stop offset="100%" stopColor="#031820"/>
   </linearGradient>
   <linearGradient id="phoneFillGrad" x1="0%" y1="100%" x2="0%" y2="0%">
    <stop offset="0%" stopColor="#2dc79b"/>
    <stop offset="55%" stopColor="#82f1c8"/>
    <stop offset="100%" stopColor="#f9ef99"/>
   </linearGradient>
   <linearGradient id="phoneBoltGrad" x1="0%" y1="0%" x2="0%" y2="100%">
    <stop offset="0%" stopColor="#fff9b8"/>
    <stop offset="55%" stopColor="#f9ef99"/>
    <stop offset="100%" stopColor="#ffb17b"/>
   </linearGradient>
   <clipPath id="phoneBarClip"><rect x="112" y="107" width="76" height="120" rx="8"/></clipPath>
  </defs>
  <circle className="phoneAura" cx="150" cy="182" r="134" fill="url(#phoneAuraGrad)"/>
  <rect className="phonePulse" x="58" y="30" width="184" height="302" rx="38" fill="none" stroke="#82f1c8" strokeWidth="1.5" strokeOpacity=".34"/>
  <g className="phoneSparks">
   <circle className="phoneSpark s1" cx="42" cy="84" r="3" fill="#f9ef99"/>
   <circle className="phoneSpark s2" cx="258" cy="100" r="2.7" fill="#82f1c8"/>
   <circle className="phoneSpark s3" cx="44" cy="264" r="2.6" fill="#82f1c8"/>
   <circle className="phoneSpark s4" cx="256" cy="252" r="3.2" fill="#ffb17b"/>
  </g>
  <rect x="72" y="42" width="156" height="278" rx="28" fill="url(#phoneFrameGrad)" stroke="#82f1c8" strokeOpacity=".58" strokeWidth="1.8"/>
  <rect x="228" y="96" width="4" height="34" rx="2" fill="#82f1c8" opacity=".6"/>
  <rect x="228" y="140" width="4" height="22" rx="2" fill="#b6cfcf" opacity=".55"/>
  <rect x="82" y="54" width="136" height="254" rx="20" fill="url(#phoneScreenGrad)" stroke="#235461" strokeWidth="1.5"/>
  <rect x="132" y="63" width="36" height="4" rx="2" fill="#235461"/>
  <circle cx="177" cy="65" r="3" fill="#021116" stroke="#395961" strokeWidth="1"/>
  <rect x="136" y="92" width="28" height="7" rx="3.5" fill="#82f1c8" opacity=".88"/>
  <rect x="106" y="101" width="88" height="132" rx="13" fill="#041c24" stroke="#82f1c8" strokeWidth="2.5" strokeOpacity=".85"/>
  <g clipPath="url(#phoneBarClip)">
   <rect x="112" y="107" width="76" height="120" fill="#082d38"/>
   <rect className="phoneFill" x="112" y="107" width="76" height="120" fill="url(#phoneFillGrad)"/>
   <g stroke="#041c24" strokeWidth="3">
    <line x1="112" y1="131" x2="188" y2="131"/>
    <line x1="112" y1="155" x2="188" y2="155"/>
    <line x1="112" y1="179" x2="188" y2="179"/>
    <line x1="112" y1="203" x2="188" y2="203"/>
   </g>
  </g>
  <path className="phoneBolt" d="M155 135L134 170h16l-6 28 23-35h-16l4-28z" fill="url(#phoneBoltGrad)" stroke="#041c24" strokeWidth="2" strokeLinejoin="round"/>
  <text x="150" y="266" textAnchor="middle" fill="#f9ef99" fontSize="18" fontFamily="Jet, monospace" fontWeight="700">100%</text>
  <rect x="128" y="294" width="44" height="4" rx="2" fill="#6ab5a8" opacity=".55"/>
  <rect x="139" y="320" width="22" height="18" rx="4" fill="#79b5ac" stroke="#82f1c8" strokeWidth="1.2"/>
  <rect x="144" y="338" width="12" height="10" rx="2" fill="#325866"/>
  <path d="M150 348V370Q150 386 168 386H214" fill="none" stroke="#4d828c" strokeWidth="6" strokeLinecap="round"/>
  <path className="phoneCableFlow" d="M150 348V370Q150 386 168 386H214" fill="none" stroke="#82f1c8" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="10 18"/>
 </svg>
}

function PhoneCharge({salesTWh}){
 const phoneWh=19.25
 const chargesEok=Math.round(((salesTWh*1e12)/phoneWh)/1e8)
 return <article className="phoneCard">
  <figure className="phoneMedia"><PhoneGraphic/></figure>
  <div className="phoneStats">
   <small className="phoneTag">스마트폰 완충 횟수</small>
   <strong className="phoneCount"><Count value={chargesEok} mode="joEok"/><em>번</em></strong>
  </div>
 </article>
}

function History(){
 return <div className="wide row"><div><small>2025년 전력 소비량</small>
 <div className="salesHeadline"><strong><Count value={d.demand.currentSales} digits={1}/></strong>
 <div><b>+<Count value={d.demand.sales} digits={3}/></b><small>TWh/년</small></div></div>
 <h3>TWh</h3><p>2020~2025년 연평균 증가량</p></div>
 <PhoneCharge salesTWh={d.demand.currentSales}/></div>
}
function Fuel(){
 return <><div className="pair compact"><div><small>2025년 총발전량의 <Count value={60} digits={1} suffix="%"/></small><strong className="orange"><Count value={375.06} digits={2}/><em> TWh</em></strong></div>
 <Chart id="fuel" alt="화석발전량 중 석탄 194.53, 가스 174.58, 석유 5.95TWh"/></div>
 <div className="strip"><span>총발전량　<b><Count value={624.66} digits={2}/> TWh</b></span><span>원전　<b><Count value={184.67} digits={2}/> TWh</b></span><span>재생　<b><Count value={64.93} digits={2}/> TWh</b></span></div></>
}
function Pikachu(){
 const powerGW=10
 const energyMWh=(1_000_000*10_000)/3600/1e6
 const annualBolts=Math.round((m.fossil_TWh*1e12*3600)/1e10)
 const boltsPerSec=annualBolts/(365*24*3600)
 const avgPowerGW=(m.fossil_TWh*1000)/8760
 const pikachuCount=Math.ceil(boltsPerSec)
 return <div className="pikaLayout">
  <article className="pikaVisual">
   <figure className="pikaMedia">
    <img className="pikaImg" src={pikaImg} alt="백만볼트 번개를 방출하는 피카츄 일러스트"/>
   </figure>
   <small className="pikaTag">백만볼트 1회 (1초) 환산 기준</small>
   <div className="pikaRow"><span>1회 출력 (100만 V × 10,000 A)</span><b><Count value={powerGW}/> GW</b></div>
   <div className="pikaRow"><span>1회 에너지 (1초 방출)</span><b><Count value={energyMWh} digits={2}/> MWh</b></div>
   <div className="pikaRow"><span>화석발전 연평균 출력</span><b className="orange"><Count value={avgPowerGW} digits={2}/> GW</b></div>
  </article>
  <div className="pikaStats">
   <article className="pikaCard annual">
    <small>1년 동안 필요한 백만볼트</small>
    <strong className="pikaYellow"><Count value={annualBolts}/><em>회</em></strong>
    <p>약 <b>1억 3,502만 번</b> · <Count value={m.fossil_TWh} digits={2}/> TWh를 모두 채우는 횟수</p>
   </article>
   <article className="pikaCard perSec">
    <small>1년 내내 쉬지 않고 쓴다면</small>
    <strong className="orange">초당 <Count value={boltsPerSec} digits={2}/><em>회</em></strong>
    <p>1회 1초 기준, 피카츄 <b><Count value={pikachuCount}/>마리</b>가 365일 24시간 동시에 쏴야 하는 양입니다.</p>
   </article>
  </div>
 </div>
}
function Region(){
 return <Chart id="zones" alt={sorted('total').map(z=>z.zone+' 소비 '+num(z.total/1000,1)+' TWh, 재생발전 '+num(z.renew/1000,1)+' TWh, 소비 대비 '+num(z.ratio,1)+'%').join(', ')}/>
}
function Countries(){
 return <Chart id="countries" alt="재생·화석·원전 비중 순으로 한국 10.4·60.0·29.6%, 중국 37.0·58.3·4.6%, 일본 23.6·67.3·9.1%"/>
}
function Trend({inspect}){
 return <div className="pair"><div><Code id="trend"><p>2020~2025년 실적의 연평균 증가량</p></Code><button className="inspect" onClick={()=>inspect(0)}>전체 Python 코드 보기　C</button></div>
 <div><Chart id="trend" alt="한국 재생발전량은 2015년 15.2, 2020년 40.40, 2025년 64.93TWh"/><p className="formula">연평균 <b>+<Count value={m.TWh_per_year} digits={3}/> TWh</b></p></div></div>
}
const views=[Cover,Framing,History,Fuel,Pikachu,Quiz,Region,Countries,Trend,...demandViews]

export function Slide({index:i,active,open,reveal,step,revealStep,title,edit,inspect}){
 const View=views[i]
 const slide=useRef(null)
 useSlideCount(slide,active&&(i!==5||open)&&i!==14&&i!==15)
 return <section ref={slide} className={'slide s'+i+(active?' active':'')} aria-hidden={!active} inert={!active} aria-label={i+1+'장 '+title}>
 <header><span>{labels[i]}　 <i>/</i>　{source[i]}</span><span>{String(i+1).padStart(2,'0')}　/　{views.length}</span></header>
 <h1 key={String(edit&&active)} contentEditable={edit&&active} suppressContentEditableWarning spellCheck="false">{!i&&title===titles[0]&&!edit?<>한국은 언제<br/><span>화석발전을</span><br/>멈출 수 있을까?</>:title}</h1>
 <View inspect={inspect} open={open} reveal={reveal} active={active} step={step} revealStep={revealStep}/>
 </section>
}

