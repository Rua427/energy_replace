"""Annual energy balance, regional allocation, resource cost and hourly stress test."""
from pathlib import Path
import json
import numpy as np
import pandas as pd
from figures import charts, wind_bars
from mix_comparison import allocate, dispatch, hourly_cases, zero_shortfall_scenarios, HONAM
from textwrap import dedent

ROOT = Path(__file__).resolve().parents[1] / 'data'
OUT = ROOT / 'v2'

def save(df, name):
    df.to_csv(OUT / (name+'.csv'), encoding='utf-8-sig', index=False, float_format='%.9f')

def records(df):
    return json.loads(df.to_json(orient='records', force_ascii=False))

def snippet(key, file="prepare.py"):
    code = Path(__file__).with_name(file).read_text()
    return dedent(code.split("# begin "+key+"\n")[1].split("# end")[0]).strip()

# begin trend
country = pd.read_csv(OUT / "generation_TWh.csv")
kr = country.query("iso_code == 'KOR'")
kr = kr.set_index("year").sort_index()
green = kr.renewables_electricity
step = (green[2025] - green[2020]) / 5
# end
assert kr.index.tolist()==list(range(2015,2026))
np.testing.assert_allclose(kr.fossil_electricity,kr.coal_electricity+kr.gas_electricity+kr.oil_electricity,atol=.02)
base=kr.loc[2025]
F,R,N,T=base[['fossil_electricity','renewables_electricity','nuclear_electricity','electricity_generation']]
assert abs(F+R+N-T)<1e-8
years = np.arange(2026, 2026 + int(np.ceil(F / step)))
added = np.minimum(step * (years - 2025), F)
fossil = F - added
renew = R + added
def metrics(start):
    slope=(R-green[start])/(2025-start)
    cross=2025+(F-R)/(2*slope)
    # begin year
    full = 2025 + int(np.ceil(F / slope))
    # end
    return dict(start=start,TWh_per_year=slope,cross=cross,first_above=int(np.floor(cross))+1,
                full=full)
sensitivity=pd.DataFrame([metrics(i) for i in (2015,2020,2022)])
save(sensitivity,'windows')
m=metrics(2020)
end=m['full']
n=end-2025
assert years[np.where(fossil==0)[0][0]]==end and years[np.where(renew>fossil)[0][0]]==m['first_above']
annual=pd.concat([pd.DataFrame(dict(year=kr.index,kind='실적',total=kr.electricity_generation,
    fossil=kr.fossil_electricity,renew=green,nuclear=kr.nuclear_electricity)),
    pd.DataFrame(dict(year=years[:n],kind='추정',total=T,fossil=fossil[:n],renew=renew[:n],nuclear=N))],ignore_index=True)
for k in ('fossil','renew','nuclear'):
    annual[k+'_pct']=annual[k]/annual.total*100
annual['replacement_pct']=np.where(annual.year>=2025,(1-annual.fossil/F)*100,np.nan)
save(annual,'path_TWh')
first = annual.set_index('year').loc[m['first_above']]
m.update(renew_pct=first.renew_pct, fossil_pct=first.fossil_pct)
ghg_2025 = float(
    pd.read_csv(OUT / "raw" / "owid.csv", usecols=["iso_code", "year", "greenhouse_gas_emissions"])
    .query("iso_code == 'KOR' and year == 2025")
    .greenhouse_gas_emissions.iloc[0]
)
m.update(
    ghg_mt=ghg_2025,
    fossil_TWh=float(F),
    fossil_share=float(F / T * 100),
    target_renew_pct=float((R + F) / T * 100),
    nuclear_pct=float(N / T * 100),
)
# begin zones
regions = pd.read_csv(ROOT / "B_region.csv")
g = regions.groupby("zone")
total = g.consumption_GWh.sum()
people = g.population.sum()
per = total * 1_000_000 / people
# end
assert regions.province.nunique()==len(regions)==17
zones=pd.DataFrame(dict(total=total, per=per, renew=g.renewable_GWh.sum(), ratio=g.renewable_GWh.sum()/total*100)).reset_index()
# 2025 base distributed by the KEEI regional mix. Increment by technology.
tech=pd.read_csv(OUT / "regions_2024.csv").query("province!='전국'").merge(regions[['province','zone']],validate='many_to_one')
mat=tech.pivot(index='province',columns='technology',values='generation_MWh').fillna(0)
assert mat.shape==(17,6)
# begin shares
mix=base[['solar_electricity','wind_electricity']].astype(float).to_numpy()
mix=mix/mix.sum()
# end
# Anchor the national solar, wind and hydro totals to OWID, and use the
# domestic residual mix only for the remaining renewable sources.
anchor={'태양광':base.solar_electricity,'풍력':base.wind_electricity,'수력':base.hydro_electricity}
other=mat.drop(columns=list(anchor))
future=(R-sum(anchor.values()))*other/other.values.sum()
for k,v in anchor.items():
    future[k]=v*mat[k]/mat[k].sum()
