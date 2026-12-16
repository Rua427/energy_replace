import {demandViews,demandTitles,demandLabels,demandSources} from './Demand.jsx'
import {Sales,CompareGrowth,Targets,Costs,Hourly,Answer} from './Revised.jsx'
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
function GreenhouseGraphic(){
 return <svg className="ghgSvg" viewBox="0 0 1700 490" role="img" aria-label="화력발전소 굴뚝에서 배출된 온실가스가 대기층을 두껍게 만들어 태양열이 빠져나가지 못하고 지표면 사이를 되튕기며 갇히고, 이로 인해 온도계가 상승하며 빙하 융해·폭염·폭우 침수가 발생하는 과정을 글자 없이 표현한 인과 단면 일러스트">
  <defs>
   <clipPath id="ghgClip"><rect x="0" y="0" width="1700" height="490" rx="18"/></clipPath>
   <clipPath id="ghgIceClip"><rect x="1320" y="38" width="336" height="130" rx="14"/></clipPath>
   <clipPath id="ghgHeatClip"><rect x="1320" y="180" width="336" height="130" rx="14"/></clipPath>
   <clipPath id="ghgFloodClip"><rect x="1320" y="322" width="336" height="130" rx="14"/></clipPath>
   <clipPath id="ghgThermClip"><rect x="1225" y="82" width="20" height="270" rx="10"/></clipPath>
   <linearGradient id="ghgSun" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stopColor="#f9ef99"/>
    <stop offset="100%" stopColor="#ffa376"/>
   </linearGradient>
   <linearGradient id="ghgHeatGrad" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stopColor="#ffb17b"/>
    <stop offset="55%" stopColor="#ffa376"/>
    <stop offset="100%" stopColor="#ff8566"/>
   </linearGradient>
   <linearGradient id="ghgMercGrad" x1="0" y1="1" x2="0" y2="0">
    <stop offset="0%" stopColor="#ff8566"/>
    <stop offset="65%" stopColor="#ffa376"/>
    <stop offset="100%" stopColor="#f9ef99"/>
   </linearGradient>
   <linearGradient id="ghgLayerGrad" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stopColor="#79b5ac" stopOpacity=".18"/>
    <stop offset="35%" stopColor="#ffb17b" stopOpacity=".28"/>
    <stop offset="85%" stopColor="#ff8566" stopOpacity=".32"/>
    <stop offset="100%" stopColor="#ff8566" stopOpacity=".05"/>
   </linearGradient>
   <radialGradient id="ghgGroundGlow" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stopColor="#ff8566" stopOpacity=".36"/>
    <stop offset="60%" stopColor="#ffb17b" stopOpacity=".14"/>
    <stop offset="100%" stopColor="#082933" stopOpacity="0"/>
   </radialGradient>
   <marker id="ghgArrowYellow" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
    <path d="M1 1.5L10.5 6L1 10.5L3.2 6Z" fill="#f9ef99"/>
   </marker>
   <marker id="ghgArrowOrange" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
    <path d="M1 1.5L10.5 6L1 10.5L3.2 6Z" fill="#ff8566"/>
   </marker>
   <marker id="ghgArrowSoft" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
    <path d="M1 1.5L10.5 6L1 10.5L3.2 6Z" fill="#79b5ac"/>
   </marker>
  </defs>

  <g clipPath="url(#ghgClip)">
   {/* Background & cover-style earth contour terrain */}
   <rect width="1700" height="490" fill="#041f27"/>
   <ellipse cx="780" cy="396" rx="340" ry="44" fill="url(#ghgGroundGlow)"/>
   <path d="M-10 392Q380 356 760 388T1440 378T1710 364V500H-10Z" fill="#082933"/>
   {Array.from({length:8},(_,i)=><path key={i} d={`M-10 ${392+i*13}Q380 ${356+i*15} 760 ${388+i*12}T1440 ${378+i*10}T1710 ${364+i*13}`} fill="none" stroke="#62e3c1" strokeOpacity={Math.max(.1,.44-i*.05)} strokeWidth="1.8"/>)}

   {/* Underground fossil seam (left) */}
   <path d="M40 426Q145 412 250 434T425 424L405 466Q255 478 135 464T40 456Z" fill="#0b313d" stroke="#1d4653" strokeWidth="1.5"/>
   <path d="M90 442L126 435L148 449L112 456Z" fill="#1d4653"/>
   <path d="M188 446L230 439L246 454L202 458Z" fill="#1d4653"/>
   <path d="M276 440L322 433L342 446L294 453Z" fill="#1d4653"/>
   <path d="M126 444H306" stroke="#ffb17b" strokeOpacity=".26" strokeWidth="3" strokeDasharray="8 10"/>

   {/* Left: Fossil power plant silhouette */}
   <g className="ghgPlant">
    {/* Cooling tower */}
    <path d="M84 388Q104 300 98 228H156Q150 300 170 388Z" fill="#1d4653" stroke="#325866" strokeWidth="2"/>
    <path d="M98 228Q127 234 156 228" fill="none" stroke="#79b5ac" strokeOpacity=".55" strokeWidth="3"/>
    {/* Powerhouse & boiler */}
    <rect x="176" y="294" width="176" height="94" rx="4" fill="#325866"/>
    <rect x="192" y="264" width="124" height="34" rx="3" fill="#1d4653"/>
    <rect x="196" y="320" width="26" height="12" rx="2" fill="#ffb17b" opacity=".68"/>
    <rect x="234" y="320" width="26" height="12" rx="2" fill="#ffb17b" opacity=".68"/>
    <rect x="272" y="320" width="26" height="12" rx="2" fill="#ffb17b" opacity=".68"/>
    {/* Smokestacks */}
    <path d="M214 264L220 174H240L246 264Z" fill="#4a7c87"/>
    <rect x="219" y="172" width="22" height="6" rx="2" fill="#79b5ac"/>
    <path d="M274 264L281 152H303L310 264Z" fill="#4a7c87"/>
    <rect x="280" y="150" width="24" height="6" rx="2" fill="#79b5ac"/>
    {/* Rising smoke plumes feeding atmospheric blanket */}
    <g className="ghgSmoke s1" fill="#79b5ac" opacity=".46">
     <circle cx="232" cy="146" r="14"/><circle cx="250" cy="130" r="18"/>
     <circle cx="276" cy="116" r="22"/><circle cx="310" cy="108" r="25"/>
    </g>
    <g className="ghgSmoke s2" fill="#4a7c87" opacity=".52">
     <circle cx="294" cy="128" r="15"/><circle cx="316" cy="108" r="20"/>
     <circle cx="348" cy="96" r="24"/><circle cx="386" cy="94" r="27"/>
    </g>
    <g className="ghgSmoke s3" fill="#ffb17b" opacity=".22">
     <circle cx="332" cy="112" r="16"/><circle cx="372" cy="104" r="21"/>
     <circle cx="416" cy="104" r="24"/>
    </g>
    {/* Greenhouse gas 3-atom molecule silhouettes */}
    <g className="ghgMol m1" transform="translate(274 102)">
     <line x1="-13" y1="0" x2="13" y2="0" stroke="#79b5ac" strokeWidth="2.5"/>
     <circle r="6.5" fill="#ffb17b"/><circle cx="-13" r="4.5" fill="#79b5ac"/><circle cx="13" r="4.5" fill="#79b5ac"/>
    </g>
    <g className="ghgMol m2" transform="translate(362 84) rotate(-14)">
     <line x1="-14" y1="0" x2="14" y2="0" stroke="#79b5ac" strokeWidth="2.5"/>
     <circle r="7" fill="#ff8566"/><circle cx="-14" r="5" fill="#79b5ac"/><circle cx="14" r="5" fill="#79b5ac"/>
    </g>
    <g className="ghgMol m3" transform="translate(658 142) rotate(10)">
     <line x1="-13" y1="0" x2="13" y2="0" stroke="#ffb17b" strokeWidth="2.4"/>
     <circle r="6.5" fill="#ff8566"/><circle cx="-13" r="4.5" fill="#f9ef99"/><circle cx="13" r="4.5" fill="#f9ef99"/>
    </g>
    <g className="ghgMol m4" transform="translate(945 152) rotate(-10)">
     <line x1="-13" y1="0" x2="13" y2="0" stroke="#ffb17b" strokeWidth="2.4"/>
     <circle r="6.5" fill="#ff8566"/><circle cx="-13" r="4.5" fill="#f9ef99"/><circle cx="13" r="4.5" fill="#f9ef99"/>
    </g>
   </g>

   {/* Center: Sun, thick greenhouse blanket & trapped heat */}
   <g className="ghgMechanism">
    {/* Sun (same gradient as cover) */}
    <circle className="ghgSunAura" cx="515" cy="70" r="64" fill="#f9ef99" opacity=".12"/>
    <circle cx="515" cy="70" r="44" fill="url(#ghgSun)"/>

    {/* Thick arched greenhouse gas blanket */}
    <g className="ghgBlanket">
     <path d="M350 110Q755 82 1145 138L1135 198Q755 148 368 172Z" fill="url(#ghgLayerGrad)"/>
     <path d="M362 128Q755 102 1140 156" fill="none" stroke="#79b5ac" strokeOpacity=".42" strokeWidth="2.5"/>
     <path d="M372 170Q755 148 1134 196" fill="none" stroke="#ff8566" strokeOpacity=".65" strokeWidth="3.5" strokeDasharray="10 8"/>
    </g>

    {/* Incoming solar rays */}
    <g fill="none" stroke="#f9ef99" strokeWidth="4" strokeLinecap="round" markerEnd="url(#ghgArrowYellow)">
     <path className="ghgRayIn" d="M518 120L578 372" strokeOpacity=".86" strokeDasharray="14 10"/>
     <path className="ghgRayIn d2" d="M542 114L650 374" strokeOpacity=".86" strokeDasharray="14 10"/>
     <path className="ghgRayIn d3" d="M562 104L726 370" strokeOpacity=".75" strokeDasharray="14 10"/>
    </g>

    {/* Tiny fraction escaping to space */}
    <path className="ghgRayOut" d="M774 162L798 76" fill="none" stroke="#79b5ac" strokeOpacity=".45" strokeWidth="3" strokeDasharray="7 7" strokeLinecap="round" markerEnd="url(#ghgArrowSoft)"/>

    {/* Trapped heat bouncing repeatedly between ground and gas blanket (base + animated flow) */}
    <path d="M598 378L690 182L782 378L880 184L976 380L1064 198L1124 352" fill="none" stroke="#ff8566" strokeOpacity=".36" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round"/>
    <path className="ghgBounce" d="M598 378L690 182L782 378L880 184L976 380L1064 198L1124 352" fill="none" stroke="url(#ghgHeatGrad)" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="24 14" markerEnd="url(#ghgArrowOrange)"/>
    {/* Static reflection arrowheads so bounce direction reads in print/pause */}
    <path d="M726 258L740 288" fill="none" stroke="#ff8566" strokeWidth="4.5" markerEnd="url(#ghgArrowOrange)"/>
    <path d="M918 262L932 292" fill="none" stroke="#ff8566" strokeWidth="4.5" markerEnd="url(#ghgArrowOrange)"/>

    {/* Impact ripples at gas blanket underside */}
    <circle className="ghgHit h1" cx="690" cy="180" r="14" fill="none" stroke="#ffb17b" strokeWidth="3"/>
    <circle className="ghgHit h2" cx="880" cy="184" r="14" fill="none" stroke="#ff8566" strokeWidth="3"/>
    <circle className="ghgHit h3" cx="1064" cy="198" r="14" fill="none" stroke="#ff8566" strokeWidth="3"/>

    {/* Ground shimmer heat waves */}
    <g className="ghgShimmer" fill="none" stroke="#ffb17b" strokeWidth="3" strokeLinecap="round" opacity=".75">
     <path d="M626 362Q618 348 626 334T626 308"/>
     <path d="M816 364Q808 350 816 336T816 310"/>
     <path d="M1006 364Q998 350 1006 336T1006 310"/>
    </g>
   </g>

   {/* Right: Rising thermometer & 3 climate impact silhouette panels */}
   <g className="ghgResults">
    {/* Large flat thermometer */}
    <circle className="ghgHeatRing" cx="1235" cy="384" r="54" fill="none" stroke="#ff8566" strokeWidth="2.5" opacity=".45"/>
    <rect x="1215" y="66" width="40" height="296" rx="20" fill="#143d48" stroke="#79b5ac" strokeWidth="3"/>
    <circle cx="1235" cy="384" r="42" fill="#143d48" stroke="#79b5ac" strokeWidth="3"/>
    <g clipPath="url(#ghgThermClip)">
     <rect x="1225" y="82" width="20" height="270" fill="#082933"/>
     <rect className="ghgMercury" x="1225" y="102" width="20" height="256" rx="8" fill="url(#ghgMercGrad)"/>
    </g>
    <circle cx="1235" cy="384" r="28" fill="#ff8566"/>
    <circle cx="1225" cy="374" r="7" fill="#f9ef99" opacity=".55"/>
    {/* Thermometer tick marks */}
    <g stroke="#79b5ac" strokeWidth="2.5" strokeLinecap="round" opacity=".75">
     <line x1="1264" y1="108" x2="1280" y2="108"/>
     <line x1="1264" y1="156" x2="1276" y2="156"/>
     <line x1="1264" y1="204" x2="1280" y2="204"/>
     <line x1="1264" y1="252" x2="1276" y2="252"/>
     <line x1="1264" y1="300" x2="1280" y2="300"/>
    </g>

    {/* Panel 1: Melting glacier */}
    <rect x="1320" y="38" width="336" height="130" rx="14" fill="#082933" stroke="#204f5c" strokeWidth="2"/>
    <g clipPath="url(#ghgIceClip)">
     <path d="M1320 132Q1385 122 1450 132T1580 130T1660 134V170H1320Z" fill="#143d48"/>
     <path d="M1320 132Q1385 122 1450 132T1580 130T1660 134" fill="none" stroke="#62e3c1" strokeOpacity=".6" strokeWidth="2"/>
     <path d="M1350 134L1384 64L1424 94L1448 54L1476 134Z" fill="#79b5ac"/>
     <path d="M1448 54L1424 94L1444 134H1476Z" fill="#4a7c87"/>
     <g className="ghgIceDrift">
      <path d="M1494 136L1518 76L1562 96L1588 136Z" fill="#b6cfcf"/>
      <path d="M1518 76L1540 136H1588L1562 96Z" fill="#79b5ac"/>
     </g>
     <path className="ghgDrop d1" d="M1486 98C1486 98 1480 108 1480 112A6 6 0 0 0 1492 112C1492 108 1486 98 1486 98Z" fill="#62e3c1"/>
     <path className="ghgDrop d2" d="M1612 94C1612 94 1607 103 1607 107A5 5 0 0 0 1617 107C1617 103 1612 94 1612 94Z" fill="#62e3c1"/>
    </g>

    {/* Panel 2: Heatwave & drought */}
    <rect x="1320" y="180" width="336" height="130" rx="14" fill="#082933" stroke="#204f5c" strokeWidth="2"/>
    <g clipPath="url(#ghgHeatClip)">
     <circle className="ghgSunPulse" cx="1596" cy="224" r="34" fill="#ff8566" opacity=".2"/>
     <circle cx="1596" cy="224" r="22" fill="url(#ghgSun)"/>
     {/* Cracked dry earth & leafless bent tree */}
     <path d="M1320 278H1660V314H1320Z" fill="#143d48"/>
     <path d="M1346 290L1372 284L1390 298L1416 286M1494 288L1522 296L1548 284L1578 298" fill="none" stroke="#ffb17b" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round"/>
     <path d="M1414 278Q1418 242 1404 216M1414 246L1436 226M1408 232L1386 216" fill="none" stroke="#4a7c87" strokeWidth="5" strokeLinecap="round"/>
     <g className="ghgHeatArc" fill="none" stroke="#ffa376" strokeWidth="2.5" strokeLinecap="round">
      <path d="M1476 266Q1470 252 1476 238T1476 212"/>
      <path d="M1516 266Q1510 252 1516 238T1516 212"/>
     </g>
    </g>

    {/* Panel 3: Heavy rain & coastal flooding */}
    <rect x="1320" y="322" width="336" height="130" rx="14" fill="#082933" stroke="#204f5c" strokeWidth="2"/>
    <g clipPath="url(#ghgFloodClip)">
     {/* Storm cloud */}
     <path d="M1374 374H1514A18 18 0 0 0 1516 338A26 26 0 0 0 1466 334A24 24 0 0 0 1420 342A17 17 0 0 0 1374 374Z" fill="#325866"/>
     {/* Rain streaks */}
     <g className="ghgRain" stroke="#62e3c1" strokeWidth="2.5" strokeLinecap="round" opacity=".75">
      <line x1="1394" y1="382" x2="1384" y2="404"/>
      <line x1="1426" y1="382" x2="1416" y2="404"/>
      <line x1="1458" y1="382" x2="1448" y2="404"/>
      <line x1="1490" y1="382" x2="1480" y2="404"/>
     </g>
     {/* Coastal house partially flooded */}
     <path d="M1540 426V394L1568 374L1596 394V426Z" fill="#1d4653" stroke="#79b5ac" strokeWidth="2"/>
     <rect x="1560" y="398" width="16" height="12" rx="2" fill="#ffb17b" opacity=".8"/>
     {/* Rising flood wave */}
     <g className="ghgFloodWave">
      <path d="M1316 420Q1385 404 1455 420T1595 416T1668 422V462H1316Z" fill="#325866" opacity=".9"/>
      <path d="M1316 420Q1385 404 1455 420T1595 416T1668 422" fill="none" stroke="#62e3c1" strokeWidth="2.5"/>
     </g>
    </g>
   </g>
  </g>
 </svg>
}

