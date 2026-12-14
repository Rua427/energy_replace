"""Convert each year's incremental cost from 2024 prices to year-of-payment KRW."""
from pathlib import Path
import numpy as np
import pandas as pd

DATA = Path(__file__).resolve().parents[1] / "data" / "v2"

# 1. Read domestic annual observations and the real cost schedule.
cpi = pd.read_csv(DATA / "cpi.csv", index_col="year")["index_2020_100"]
wage = pd.read_csv(DATA / "wage.csv", index_col="year")["monthly_thousand_KRW"]
inputs = pd.read_csv(DATA / "labor_2024.csv", index_col="item")["value"]
# 두 안의 wind_MW는 육상풍력이다. 해상 인건비는 분리할 근거가 없어 물가로 환산한다.
def calculate(prefix=""):
    real = pd.read_csv(DATA / (prefix+"cost_trillion_KRW.csv"), index_col="year")
    return price_schedule(real, prefix)


def price_schedule(real, prefix=None):
    """연도별 원가에 물가와 임금 지수를 적용한다. prefix를 줄 때만 파일을 쓴다."""
    units = pd.read_csv(DATA / "cost_2024.csv", index_col="technology")
    assert real.index.tolist() == list(range(2026, real.index.max()+1))

    # 2. Split out labor already included in the 2024-price costs.
    mw = real[["solar_MW", "wind_MW"]]
    new_mw = mw.diff().fillna(mw)
    pv_works = inputs.solar_civil + inputs.solar_structure + inputs.solar_electrical
    pv_labor = pv_works * inputs.construction_ratio
    new_labor = (new_mw.solar_MW * pv_labor + new_mw.wind_MW * inputs.wind_direct) / 1e6
    # The same build mix is assumed for replacements.
    labor_share = new_labor / real.generation
    replace_labor = real.repower * labor_share
    safety = (mw.solar_MW * inputs.solar_safety / units.loc["태양광", "project_MW"]
              + mw.wind_MW * inputs.wind_safety / units.loc["육상풍력", "project_MW"]) / 1e9
    grid_labor = (real.grid + real.grid_renewal) * inputs.construction_ratio
    labor = new_labor + replace_labor + safety + grid_labor
    other = real.total - labor
    assert (other >= 0).all() and (safety <= real.maintenance).all()
    assert (0 < labor_share).all() and (labor_share < 1).all()
    np.testing.assert_allclose(labor_share, labor_share.iloc[0], atol=1e-8)

    # 3. Use the 2024 to 2025 observed change, then extend the historical CAGR.
    def annual_rate(series, start):
        return (series[2025] / series[start]) ** (1 / (2025 - start)) - 1

    def factor(series, start):
        rate = annual_rate(series, start)
        return series[2025] / series[2024] * (1 + rate) ** (real.index - 2025)

    price_index = factor(cpi, 2020)
    wage_index = factor(wage, 2020)

    # 4. Apply a single index to each component, then sum the yearly amounts.
    # begin nominal
    labor_paid = labor * wage_index
    other_paid = other * price_index
    nominal = labor_paid + other_paid
    cumulative = nominal.cumsum()
    # end
    price_extra = other_paid - other
    wage_extra = labor_paid - labor
    np.testing.assert_allclose(real.total + price_extra + wage_extra, nominal)
    np.testing.assert_allclose(real.total * price_index + labor * (wage_index-price_index), nominal)

    # 5. Export annual inputs, changes and running totals in trillion KRW.
    details = pd.DataFrame(dict(new_labor=new_labor, replacement_labor=replace_labor,
        safety=safety, grid_labor=grid_labor, labor_2024=labor, other_2024=other,
        total_2024=real.total, price_factor=price_index, wage_factor=wage_index,
        price_extra=price_extra, wage_extra=wage_extra, labor_paid=labor_paid,
        other_paid=other_paid, nominal=nominal, all_cpi=real.total*price_index))
    for name in ['total_2024','labor_2024','price_extra','wage_extra','labor_paid','nominal','all_cpi']:
        details['cum_'+name] = details[name].cumsum()
    if prefix is not None:
        details.to_csv(DATA / (prefix+"nominal_trillion_KRW.csv"), encoding='utf-8-sig', float_format='%.9f')
    scenarios = pd.DataFrame([dict(start=i, cpi_pct=100*annual_rate(cpi,i),
        wage_pct=100*annual_rate(wage,i), nominal=(labor*factor(wage,i)+other*factor(cpi,i)).sum())
        for i in [2020,2022,2024]])
    if prefix is not None:
        scenarios.to_csv(DATA / (prefix+"price_windows.csv"),index=False,encoding='utf-8-sig')
    result = dict(average=nominal.mean(),years=len(real),cpi=annual_rate(cpi,2020)*100,wage=annual_rate(wage,2020)*100,
        last=details.iloc[-1].to_dict(),first=details.iloc[0].to_dict(),
        shares=details[['new_labor','replacement_labor','safety','grid_labor']].sum().tolist(),
        windows=scenarios.to_dict('records'))

    return result, details, scenarios

if __name__ == "__main__":
    result, details, scenarios = calculate()
    print(scenarios.to_string(index=False))
    print(details.iloc[-1].to_string())