assert np.isclose(future.values.sum(),R)
baseline=future.copy()
save(future.assign(zone=regions.set_index('province').zone,year=2025).reset_index(),'province_base_TWh')
# begin distribute
for k,v in zip(['태양광','풍력'],mix):
    future[k]+=F*v*mat[k]/mat[k].sum()
# end
assert np.isclose(future.values.sum(),R+F)
np.testing.assert_allclose(future[['태양광','풍력']].sum(),[anchor['태양광'],anchor['풍력']]+F*mix)
zone_key=regions.set_index('province').zone
def aggregate(x):
    return x.groupby(zone_key).sum()
def summarize(x,y):
    result=pd.DataFrame(dict(zone=x.index,observed_pct=x.sum(axis=1)/x.values.sum()*100,
        observed_top=x.idxmax(axis=1),year=end,TWh=y.sum(axis=1),share=y.sum(axis=1)/(F+R)*100,
        top=y.idxmax(axis=1),top_pct=y.max(axis=1)/y.sum(axis=1)*100)).reset_index(drop=True)
    return result.sort_values('share',ascending=False)
z=summarize(aggregate(mat),aggregate(future))
assert len(z)==6 and np.isclose(z.share.sum(),100)
save(z,'zones');save(summarize(mat,future).rename(columns={'zone':'province'}),'provinces')
save(future.assign(zone=zone_key,year=end).reset_index(),'province_mix_TWh')

params=pd.read_csv(ROOT / "assumptions.csv").set_index('param_id')
def param(key,case='base'):
    return float(params.loc[key,case])
life=int(param('lifetime_solar_wind'))
blife=int(param('lifetime_bess'))
cf=np.array([param('cf_solar'),param('cf_wind_onshore')])/100
# MW to TWh at full-year equivalent generation, using net yields as proxies
mw_per_twh=mix*1e6/(8760*cf)
forecast=pd.read_csv(ROOT / "C_renewable_forecast.csv").query("unit=='MW'").set_index('year')
delta=(forecast.solar+forecast.wind).diff(14).loc[2038]
b_ratio=pd.read_csv(ROOT / "C_storage_plan.csv").set_index('year').national_required_MW.loc[2038]/delta
# Gross commissioning incl. renewal of post-2025 plants. Existing fleet held constant.
def installation(mw_per_twh):
    cap_rows=[]
    for limit in [8000,11000,np.inf]:
        fleet=0
        commissioned=[]
        for t in range(n):
            due=commissioned[t-life] if t>=life else 0
            new=max(0,min(step*mw_per_twh.sum(),limit-due,F*mw_per_twh.sum()-fleet))
            fleet+=new
            commissioned.append(due+new)
            assert due+new <= limit+1e-7
            cap_rows.append([2026+t,limit,due,new,max(0,F-fleet/mw_per_twh.sum())])
    return pd.DataFrame(cap_rows,columns=['year','cap_MW','renewal_MW','new_MW','remaining_TWh'])

