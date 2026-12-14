"""발표의 연간 목표와 추가 분석의 설치·시간별 수급을 CSV로 확인한다."""
from pathlib import Path
import numpy as np
import pandas as pd

from mix_comparison import dispatch

ROOT = Path(__file__).resolve().parents[1] / "data"
OUT = ROOT / "v2"


def check():
    # 9장. 재생발전 증가량을 유지할 때 연간 목표를 처음 채우는 해.
    kr = pd.read_csv(OUT / "generation_TWh.csv").query("iso_code == 'KOR'").set_index("year")
    renewable = kr.renewables_electricity
    step = (renewable[2025] - renewable[2020]) / 5
    target = kr.fossil_electricity[2025]
    year = 2025 + int(np.ceil(target / step))
    assert year == 2102
    print(f"설치 상한 없음  {step:.3f} TWh/년 × {year-2025}년 이내, {year}년 연간 목표 도달")

    # 10장. 추가 발전량 중 태양광 비중과 전라권의 전체 태양광 발전량을 구분한다.
    solar = kr.solar_electricity[2025]
    share = solar / (solar + kr.wind_electricity[2025])
    region = pd.read_csv(OUT / "mix_zones.csv").set_index("zone")
    potential = pd.read_csv(OUT / "market_potential_2020_GWh.csv").set_index("zone") / 1000
    excess = region.base_solar_TWh - potential.solar
    print(f"기존안  태양광 {share:.1%}, 전라권 태양광이 시장잠재량보다 {excess['전라권']:.1f} TWh 많음")

    # 발전량과 설비용량을 서로 환산하고 권역·전원별 한도와 비교한다.
    mix = pd.read_csv(OUT / "mix_capacity.csv")
    np.testing.assert_allclose(mix.base_TWh[0], share * target)
    for key in ("solar", "onshore", "offshore"):
        assert (region[f"adjusted_{key}_TWh"] <= potential.loc[region.index, key] + 1e-8).all()
    for case, name, prefix in [("base", "기존안", ""), ("adjusted", "조정안", "mix_")]:
        added = mix[case+"_MW"] * mix.cf * 8760 / 1e6
        np.testing.assert_allclose(added, mix[case+"_TWh"], atol=1e-8)
        np.testing.assert_allclose(added.sum(), target)
        np.testing.assert_allclose(region[case+"_total_TWh"].sum(), target + renewable[2025])
        cost = pd.read_csv(OUT / (prefix+"nominal_trillion_KRW.csv"))
        nominal = (cost.labor_2024 * cost.wage_factor + cost.other_2024 * cost.price_factor).sum()
        np.testing.assert_allclose(nominal, cost.cum_nominal.iloc[-1])
        print(f"{name}  태양광 {added[0]/target:.1%}, 해상풍력 {added[2]/target:.1%}, 명목 {nominal:,.1f}조 원")
        limits = pd.read_csv(OUT / (prefix+"install_limits.csv"))
        assert (limits.new_MW + limits.renewal_MW <= limits.cap_MW + 1e-7).all()
        remaining = limits.query("year == @year").sort_values("cap_MW").remaining_TWh.to_numpy()
        assert remaining[0] > remaining[1] > 0 and np.isclose(remaining[2], 0)
        print(f"  연간 설치 8 GW, 11 GW, 무제한 순서로 목표 미달 {remaining.round(1)} TWh")

    # 매시간 반출 불가량을 먼저 빼고 배터리 충·방전을 다시 실행한다.
    h = pd.read_csv(OUT / "mix_hourly.csv")
    assert len(h) == 8760 and not h.duplicated(["date", "hour_end"]).any()
    night = (h.hour_end >= 19) | (h.hour_end <= 6)
    original = pd.read_csv(OUT / "hourly.csv")
    np.testing.assert_allclose(h.base_open_gap_GW, original.shortfall_GW)
    params = pd.read_csv(ROOT / "assumptions.csv").set_index("param_id").base
    power = pd.read_csv(OUT / "cost_trillion_KRW.csv").battery_MW.iloc[-1] / 1000
    energy = power * float(params.bess_duration)
    eta = float(params.rte_bess) / 100
    for r in pd.read_csv(OUT / "mix_balance.csv").itertuples():
        case, limit = r.case, r.limit_GW
        maximum = np.inf if limit == "open" else float(limit)
        blocked = np.maximum(0, h[case+"_export_need_GW"] - maximum)
        net = h[case+"_generation_GW"] - blocked
        run = dispatch(h.load_GW, net, power, energy, eta)
        gap = run.shortfall_GW
        np.testing.assert_allclose(gap, h[f"{case}_{limit}_gap_GW"], atol=1e-6)
        np.testing.assert_allclose([gap.sum()/1000, gap[night].sum()/1000, gap.max()],
                                   [r.gap_TWh, r.night_TWh, r.peak_GW], atol=1e-6)
        assert (gap > 1e-6).sum() == r.hours
        label = "기존안" if case == "base" else "조정안"
        cap = "무제한" if limit == "open" else limit + " GW"
        print(f"{label} 반출 {cap}  연간 {r.gap_TWh:.1f} TWh, 야간 {r.night_TWh:.1f} TWh, "
              f"최대 {r.peak_GW:.1f} GW, {r.hours:,}시간 부족")


if __name__ == "__main__":
    check()