function Framing(){
 return <div className="ghgLayout">
  <div className="ghgStage"><GreenhouseGraphic/></div>
  <div className="ghgBottom">
   <div className="ghgStats">
    <div className="ghgStat"><small>전환 부문 온실가스 비중</small><b className="orange"><Count value={31.6} digits={1} suffix="%"/></b></div>
    <div className="ghgStat"><small>전력 생산 배출량</small><b className="orange"><Count value={m.ghg_mt} digits={2}/>백만 톤</b></div>
    <div className="ghgStat"><small>화석발전 비중</small><b className="orange"><Count value={m.fossil_share} digits={1} suffix="%"/> · <Count value={m.fossil_TWh} digits={2}/> TWh</b></div>
   </div>
   <span className="ghgArrow" aria-hidden="true">→</span>
   <article className="ghgGoal">
    <div className="ghgGoalHead"><small>분석 가정</small><span>화석발전량을 재생에너지로 모두 대체</span></div>
    <b className="ghgGoalNum"><Count value={100} digits={0} suffix="%"/><em>화석발전량 대체</em></b>
   </article>
  </div>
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
function Trend({inspect,compareConsumption=false}){
 const renewableAlt='한국 재생발전량은 2015년 15.2, 2020년 40.40, 2025년 64.93 TWh'
 const comparisonAlt=`2015~2025년 한국의 연간 재생발전량과 전력 소비량. ${renewableAlt}. 전력 소비량은 2015년 483.655, 2020년 ${num(d.demand.previousSales,3)}, 2025년 ${num(d.demand.currentSales,3)} TWh입니다.`
 return <div className="pair"><div><Code id="trend"><p>2020~2025년 실적의 연평균 증가량</p></Code><button className="inspect" onClick={()=>inspect(0)}>전체 Python 코드 보기　C</button></div>
 <div><Chart id={compareConsumption?'trendWithConsumption':'trend'} alt={compareConsumption?comparisonAlt:renewableAlt}/><p className="formula">{compareConsumption&&'재생발전 '}연평균 <b>+<Count value={m.TWh_per_year} digits={3}/> TWh</b></p></div></div>
}
function TrendWithConsumption(props){
 return <Trend {...props} compareConsumption/>
}
const views=[Cover,Framing,History,Fuel,Pikachu,Quiz,Region,Countries,Trend,...demandViews]

function Replacement(){
 return <><Fuel/><div className="needLine">추가로 필요한 재생발전량　=　<b className="orange">375.06 TWh</b>　+　<b className="accent">2025년 이후 늘어난 소비량</b></div></>
}

const revisedSlides=[
 [Cover,'지금 속도로 화석발전을 대체할 수 있을까?',labels[0],source[0]],
 [Sales,'한국의 전력소비는 얼마나 늘었을까?','전국 전력소비','2015–2025  /  지역에너지통계연보 · 한국전력 판매전력량'],
 [Replacement,'화석발전량에 늘어날 소비까지 더한다',labels[3],source[3]],
 [Quiz,titles[5],labels[5],source[5]],
 [Region,'소비가 많은 곳에서 재생전기도 많이 만들까?',labels[6],source[6]],
 [Countries,'발전량 중 재생에너지의 비중은 얼마나 될까?',labels[7],source[7]],
 [CompareGrowth,'재생발전은 소비만큼 빠르게 늘었을까?','연평균 증가량','2020–2025  /  지역에너지통계연보 · 한국전력 · OWID'],
 [demandViews[0],'지금 속도로는 늘어나는 소비도 채우기 어렵다',labels[9],source[9]],
 [Targets,'목표 연도까지 매년 얼마나 더 만들어야 할까?','목표별 필요 증가량','2026년부터 균등 증설  /  연간 설치 상한 없음'],
 [Costs,'목표별로 설비와 비용은 얼마나 필요할까?','설비와 비용','2026년부터 목표 연도까지 누적  /  에너지경제연구원 · 제11차 전력수급기본계획'],
 [Hourly,'연간 발전량이 충분해도 밤에 전기가 부족할까?','2040년 별도 시험','균형안  /  2025년 전국 8,760시간 수급 패턴 적용'],
 [Answer,'그래서 언제 화석발전을 멈출 수 있을까?','결론','2020–2025년 추세  /  연간 발전량 기준']
]
const originalSlides=views.map((View,i)=>[View,titles[i],labels[i],source[i],'s'+i])
const styledRevisedSlides=revisedSlides.map((slide,i)=>[
 ...slide,'revised b'+i+(i===0?' s0':slide[0]===Quiz?' s5':'')
])
export const editedOriginalIndexes=[0,1,2,3,4,8,9,10,11,12,13,14,15]
export const slideVersions={
 A:{label:'기존안',slides:originalSlides},
 B:{label:'개선안',slides:styledRevisedSlides},
 C:{label:'편집안',slides:[
  ...editedOriginalIndexes.map(i=>i===8
   ? [TrendWithConsumption,titles[i],labels[i],'2015–2025  /  지역에너지통계연보 · 한국전력 · OWID  /  2024년 소비량 잠정','s8']
   : originalSlides[i]),
  styledRevisedSlides.at(-1)
 ]}
}

function VersionSwitch({version,choose,edit}){
 return <nav className="versionSwitch" aria-label="발표 버전 선택">
  {Object.entries(slideVersions).map(([id,{label,slides}])=><button key={id} type="button" disabled={edit}
   aria-pressed={version===id} aria-keyshortcuts={id==='C'?undefined:id} onClick={e=>{choose(id);if(e.detail)e.currentTarget.blur()}}>
   {id==='C'?<span className="versionLetter">C</span>:<kbd>{id}</kbd>}{label} <span>{slides.length}장</span>
  </button>)}
 </nav>
}

export function Slide({index:i,active,open,reveal,step,revealStep,title,edit,inspect,version,choose}){
 const {slides}=slideVersions[version]
 const [View,originalTitle,label,credit,style]=slides[i]
 const slide=useRef(null)
 const quiz=View===Quiz
 const hasOwnCount=View===demandViews[5]||View===demandViews[6]
 useSlideCount(slide,active&&(!quiz||open)&&!hasOwnCount)
 const coverTitle=version==='B'?<>지금 속도로<br/><span>화석발전을</span><br/>대체할 수 있을까?</>:<>한국은 언제<br/><span>화석발전을</span><br/>멈출 수 있을까?</>
 return <section ref={slide} className={'slide '+style+(active?' active':'')} aria-hidden={!active} inert={!active} aria-label={i+1+'장 '+title}>
 <header><span>{label}　 <i>/</i>　{credit}</span><span>{String(i+1).padStart(2,'0')}　/　{slides.length}</span></header>
 <h1 key={String(edit&&active)} contentEditable={edit&&active} suppressContentEditableWarning spellCheck="false">{!i&&title===originalTitle&&!edit?coverTitle:title}</h1>
 <View inspect={inspect} open={open} reveal={reveal} active={active} step={step} revealStep={revealStep} showAnnualCost={version==='C'&&View===Answer}/>
 {!i&&<VersionSwitch {...{version,choose,edit}}/>}
 </section>
}