caps=installation(mw_per_twh)
save(caps,'install_limits')
sites, factors, wanted, existing, old, revised = allocate(
    OUT, aggregate(baseline), aggregate(future), F, params)
save(sites.reset_index(), "mix_zones")
# begin capacity
increment = (revised - existing).sum().to_numpy()
adjusted_mw = increment * 1e6 / (8760 * factors)
area_km2 = adjusted_mw[0] * 8611 / 1e6
# end
np.testing.assert_allclose(increment.sum(), F)
np.testing.assert_allclose((old-existing).sum().to_numpy(), np.r_[mix*F, 0], atol=1e-8)
adjusted_caps = installation(adjusted_mw / F)
save(adjusted_caps, "mix_install_limits")
tech_comparison = pd.DataFrame(dict(technology=["태양광","육상풍력","해상풍력"],
    cf=factors, base_TWh=np.r_[mix*F,0], base_MW=np.r_[mw_per_twh*F,0],
    requested_TWh=wanted, adjusted_TWh=increment, adjusted_MW=adjusted_mw))
save(tech_comparison,"mix_capacity")

units=pd.read_csv(OUT / "cost_2024.csv").set_index('technology').loc[['태양광','육상풍력']]
capacity=np.outer(added[:n],mw_per_twh)
build=np.diff(capacity,axis=0,prepend=np.zeros((1,2)))
def renewal(series,interval):
    return sum((np.roll(series,k)*(np.arange(n)>=k) for k in range(interval,n,interval)),np.zeros(n))
# 두 안에서 저장 설비의 연도별 신설·교체 일정을 고정한다.
battery_build = build.sum(axis=1)*b_ratio
def expenses(case, units=units, capacity=capacity, build=build):
    capex=build@units.thousand_KRW_per_kW.to_numpy()/1e6
    om=capacity@(units.annual_om_thousand_KRW_per_project/units.project_MW).to_numpy()/1e9
    rent=capacity@(units.annual_rent_thousand_KRW_per_project/units.project_MW).to_numpy()/1e9
    battery=battery_build*param('capex_bess_6h',case)/1e6
    grid=capex*(8/75)
    cost=pd.DataFrame(dict(generation=capex,repower=renewal(capex,life)*param('repower_cost_ratio',case)/100,
        maintenance=om,land=rent,battery=battery,battery_renewal=renewal(battery,blife),
        grid=grid,grid_renewal=renewal(grid,40),infrastructure_om=battery.cumsum()*.02+grid.cumsum()*.01))
    cost['total']=cost.sum(axis=1)
    return cost
cost=expenses('base')
cumulative=cost.cumsum()
assert np.isclose(cumulative.total.iloc[-1],cost.total.sum())
save(pd.concat([pd.DataFrame(dict(year=years[:n],solar_MW=capacity[:,0],wind_MW=capacity[:,1],
    battery_MW=capacity.sum(axis=1)*b_ratio)),cost,cumulative.add_prefix('cum_')],axis=1),'cost_trillion_KRW')
# KEEI 비용 조사 p.46, 해상 100 MW. 설치비 범위 하단, 운영·임대는 사업당 천 원.
off_units = units.copy()
off_units.loc["해상풍력"] = [100, param("capex_wind_offshore_fixed"), 12506916, 549000]
adj_capacity = np.outer(added[:n] / F, adjusted_mw)
adj_build = np.diff(adj_capacity, axis=0, prepend=np.zeros((1,3)))
adj_cost = expenses("base", off_units, adj_capacity, adj_build)
save(pd.concat([pd.DataFrame(dict(year=years[:n],solar_MW=adj_capacity[:,0],
    wind_MW=adj_capacity[:,1], offshore_MW=adj_capacity[:,2], battery_MW=capacity.sum(axis=1)*b_ratio)),
    adj_cost, adj_cost.cumsum().add_prefix("cum_")],axis=1), "mix_cost_trillion_KRW")
