import React,{useState,useRef,useEffect} from 'react'
import {data as d} from 'deck-input'

const files = [
 ['v2/wind_shares.csv · wind_shares_yearly.csv','풍력 비중별 비교','대체 시점, 설비, 설치 한도별 미달분과 연도별 지출'],
 ['v2/market_potential_2020_GWh.csv','권역별 시장잠재량','KEEI 표 2의 권역 소계, 태양광·육상·해상 GWh/년'],
 ['v2/mix_capacity.csv · mix_zones.csv','전원과 입지','전원별 순증 MW와 권역별 연간 발전량 TWh'],
 ['v2/mix_balance.csv · mix_hourly.csv','시간별 결과','두 안의 반출 한도별 부족량과 8,760시간 기록'],
 ['v2/mix_install_limits.csv','설치 한도','교체를 포함한 연간 설치 한도별 미달분'],
 ['v2/mix_cost_trillion_KRW.csv · mix_nominal_trillion_KRW.csv','조정안 지출','2024년 가격과 그해 가격으로 계산한 지출'],
 ['v2/zero_scenarios.csv','무화석 시나리오','기존안·조정안별 순환 8,760시간 부족 0시간 달성 연도와 누적 지출'],
 ['v2/generation_TWh.csv','전국 발전량','한국·중국·일본 2015~2025년, TWh'],
 ['A_power.csv','국내 전력 소비','2015~2024년 소비량, GWh'],
 ['B_region.csv · B_zones.csv','시도·권역','소비량, 인구, 재생발전량'],
 ['v2/regions_2024.csv','지역별 발전원','2024년 17개 시도와 전국 합계, MWh'],
 ['assumptions.csv','설비 조건','이용률, 교체 주기, 저장 단가와 효율'],
 ['C_renewable_forecast.csv · C_storage_plan.csv','저장 규모','2038년 필요 출력과 신설 용량, MW'],
 ['v2/cost_2024.csv','발전 비용','설치 단가, 연간 관리비와 임대료'],
 ['v2/labor_2024.csv','인건비 추정','태양광 공사비, 풍력 노무비, 안전관리비, 노무비율'],
 ['v2/cpi.csv','소비자물가','2020년 100 → 2025년 116.61'],
 ['v2/wage.csv','월평균 임금','2020년 352.7만 원 → 2025년 420.5만 원'],
 ['v2/cost_trillion_KRW.csv','연도별 비용','2026~2102년 비용을 2024년 가격으로 계산한 값, 조 원'],
 ['AC_hourly_2025.csv','시간별 검증','2025년 8,760시간 수요와 전력 거래량, MWh']
]
const sections=['입력 CSV','발전량 계산','비용 구성','물가·임금 계산','그래프와 지도','원자료 추출','Jupyter','기존안 Python','조정안 Python','한도별 결과','무화석 재계산','풍력 비중별 비교']
const fmt=(n,k=1)=>n.toLocaleString('ko-KR',{minimumFractionDigits:k,maximumFractionDigits:k})
const moneyFull=v=>{const t=Math.round(v);return t>=10000?fmt(Math.floor(t/10000),0)+'경 '+fmt(t%10000,0)+'조 원':fmt(v,1)+'조 원'}
const q=d.comparison, zs=d.zeroScenarios
const [base,,,adjusted]=q.balances
function Example({ids}){
 return <pre><code>{ids.map(id=>d.codes[id]).join('\n\n')}</code></pre>
}
function Grid({title,columns,rows}){
 return <div className="scrollTable"><table><caption>{title}</caption>
 <thead><tr>{columns.map(c=><th scope="col" key={c}>{c}</th>)}</tr></thead>
 <tbody>{rows.map(([name,...cells])=><tr key={name}><th scope="row">{name}</th>{cells.map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody></table></div>
}
function Original(){
 const h=q.honam
 return <>
 <h3>기존안　왜 2102년에도 전력이 부족할까?</h3>
 <p>아래 코드는 발표를 만들 때 실행한 Python에서 발췌했습니다. prepare.py의 F는 2025년 화석발전량 375.06 TWh, slope는 연간 재생발전 증가량입니다.</p>
 <Example ids={['trend','year']}/>
 <p>증가량 4.906 TWh로 나누면 약 76.45년입니다. 첫해부터 연 단위로 계산하므로 77년을 더합니다. 설치 상한이 없을 때 2102년에 재생발전량이 439.99 TWh에 도달합니다. 관측 시작 연도를 2015년이나 2022년으로 바꾸면 각각 {d.windows[0].full}년과 {d.windows[2].full}년입니다.</p>
 <h4>2025년 발전 비중과 2024년 지역 분포를 고정하면</h4>
 <Example ids={['shares','distribute']}/>
 <p>태양광 37.80과 풍력 3.64 TWh를 합계로 나누면 91.2%와 8.8%입니다. 기존 풍력에는 해상이 포함될 수 있으나 추가 풍력은 모두 육상으로 계산했습니다. mat은 2024년 시도별 발전량입니다. future에는 2025년 재생발전량을 먼저 배분한 뒤 전원별 순증분을 더했습니다.</p>
 <p>전라권의 재생발전량 {fmt(h.base_total_TWh)} TWh 중 태양광만 {fmt(h.base_solar_TWh)} TWh로 이용률 14.3% 기준 약 {fmt(q.base_equiv)} GW(기존 설비 포함)에 해당합니다.</p>
 <h4>연간 발전량이 같아도 낮의 잉여와 밤의 부족은 따로 발생합니다</h4>
 <Example ids={['storage']}/>
 <p>시간마다 수요와 발전량을 비교합니다. 잉여는 출력과 저장 공간이 허용하는 만큼 충전하며, 부족할 때는 잔량 안에서 방전합니다. 시간 간격은 1시간입니다. 연초 잔량 0, 출력 {fmt(d.hourly.batteryGW)} GW, 저장 시간 {q.duration}시간, 왕복효율 {fmt(q.efficiency*100,0)}%를 두 안에 똑같이 적용했습니다.</p>
 <p>기존안은 하루 중 06~18시에 충전 후 {fmt(base.day_spill_TWh)} TWh가 남고 18~06시에 {fmt(base.night_TWh)} TWh가 부족합니다. {fmt(base.gap_TWh)} TWh는 주야간 부족의 합계입니다. 아래 그림은 기존안에서 부족이 가장 큰 날입니다.</p>
 <div className="chart" role="img" aria-label={'기존안 '+d.hourly.date+' 최대 부족 '+fmt(base.peak_GW)+' GW'} dangerouslySetInnerHTML={{__html:d.charts.hour}}/>
 <h4>기존안의 비용은 어떻게 합산했나?</h4><Example ids={['nominal']}/>
 <p>연도별 비용에서 분리한 인건비에 임금 지수를, 나머지 비용에 물가 지수를 곱했습니다. 2026~2102년 명목 지출 합계는 {fmt(d.prices.last.cum_nominal)}조 원입니다. 상단의 ‘발전량 계산’과 ‘물가·임금 계산’에 전체 코드가 있습니다.</p>
 </>
}
function Adjusted(){
 return <>
 <h3>조정안　해상풍력을 더하고 입지 한도를 적용하면</h3>
 <p>두 안에서 연간 발전량과 증가 속도는 고정했습니다. 가정표의 신규 설비 비중은 태양광 60%, 육상풍력 15%, 해상풍력 25%입니다. 이용률 14.3%, 21.5%, 30%를 곱해 발전량 비중으로 바꿉니다. 아래는 mix_comparison.py에서 실행한 코드입니다.</p>
 <Example ids={['allocation']}/>
 <Grid title="순증 발전량과 설비용량" columns={['전원','기존안 TWh','입지 적용 전 TWh','조정안 TWh','조정안 GW']} rows={q.tech.map(t=>[t.technology,fmt(t.base_TWh),fmt(t.requested_TWh),fmt(t.adjusted_TWh),fmt(t.adjusted_MW/1000)])}/>
 <p>room은 권역별 시장잠재량에서 기존 발전량을 뺀 값입니다. 기존 풍력은 권역의 육상·해상 잠재량 비율로 나눠 추정했습니다. 두 풍력의 남은 잠재량을 전부 써도 {fmt(q.tech[0].adjusted_TWh-q.tech[0].requested_TWh)} TWh가 모자라 이만큼 태양광을 늘렸습니다. 각 전원은 남은 잠재량에 비례해 배분했습니다. 풍력 입지를 모두 확보해야 하는 낙관적 가정입니다.</p>
 <Grid title="기존 설비 포함 권역별 연간 발전량 (TWh)" columns={['권역','기존안 재생','조정안 재생','조정안 태양광','태양광 잠재량','조정안 해상']} rows={q.sites.map(r=>[r.zone,...[r.base_total_TWh,r.adjusted_total_TWh,r.adjusted_solar_TWh,r.potential_solar_TWh,r.adjusted_offshore_TWh].map(v=>fmt(v))])}/>
 <p><a href="https://www.keei.re.kr/keei/download/focus/ef2212/ef2212_60.pdf#page=3" target="_blank" rel="noreferrer">에너지경제연구원 표 2</a>는 2020년 신·재생에너지 백서를 토대로 한 추정입니다. 6개 권역 소계를 사용했습니다. 농지·산지 전용, 이격거리, 어업·환경 협의와 개별 필지 인허가는 확인하지 못했습니다.</p>
 <h4>발전량을 설비와 면적으로 환산하기</h4><Example ids={['capacity']}/>
 <p>1 TWh는 100만 MWh입니다. 태양광 순증분 전체를 <a href="https://www.keei.re.kr/boardDownload.es?bid=0001&list_no=124918&seq=1#page=56" target="_blank" rel="noreferrer">KEEI 표 3-17의 지상형 1 MW당 8,611 m²</a>로 환산하면 {fmt(q.base_area,0)} → {fmt(q.adjusted_area,0)} km²입니다. 별도로 1 MW당 1~1.32 ha를 가정하면 {q.area_range.map(a=>a.map(v=>fmt(v,0)).join('~')).join(' → ')} km²입니다. 지붕이나 기존 시설을 활용할 경우 새로 필요한 토지 면적은 달라집니다.</p>
 <h4>비용을 같은 기준으로 다시 계산하기</h4><Example ids={['nominal']}/>
 <p>해상풍력은 설치비 55억 원/MW와 100 MW당 연간 운영비 125.069억 원, 부지 사용료 5.49억 원을 적용했습니다. 해상 인건비는 별도 자료가 없어 물가로 환산했습니다. 저장 설비 일정을 고정하고 발전 신설비의 8/75를 송전 신설비로 잡았습니다. 명목 합계가 {fmt(d.prices.last.cum_nominal)}조 원에서 {fmt(q.adjusted_prices.cum_nominal)}조 원으로 늘었습니다. 병목 해소에 필요한 실제 노선별 추가 공사비는 미산정입니다.</p>
 <h4>8,760시간의 수요와 공급 비교</h4>
 <p>해상풍력 전용 시계열이 없어 2025년 전국 풍력 거래 패턴을 이용했습니다. 정격을 넘지 않게 조정하면서 연평균 이용률을 30%로 맞췄습니다. 육상·해상 풍황의 차이와 지역 간 평활 효과는 분리할 수 없습니다.</p>
 <Example ids={['network','shortfall']}/>
 <p>전라권에서 내보내지 못한 전력을 먼저 빼고 남은 전국 공급량으로 충·방전을 계산했습니다. 시간별 부족 전력(GW)에 1시간을 곱해 더한 뒤 1,000으로 나누면 TWh가 됩니다. 송전 상한이 없을 때 부족량은 {fmt(base.gap_TWh)} → {fmt(adjusted.gap_TWh)} TWh, 최대 부족 전력은 {fmt(base.peak_GW)} → {fmt(adjusted.peak_GW)} GW입니다.</p>
 <details><summary>충전·방전과 부족량 계산 코드</summary><Example ids={['storage']}/></details>
 <details><summary>mix_comparison.py 전체 코드</summary><Source file="mix_comparison.py"/></details>
 <details><summary>prepare.py 전체 코드</summary><Source file="prepare.py"/></details>
 </>
}
function Conditions(){
 return <>
 <h3>설치 한도와 송전 한도는 서로 다른 조건입니다</h3>
 <Grid title="2102년 연간 발전 목표 미달분 (TWh) · 저장 및 송전 적용 전" columns={['연간 설치 한도','기존안','조정안']} rows={d.limits.map((r,i)=>[r.cap_MW?r.cap_MW/1000+' GW':'상한 없음',fmt(r.remaining_TWh),fmt(q.limits[i].remaining_TWh)])}/>
 <p>신규 설비의 20년 주기 교체 물량부터 설치 한도에서 뺐습니다. 두 안 모두 연간 8 GW 또는 11 GW 한도에서는 2102년까지 목표에 도달하지 못합니다. 기존 설비는 유지하며 착공 시차는 제외했습니다.</p>
 <Grid title="전라권 반출 한도에 따른 저장 후 부족량 · 연간 설치 상한 없음" columns={['안 / 반출 한도','송전 차단 TWh','부족 TWh','야간 TWh','겨울 TWh','부족 시간','최대 GW']} rows={q.balances.map(r=>[(r.case==='base'?'기존 / ':'조정 / ')+(r.limit_GW==='open'?'무제한':r.limit_GW+' GW'),fmt(r.blocked_TWh),fmt(r.gap_TWh),fmt(r.night_TWh),fmt(r.winter_TWh),fmt(r.hours,0),fmt(r.peak_GW)])}/>
 <p>10 GW와 20 GW는 병목의 영향을 알아보기 위한 가상 총한도입니다. 실제 선로 운영 한도와 증설 계획은 적용하지 않았습니다. 전라권 수요는 2024년 소비 비중으로 전국 수요를 나눴습니다. 전라권 재생발전 중 지역 수요를 넘는 양에만 반출 한도를 적용하고, 원전과 저장장치는 전라권 밖에 둔 것으로 단순화했습니다. 반대 방향과 나머지 지역 간 송전은 자유롭다고 가정했습니다.</p>
 <p>반출이 막힌 전력량과 추가 부족량은 다릅니다. 차단 후에도 공급이 수요를 넘으면 당장은 부족하지 않지만 충전량이 줄어 나중에 부족해질 수 있습니다. 야간은 18~06시, 겨울은 12~2월이며 두 범위가 겹칩니다. 시간별 모의실험은 연초 저장량이 0이고 연말 잔량은 각각 {fmt(base.end_GWh)}, {fmt(adjusted.end_GWh)} GWh입니다(반출 무제한). 6개 권역의 실제 송전망, 예비력, 발전기 필수 가동과 여러 해의 기상은 검증하지 못했습니다.</p>
 <p><a href="https://new.kpx.or.kr/recycleEnergy.es?device=pc&mid=a10403090000" target="_blank" rel="noreferrer">전력거래소의 계통 수용여유량 전망</a>은 개별 발전소 접속이나 전라권 전체의 시간별 반출 한도를 보장하지 않습니다.</p>
 </>
}

function Source({file}){
 const groups=d.guide[file].split(/(?=^# [1-5]\. )/m)
 const steps=['경로와 분석 도구','원자료와 연도별 비용 읽기','원가에 포함된 인건비 분리','2025년 실적과 이후 복리 적용','항목별 환산과 누적','연도별 CSV 저장 및 기간 비교']
 return <><h3>{file}</h3>{groups.map((code,i)=><React.Fragment key={i}>
 {file==='nominal.py'&&<h4>{i}　{steps[i]}</h4>}
 <pre><code>{code.trimEnd()}</code></pre></React.Fragment>)}</>
}
function Breakdown(){
 const p=d.prices, c=p.last
 return <>
 <h3>기존안과 조정안의 누적 비용</h3>
 <Grid title="누적 지출 비교 (조 원)" columns={['2026~2102년','기존안','조정안']} rows={['cum_total_2024','cum_price_extra','cum_wage_extra','cum_nominal'].map((k,i)=>[['2024년 가격','물가 상승분','임금 상승분','명목 합계'][i],fmt(c[k]),fmt(q.adjusted_prices[k])])}/>
 <p>해상풍력 비용은 KEEI 100 MW 사례를 사용합니다. 설치비 범위 중 하단인 kW당 550만 원을 적용하고 해상 인건비는 분리하지 못해 물가 상승률을 적용했습니다. 저장과 송전 설비 가정은 ‘조정안 Python’에서 볼 수 있습니다.</p>
 <h4>기존안의 비용 상세</h4><p>단위는 조 원입니다. 인건비 추정액은 전체 비용에 포함돼 있습니다.</p>
 <div className="tables">{[Object.entries(d.amounts),['발전소 신설','발전소 교체','전기안전관리','송전망 신설·교체'].map((x,i)=>[x,p.shares[i]])].map((rows,i)=>
 <table key={i}><caption>{i?'인건비 추정액':'2024년 가격 기준'}</caption><tbody>{rows.map(([k,v])=><tr key={k}><th>{k}</th><td>{fmt(v)}</td></tr>)}
 <tr className="accent"><th>합계</th><td>{fmt(i?c.cum_labor_2024:c.cum_total_2024)}</td></tr></tbody></table>)}</div>
 <p>KEEI 자료에서 육상풍력 직접노무비와 태양광·풍력 전기안전관리비를 가져왔습니다. 태양광 공사 3개 항목과 송전망 비용에는 일반 건설공사 노무비율인 27%를 적용했습니다. 저장장치나 정비처럼 인건비를 따로 계산하기 어려운 항목은 전액에 물가상승률을 적용했습니다.</p>
 <h4>상승률 산정 기간에 따른 명목 지출 비교</h4>
 <table><thead><tr>{['관측 기간','물가','임금','명목 누계'].map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>
 {p.windows.map(r=><tr key={r.start}><td>{r.start}~2025</td><td>{fmt(r.cpi_pct,2)}%</td><td>{fmt(r.wage_pct,2)}%</td><td>{fmt(r.nominal)}조 원</td></tr>)}</tbody></table>
 <h4>연도별 지출 예시</h4>
 <p>명목 지출은 2026년 {fmt(p.first.nominal)}조 원, {d.metrics.full}년 {fmt(c.nominal)}조 원이며 연평균 {fmt(p.average)}조 원입니다. 해마다 설비 교체 일정과 물가·임금에 따라 지출이 달라집니다.</p>
 <p>모든 비용을 소비자물가로만 환산하면 {fmt(c.cum_all_cpi)}조 원입니다. 인건비를 따로 떼어 명목임금 상승률을 적용하면 누적 지출이 {fmt(c.cum_nominal-c.cum_all_cpi)}조 원 늘어납니다. 화석발전소 폐쇄 비용과 전력이 부족한 시간대를 보완할 추가 설비 비용, 별도 금융비는 제외했습니다.</p>
 </>
}
function Notebook({slide}){
 const charts=([11,12,14].includes(slide))?['cost','cross']:['cross','cost']
 return <div className="notebook">
  <details><summary>공통 코드 · 모듈 불러오기와 그래프 표시</summary>
   <pre><code>{d.notebook.setup}</code></pre></details>
  {charts.map(key=>{
   const {result,code}=d.notebook[key]
   return <section key={key}>
    <h3>{key==='cross'?'9장 · 재생발전과 화석발전 비중':'11장 기존안 · 명목 지출과 2024년 가격 기준 누계'}</h3>
    <details><summary>Python 코드 보기</summary><pre><code>{code}</code></pre></details>
    <div className="chart" role="img" aria-label={result} dangerouslySetInnerHTML={{__html:d.charts[key]}}/>
    <p>{result}</p>
   </section>
  })}
  <section><h3>추가 분석 · 입지와 시간별 공급 검산</h3>
   <details><summary>Python 검산 코드 보기</summary><Source file="check_mix.py"/></details>
   <pre>{d.notebook.checked}</pre>
  </section>
 </div>
}
function ZeroDetail(){
 return <>
 <h3>야간 부족 0시간 기준 무화석 달성 연도와 비용 재계산</h3>
 <p>2102년 연간 목표를 채워도 야간·무풍 시간대 전력 부족(기존안 84.6 TWh, 조정안 60.8 TWh)이 남습니다. 후속 모의실험은 같은 연간 증가 속도(+4.906 TWh/년)와 6시간 저장장치 증설 비율을 유지한 채, 연말 배터리 잔량이 이듬해 연초로 이어지는 순환 8,760시간 모의실험에서 부족 시간이 0이 되는 최소 초과설비와 달성 연도를 이분 탐색으로 구한 결과입니다.</p>
 <Example ids={['zero']}/>
 <Grid title="기존안 vs 조정안 무화석 100% 달성 조건" columns={['시나리오 (태양·육상·해상 TWh)','2102년 부족','무화석 연도','설비속도 기준','초과 발전','총설비 GW','태양광 부지']} rows={zs.map(r=>[
  `${r.name} (${fmt(r.twh_pct[0])}/${fmt(r.twh_pct[1])}/${fmt(r.twh_pct[2])}%)`,
  fmt(r.parity_gap_TWh)+' TWh', r.zero_year+'년', r.zero_year_gw+'년',
  fmt(r.overbuild_x,2)+'배', fmt(r.total_gw)+' GW', fmt(r.area_km2,0)+' km²'
 ])}/>
 <p>동일 설비 시공 속도(연 3.80 GW)를 적용하면 이용률이 높은 해상풍력이 포함된 조정안은 2170년으로 더 앞당겨집니다. 태양광 부지는 KEEI 표 3-17 지상형 8,611 m²/MW 기준이며 서울시 면적(605.2 km²) 대비 기존안 10.8배, 조정안 5.5배입니다.</p>
 <Grid title="무화석 달성 시점까지의 누적 지출 구성 (2024년 가격 · 조 원)" columns={['시나리오','발전 신설·교체','저장장치','운영·임대','송전·인프라','불변 합계','그해 명목 합계']} rows={zs.map(r=>[
  `${r.name} (${r.zero_year}년)`, fmt(r.gen_repower), fmt(r.bess_cost), fmt(r.om_land), fmt(r.grid_infra), fmt(r.real_total), moneyFull(r.nominal_total)
 ])}/>
 <p>해상풍력 단가는 KEEI 100 MW 사례(설치비 55억 원/MW, 연간 운영비 125.069억 원, 부지 사용료 5.49억 원)를 적용했고, 해상 인건비는 분리 근거가 없어 물가 상승률로 환산했습니다. 2102년 시점에는 조정안(2,346.3조)이 기존안(1,934.6조)보다 비싸지만, 8,760시간 무화석 달성까지는 조정안이 34년 일찍 도달하고 저장 교체비가 줄어 2024년 가격 총비용이 1,768.8조 원 낮아집니다.</p>
 <p>실제 전환에서는 6시간 배터리 단독 증설 대신 장주기 저장장치(양수·수소 등), 권역 간 초고압 송전망과 계통 관성·필수 가동 대책이 함께 검토돼야 합니다.</p>
 </>
}
function WindStudy({slide}){
 const key=slide===15?'wind_cost':'wind_capacity'
 const r=d.windCases
 return <div className="notebook">
 <h3>추가 발전량 375.06 TWh를 태양광과 육상풍력에 배분</h3>
 <p>2025년 한국의 태양광 37.80 TWh와 전체 풍력 3.64 TWh 중 풍력 비율은 3.64 ÷ (37.80 + 3.64) = 8.78%입니다. 비교안은 추가 발전량 중 풍력을 30%, 60%, 90%로 가정합니다. 총발전량과 원전은 고정합니다.</p>
 <Grid title="연간 설치 상한이 없을 때의 시점과 누적 비용 · 조 원" columns={['풍력 비중','태양광 TWh','풍력 TWh','대체 연도','2024년 가격','물가 상승분','임금 상승분','명목 합계']} rows={r.map(a=>[fmt(a.wind_pct)+'%',fmt(a.solar_TWh,2),fmt(a.wind_TWh,2),a.full_year,fmt(a.real_trillion),fmt(a.price_extra),fmt(a.wage_extra),fmt(a.nominal_trillion)])}/>
 <Grid title="순증 설비와 2102년 설치 한도별 미달량" columns={['풍력 비중','태양광 GW','육상풍력 GW','연 8 GW 한도','연 11 GW 한도']} rows={r.map(a=>[fmt(a.wind_pct)+'%',fmt(a.solar_GW),fmt(a.wind_GW),fmt(a.gap_8_TWh)+' TWh',fmt(a.gap_11_TWh)+' TWh'])}/>
 <p>설비 MW = 발전량 TWh × 1,000,000 ÷ (8,760 × 이용률). 연간 설치 한도에 20년 주기 교체를 포함합니다. 2020년 육상풍력 시장잠재량 {fmt(d.windPotential,3)} TWh/년은 당시 입지·경제성 추정치입니다. 풍력 30~90%는 이 범위를 넘어서는 가상 비교입니다.</p>
 <p>2024년 설비비와 운영·임대료를 바탕으로 신설과 교체, 저장·송전 비용을 더합니다. 저장장치 일정은 고정하고 송전 신설비는 발전 신설비의 8/75로 계산합니다. 매년 분리한 인건비에 임금 지수, 그 외에는 물가 지수를 적용합니다. 2020~2025년 상승률이 지속된다는 가정이며 실제 부지와 송전 제약, 시간별 부족을 해소하는 추가 비용은 제외했습니다.</p>
 <div className="chart" role="img" aria-label={d.notebook[key].result} dangerouslySetInnerHTML={{__html:d.charts[key]}}/>
 <h4>그래프를 그리는 Python 코드</h4><pre><code>{d.notebook[key].code}</code></pre>
 <h4>네 가지 발전량 비중과 비용을 계산하는 코드</h4><Example ids={['wind']}/>
 <p>발전량 계산 탭의 installation과 expenses가 설치 한도와 원가를 계산하고, 물가·임금 계산 탭의 price_schedule이 명목 지출을 구합니다.</p>
 <p><a href="https://github.com/owid/energy-data" target="_blank" rel="noreferrer">OWID 발전량</a> · <a href="https://www.keei.re.kr/board.es?act=view&bid=0001&list_no=124918&mid=a10101020000" target="_blank" rel="noreferrer">에너지경제연구원 2024년 비용 조사</a> · <a href="https://www.keei.re.kr/keei/download/focus/ef2212/ef2212_60.pdf#page=3" target="_blank" rel="noreferrer">시장잠재량 표 2</a></p>
 </div>
}
export function Analysis({initial,close,slide}){
 const [page,setPage]=useState(initial)
 const dialog=useRef(null),body=useRef(null)
 useEffect(()=>{const el=dialog.current;el.showModal();return ()=>el.close()},[])
 useEffect(()=>{body.current.scrollTop=0},[page])
 const p=d.prices.first
 return <dialog ref={dialog} className="analysis" aria-labelledby="analysisTitle" onCancel={close}
 onTouchStart={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()}>
 <div className="analysisHead"><h2 id="analysisTitle">데이터와 Python 코드</h2><button onClick={close}>닫기　Esc</button></div>
 <nav aria-label="분석 과정">{sections.map((x,i)=><button key={x} aria-pressed={i===page} onClick={()=>setPage(i)}>{x}</button>)}</nav>
 <div className="detailBody" ref={body} tabIndex={0} aria-label={sections[page]}>
 {page===0&&<><h3>분석에 사용한 CSV</h3><p>경로는 data 폴더 기준입니다. 지도 경계는 v2/raw/korea.geojson에서 읽었습니다.</p>
 <div className="filelist">{files.map(([name,label,why])=><div key={name}><b>{label}</b><code>{name}</code><span>{why}</span></div>)}</div></>}
 {page===1&&<><p>OUT은 data/v2 폴더입니다. 한국의 재생발전량을 연도순으로 정렬한 뒤 5년간 증가량을 5로 나눠 연평균 증가량을 구합니다. 이어 권역별 발전량과 필요한 설비 규모를 계산하고 시간별 전력 부족 여부를 확인합니다.</p><Source file="prepare.py"/></>}
 {page===2&&<Breakdown/>}
 {page===3&&<><p>2026년 비용을 2024년 가격으로 계산하면 {fmt(p.total_2024,3)}조 원이고 이 중 인건비는 {fmt(p.labor_2024,3)}조 원입니다. 인건비에는 임금 상승률을, 나머지 비용에는 물가상승률을 적용합니다. 두 금액을 더하면 {fmt(p.labor_paid,3)} + {fmt(p.other_paid,3)} = {fmt(p.nominal,3)}조 원입니다.</p><Source file="nominal.py"/></>}
 {page===4&&<Source file="figures.py"/>}
 {page===5&&<Source file="extract_v2.py"/>}
 {page===6&&<Notebook slide={slide}/>}
 {page===7&&<Original/>}
 {page===8&&<Adjusted/>}
 {page===9&&<Conditions/>}
 {page===10&&<ZeroDetail/>}
 {page===11&&<WindStudy slide={slide}/>}
 </div></dialog>
}