cases={k:expenses(k).total.sum() for k in ['low','base','high']}
save(pd.DataFrame([dict(case=k,bess_million_KRW_MW=param('capex_bess_6h',k),
    repower_pct=param('repower_cost_ratio',k),trillion_KRW=v) for k,v in cases.items()]),'cost_range')
# 2025 hourly shapes scaled separately to the annual target, not a dispatch forecast.
h=pd.read_csv(ROOT / "AC_hourly_2025.csv")
assert len(h)==len(h.drop_duplicates(['date','hour_end']))==8760
def profile(s,twh):
    return s.to_numpy()*twh*1000/s.sum()
load=profile(h.demand_MWh,T)
solar,wind=base.solar_electricity,base.wind_electricity
supply=(profile(h.solar_MWh,solar+F*mix[0])+profile(h.wind_MWh,wind+F*mix[1])+
        profile(h.nuclear_MWh,N)+(R-solar-wind)*1000/8760)
assert abs(load.sum()-supply.sum())<1e-6
power=capacity[-1].sum()*b_ratio/1000
energy=power*param('bess_duration')
eta=param('rte_bess')/100
trace=dispatch(load,supply,power,energy,eta)
balances=hourly_cases(h,load,supply,sites,factors,existing,old,revised,total,power,energy,eta,save)
hourly=h[['date','hour_end']].copy()
hourly['load_GW']=load
hourly['generation_GW']=supply
hourly[trace.columns]=trace
hourly['served_available_GW']=supply+hourly.discharge_GW-hourly.charge_GW
save(hourly,'hourly')
peak=hourly.loc[hourly.shortfall_GW.idxmax()]
day=hourly[hourly.date==peak.date]
summary=dict(hours=int((hourly.shortfall_GW>1e-6).sum()),gap=hourly.shortfall_GW.sum()/1000,
    date=peak.date,hour=int(peak.hour_end),peak=peak.shortfall_GW,batteryGW=power)
last=cumulative.iloc[-1]
amounts={'발전설비 신설':last.generation,'발전설비 교체':last.repower,'발전소 운영·임대':last.maintenance+last.land,
         '저장장치 신설·교체':last.battery+last.battery_renewal,'송전망 신설·교체':last.grid+last.grid_renewal,
         '저장·송전 운영':last.infrastructure_om}
assert np.isclose(sum(amounts.values()),last.total)
# The nominal calculation consumes the schedule just written above.
import runpy
nominal = runpy.run_path(str(Path(__file__).with_name("nominal.py")))
nominal["result"], nominal["details"], _ = nominal["calculate"]()
adj_prices = nominal["calculate"]("mix_")[0]

# begin wind
def wind_comparison(wind_fraction):
    # 추가 발전량을 나눈 뒤 이용률로 설비 용량을 역산한다.
    shares = np.array([1 - wind_fraction, wind_fraction])
    target = F * shares
    required_mw = target * 1e6 / (8760 * cf)
    full_year = 2025 + int(np.ceil(target.sum() / step))
    fleet = np.outer(added / F, required_mw)
    builds = np.diff(fleet, axis=0, prepend=np.zeros((1, 2)))
    # 저장장치 일정은 기준안과 동일하다. 송전비는 발전 신설비에 연동한다.
    real = expenses("base", units, fleet, builds)
    real["solar_MW"], real["wind_MW"] = fleet.T
    real.index = pd.Index(years, name="year")
    _, prices, _ = nominal["price_schedule"](real)
    gaps = installation(required_mw / F).query("year == @full_year")
    return dict(
        wind_pct=wind_fraction * 100, solar_TWh=target[0], wind_TWh=target[1],
        solar_GW=required_mw[0] / 1000, wind_GW=required_mw[1] / 1000,
        full_year=full_year, real_trillion=real.total.sum(),
        nominal_trillion=prices.nominal.sum(),
        wage_extra=prices.wage_extra.sum(), price_extra=prices.price_extra.sum(),
        gap_8_TWh=gaps.remaining_TWh.iloc[0], gap_11_TWh=gaps.remaining_TWh.iloc[1]
    ), real.join(prices[["labor_2024", "nominal"]]).assign(wind_pct=100 * wind_fraction)


outputs = [wind_comparison(w) for w in (mix[1], 0.30, 0.60, 0.90)]
wind_cases = pd.DataFrame([row for row, schedule in outputs])
wind_yearly = pd.concat([schedule for row, schedule in outputs]).reset_index()
# end
np.testing.assert_allclose(wind_cases.solar_TWh + wind_cases.wind_TWh, F)
np.testing.assert_allclose(wind_cases.real_trillion + wind_cases.wage_extra +
                           wind_cases.price_extra, wind_cases.nominal_trillion)
np.testing.assert_allclose(wind_cases.iloc[0].nominal_trillion, nominal["result"]["last"]["cum_nominal"])
save(wind_cases, "wind_shares")
save(wind_yearly, "wind_shares_yearly")
wind_potential = pd.read_csv(OUT / "market_potential_2020_GWh.csv").onshore.sum() / 1000

base_supply = (profile(h.solar_MWh, solar) + profile(h.wind_MWh, wind)
               + profile(h.nuclear_MWh, N) + (R - solar - wind) * 1000 / 8760)
zero_scenarios, zero_curves = zero_shortfall_scenarios(
    h, load, base_supply, F, step, factors, np.r_[mix, 0.0], increment / F,
    b_ratio, off_units, params, nominal, save)
assert abs(zero_scenarios[0]["parity_real"] - float(cumulative.total.iloc[-1])) < 1e-4
assert abs(zero_scenarios[0]["parity_nominal"] - float(nominal["result"]["last"]["cum_nominal"])) < 1e-3
assert abs(zero_scenarios[1]["parity_real"] - float(adj_cost.total.sum())) < 1e-4
assert abs(zero_scenarios[1]["parity_nominal"] - float(adj_prices["last"]["cum_nominal"])) < 1e-3
comparison = dict(sites=records(sites.reset_index()), tech=records(tech_comparison), balances=balances,
    base_area=mw_per_twh[0]*F*8611/1e6, adjusted_area=area_km2, adjusted_prices=adj_prices["last"],
    base_equiv=sites.loc[HONAM, "base_solar_TWh"]*1000/(8760*factors[0]),
    area_range=[[mw * density / 100 for density in (1.,1.32)] for mw in [mw_per_twh[0]*F, adjusted_mw[0]]],
    limits=records(adjusted_caps.query("year==@end")),
    honam=sites.loc[HONAM].to_dict(), efficiency=eta, duration=energy/power)
guide = {filename: Path(__file__).with_name(filename).read_text()
         for filename in ["prepare.py","figures.py","nominal.py","extract_v2.py","mix_comparison.py","check_mix.py"]}
deck_charts = charts(OUT, kr, country, annual, z, zone_key, m, nominal['details'], day,
                     zero_scenarios, zero_curves)
for key in ("capacity", "cost"):
    body = wind_bars(wind_cases, key)
    deck_charts["wind_" + key] = f'<svg viewBox="0 0 1100 500">{body}</svg>'
print(json.dumps(dict(guide=guide,windCases=records(wind_cases),windPotential=wind_potential,comparison=comparison,zeroScenarios=zero_scenarios,prices=nominal["result"],zones=records(zones),regional=records(z),metrics=m,windows=records(sensitivity),
    amounts=amounts,cases=cases,hourly=summary,mix=mix.tolist(),limits=records(caps.query('year==@end')),
    codes={**{k:snippet(k) for k in ["wind","zones","trend","year","shares","distribute","capacity"]},
           **{k:snippet(k, "mix_comparison.py") for k in ["allocation","storage","network","zero"]},
           "shortfall":snippet("shortfall","mix_comparison.py"), "nominal":snippet("nominal","nominal.py")},
    charts=deck_charts),
    ensure_ascii=False,allow_nan=False))
