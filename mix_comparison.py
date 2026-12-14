"""2025년 전국 거래 패턴과 2020년 권역별 시장잠재량으로 두 배분안을 비교한다.
prepare.py에서 호출한다. 에너지는 TWh, 시간당 출력은 GW, 저장 잔량은 GWh.
"""
import numpy as np
import pandas as pd

TECH = ["solar", "onshore", "offshore"]
HONAM = "전라권"


def allocate(out, base, original, target, params):
    """KEEI 에너지포커스 2022 겨울호 표 2. 수도권 해상은 소계를 한 번만 쓴다."""
    potential = pd.read_csv(out / "market_potential_2020_GWh.csv", index_col="zone") / 1000
    np.testing.assert_allclose(potential.sum(), [494.507, 52.274, 119.139])
    # 기존 풍력 통계에는 육·해상 구분이 없어 권역 내 잠재량 비율로 나눈다.
    existing = potential.copy()
    existing.solar = base["태양광"]
    offshore_share = potential.offshore / (potential.onshore + potential.offshore)
    existing.offshore = base["풍력"] * offshore_share
    existing.onshore = base["풍력"] - existing.offshore
    other = base.drop(columns=["태양광", "풍력"]).sum(axis=1)
    old = existing.copy()
    old.solar = original["태양광"]
    old.onshore += original["풍력"] - base["풍력"]
    cf = np.array([float(params.loc["cf_" + key, "base"])
                   for key in ("solar", "wind_onshore", "wind_offshore")]) / 100
    # begin allocation
    weights = params.loc["re_new_tech_mix", "base"]
    mix = np.array(weights.split(":"), dtype=float) / 100
    wanted = target * (mix * cf) / (mix @ cf)
    room = (potential - existing).clip(lower=0)
    accepted = np.minimum(wanted, room.sum().to_numpy())
    accepted[0] += target - accepted.sum()
    assert (accepted <= room.sum().to_numpy() + 1e-8).all()
    revised = existing + room / room.sum() * accepted
    # end
    np.testing.assert_allclose(mix.sum(), 1)
    assert (revised <= potential + 1e-8).all().all()
    assert (revised >= existing - 1e-8).all().all()
    rows = pd.DataFrame({"other_TWh": other})
    for key, frame in [("potential", potential), ("existing", existing),
                       ("base", old), ("adjusted", revised)]:
        for tech in TECH:
            rows[f"{key}_{tech}_TWh"] = frame[tech]
        if key != "potential":
            rows[f"{key}_total_TWh"] = frame.sum(axis=1) + other
    np.testing.assert_allclose(rows.base_total_TWh, original.sum(axis=1).loc[rows.index])
    return rows, cf, wanted, existing, old, revised


def dispatch(load, supply, power, energy, eta):
    """각 시점은 1시간. 충전할 때만 왕복 손실을 반영한다."""
    # begin storage
    soc = 0
    trace = []
    for demand, gen in zip(load, supply):
        charge = min(power, max(0, gen-demand), (energy-soc)/eta)
        discharge = min(power, max(0, demand-gen), soc)
        soc += charge*eta - discharge
        gap = max(0, demand-gen-discharge)
        trace.append((charge, discharge, soc, gap))
    # end
    result = pd.DataFrame(trace, columns=["charge_GW","discharge_GW","soc_GWh","shortfall_GW"])
    result["spill_GW"] = np.maximum(0, supply - load - result.charge_GW)
    assert result.soc_GWh.between(-1e-8, energy+1e-8).all()
    np.testing.assert_allclose(supply + result.discharge_GW + result.shortfall_GW,
                               load + result.charge_GW + result.spill_GW)
    np.testing.assert_allclose(np.diff(np.r_[0, result.soc_GWh]),
                               eta*result.charge_GW - result.discharge_GW, atol=1e-8)
    return result


def offshore_pattern(wind, cf):
    """풍력 거래 패턴을 해상 정격 1 GW 기준으로 환산한다. 정격 초과분은 재배분한다."""
    shape = wind / wind.mean()
    low, high = 0., 1.
    for _ in range(60):
        scale = (low + high) / 2
        if np.minimum(shape * scale, 1).mean() < cf:
            low = scale
        else:
            high = scale
    profile = np.minimum(shape * high, 1)
    np.testing.assert_allclose(profile.mean(), cf)
    return profile / profile.sum() * 1000


def hourly_cases(h, load, original_supply, rows, cf, existing, old, revised,
                 consumption, power, energy, eta, save):
    # 한 열의 연간 합계는 1 TWh = 1,000 GWh. 기존 풍력은 원래의 모양을 유지한다.
    solar = h.solar_MWh.to_numpy()
    wind = h.wind_MWh.to_numpy()
    shapes = np.column_stack((solar/solar.sum()*1000, wind/wind.sum()*1000,
                              offshore_pattern(wind, cf[2])))
    local_load = load * consumption[HONAM] / consumption.sum()
    night = ((h.hour_end <= 6) | (h.hour_end >= 19)).to_numpy()
    winter = pd.to_datetime(h.date).dt.month.isin([12, 1, 2]).to_numpy()
    series = h[["date", "hour_end"]].copy()
    series["load_GW"] = load
    series["local_load_GW"] = local_load
    stats = []
    for case, frame in [("base", old), ("adjusted", revised)]:
        # begin network
        change = (frame - old).sum().to_numpy()
        supply = original_supply + shapes @ change
        local = shapes @ frame.loc[HONAM].to_numpy()
        local += (shapes[:, 1] - shapes[:, 2]) * existing.offshore[HONAM]
        local += rows.other_TWh[HONAM] * 1000 / 8760
        exports = np.maximum(0, local - local_load)
        for limit in [np.inf, 20, 10]:
            blocked = np.maximum(0, exports - limit)
            net = supply - blocked
            run = dispatch(load, net, power, energy, eta)
            # end
            # begin shortfall
            gap = run.shortfall_GW.to_numpy()
            total_gap = gap.sum() / 1000
            night_gap = gap[night].sum() / 1000
            # end
            assert (exports - blocked <= limit + 1e-8).all()
            np.testing.assert_allclose(supply.sum(), load.sum())
            np.testing.assert_allclose(local.sum()/1000, rows.loc[HONAM, case+"_total_TWh"])
            np.testing.assert_allclose(gap.sum(), blocked.sum() + run.spill_GW.sum()
                                       + run.charge_GW.sum()*(1-eta) + run.soc_GWh.iloc[-1])
            label = "open" if np.isinf(limit) else str(limit)
            prefix = case + "_" + label + "_"
            series[prefix+"blocked_GW"] = blocked
            series[prefix+"gap_GW"] = gap
            if label == "open":
                series[case+"_generation_GW"] = supply
                series[case+"_export_need_GW"] = exports
                series[case+"_soc_GWh"] = run.soc_GWh
            stats.append(dict(case=case, limit_GW=label, gap_TWh=total_gap,
                night_TWh=night_gap, winter_TWh=gap[winter].sum()/1000,
                hours=int((gap>1e-6).sum()), peak_GW=gap.max(),
                peak_export_GW=exports.max(), blocked_TWh=blocked.sum()/1000,
                blocked_hours=int((blocked>1e-6).sum()), spill_TWh=run.spill_GW.sum()/1000,
                day_spill_TWh=run.spill_GW[~night].sum()/1000, end_GWh=run.soc_GWh.iloc[-1]))
    save(series, "mix_hourly")
    save(pd.DataFrame(stats), "mix_balance")
    return stats


def zero_shortfall_scenarios(h, load, base_supply, F, step, factors, base_shares,
                             adj_shares, b_ratio, off_units, params, nominal_mod, save):
    """순환 8,760시간 모의실험으로 부족량 0시간 달성 연도와 누적 지출을 3개 시나리오별로 재계산한다."""
    s_raw = h.solar_MWh.to_numpy(dtype=float)
    w_raw = h.wind_MWh.to_numpy(dtype=float)
    shapes = np.column_stack((s_raw / s_raw.sum() * 1000.0,
                              w_raw / w_raw.sum() * 1000.0,
                              offshore_pattern(w_raw, factors[2])))
    load_l = load.tolist()
    dur = float(params.loc["bess_duration", "base"])
    eta = float(params.loc["rte_bess", "base"]) / 100.0
    life = int(float(params.loc["lifetime_solar_wind", "base"]))
    blife = int(float(params.loc["lifetime_bess", "base"]))
    bess_capex = float(params.loc["capex_bess_6h", "base"])
    repower_pct = float(params.loc["repower_cost_ratio", "base"]) / 100.0

    base_mw_per_twh = float((base_shares * 1e6 / (8760.0 * factors)).sum())
    bess_mw_per_twh = base_mw_per_twh * b_ratio

    cpi = nominal_mod["cpi"]
    wage = nominal_mod["wage"]
    inputs = nominal_mod["inputs"]
    cpi_r = float((cpi[2025] / cpi[2020]) ** (1.0 / 5.0) - 1.0)
    wage_r = float((wage[2025] / wage[2020]) ** (1.0 / 5.0) - 1.0)
    pv_lab = float((inputs.solar_civil + inputs.solar_structure + inputs.solar_electrical) * inputs.construction_ratio)

    # begin zero
    def cyclic_gap(added_twh, shares):
        sup = (base_supply + shapes @ (added_twh * shares)).tolist()
        power_gw = added_twh * bess_mw_per_twh / 1000.0
        energy_gwh = power_gw * dur
        soc, inv_eta = 0.0, 1.0 / eta
        for _ in range(2):
            hours, gap_gwh, peak_gw = 0, 0.0, 0.0
            for i in range(8760):
                diff = sup[i] - load_l[i]
                if diff >= 0.0:
                    ch = diff if diff < power_gw else power_gw
                    rem = (energy_gwh - soc) * inv_eta
                    if rem < ch:
                        ch = rem
                    soc += ch * eta
                else:
                    need = -diff
                    di = need if need < power_gw else power_gw
                    if soc < di:
                        di = soc
                    soc -= di
                    sf = need - di
                    if sf > 1e-6:
                        hours += 1
                        gap_gwh += sf
                        if sf > peak_gw:
                            peak_gw = sf
        return hours, gap_gwh / 1000.0, peak_gw
    # end

    def scenario_cost(target_twh, shares):
        mw_per_twh = shares * 1e6 / (8760.0 * factors)
        n = int(np.ceil(target_twh / step))
        yrs = np.arange(2026, 2026 + n)
        added = np.minimum(step * np.arange(1, n + 1), target_twh)
        cap = np.outer(added, mw_per_twh)
        bld = np.diff(cap, axis=0, prepend=np.zeros((1, 3)))
        batt_bld = np.diff(added, prepend=0.0) * bess_mw_per_twh

        def ren(series, interval):
            return sum((np.roll(series, k) * (np.arange(n) >= k) for k in range(interval, n, interval)), np.zeros(n))

        capex = bld @ off_units.thousand_KRW_per_kW.to_numpy() / 1e6
        repower = ren(capex, life) * repower_pct
        om = cap @ (off_units.annual_om_thousand_KRW_per_project / off_units.project_MW).to_numpy() / 1e9
        land = cap @ (off_units.annual_rent_thousand_KRW_per_project / off_units.project_MW).to_numpy() / 1e9
        batt = batt_bld * bess_capex / 1e6
        batt_ren = ren(batt, blife)
        grid = capex * (8.0 / 75.0)
        grid_ren = ren(grid, 40)
        infra_om = batt.cumsum() * 0.02 + grid.cumsum() * 0.01
        real_tot = capex + repower + om + land + batt + batt_ren + grid + grid_ren + infra_om

        new_lab = (bld[:, 0] * pv_lab + bld[:, 1] * float(inputs.wind_direct)) / 1e6
        lab_share = float(new_lab[0] / capex[0])
        rep_lab = repower * lab_share
        safety = (cap[:, 0] * float(inputs.solar_safety) / float(off_units.loc["태양광", "project_MW"])
                  + cap[:, 1] * float(inputs.wind_safety) / float(off_units.loc["육상풍력", "project_MW"])) / 1e9
        grid_lab = (grid + grid_ren) * float(inputs.construction_ratio)
        labor = new_lab + rep_lab + safety + grid_lab
        other = real_tot - labor

        pf = float(cpi[2025] / cpi[2024]) * (1.0 + cpi_r) ** (yrs - 2025)
        wf = float(wage[2025] / wage[2024]) * (1.0 + wage_r) ** (yrs - 2025)
        nom = labor * wf + other * pf
        return dict(
            years=int(n), real=float(real_tot.sum()), nominal=float(nom.sum()),
            gen_repower=float((capex + repower).sum()), bess=float((batt + batt_ren).sum()),
            om_land=float((om + land).sum()), grid_infra=float((grid + grid_ren + infra_om).sum()),
            labor_2024=float(labor.sum()),
        )

    specs = [
        ("base", "기존안", "기존안 (해상 0%)", base_shares),
        ("adjusted", "조정안", "조정안 (해상 31.2%)", adj_shares),
    ]
    results, curves, rows = [], [], []
    for sid, name, button, shares in specs:
        p_hrs, p_gap, p_peak = cyclic_gap(F, shares)
        lo, hi = 1.0, 5.0
        for _ in range(45):
            mid = 0.5 * (lo + hi)
            if cyclic_gap(F * mid, shares)[0] == 0:
                hi = mid
            else:
                lo = mid
        z_twh = float(F * hi)
        assert cyclic_gap(z_twh, shares)[0] == 0
        z_year = 2025 + int(np.ceil(z_twh / step))
        mw_per_twh = shares * 1e6 / (8760.0 * factors)
        z_mw = z_twh * mw_per_twh
        z_year_gw = 2025 + int(np.ceil(z_mw.sum() / (step * base_mw_per_twh)))
        p_cost = scenario_cost(F, shares)
        z_cost = scenario_cost(z_twh, shares)
        z_area = float(z_mw[0] * 8611.0 / 1e6)

        sample_yrs = sorted(set(list(range(2060, 2246, 5)) + [2102, z_year, 2245]))
        gaps = []
        for y in sample_yrs:
            add_y = min(step * (y - 2025), z_twh)
            gaps.append(float(cyclic_gap(add_y, shares)[1]))
        curves.append(dict(id=sid, name=name, years=sample_yrs, gaps=gaps, zero_year=z_year))

        entry = dict(
            id=sid, name=name, button=button,
            twh_pct=[float(x * 100.0) for x in shares],
            parity_gap_TWh=float(p_gap), parity_hours=int(p_hrs), parity_peak_GW=float(p_peak),
            parity_real=p_cost["real"], parity_nominal=p_cost["nominal"],
            zero_year=z_year, zero_year_gw=z_year_gw,
            overbuild_x=float(hi), zero_twh=z_twh,
            total_gw=float(z_mw.sum() / 1000.0), solar_gw=float(z_mw[0] / 1000.0),
            onshore_gw=float(z_mw[1] / 1000.0), offshore_gw=float(z_mw[2] / 1000.0),
            bess_gw=float(z_twh * bess_mw_per_twh / 1000.0),
            area_km2=z_area, seoul_x=float(z_area / 605.2),
            real_total=z_cost["real"], nominal_total=z_cost["nominal"],
            gen_repower=z_cost["gen_repower"], bess_cost=z_cost["bess"],
            om_land=z_cost["om_land"], grid_infra=z_cost["grid_infra"],
            real_ratio=float(z_cost["real"] / p_cost["real"]),
        )
        results.append(entry)
        rows.append(dict(
            scenario=sid, name=name,
            solar_twh_pct=shares[0] * 100.0, onshore_twh_pct=shares[1] * 100.0, offshore_twh_pct=shares[2] * 100.0,
            parity_gap_TWh=p_gap, parity_real_trillion=p_cost["real"], parity_nominal_trillion=p_cost["nominal"],
            zero_year=z_year, zero_year_gw=z_year_gw, overbuild_x=hi, zero_twh=z_twh,
            total_gw=z_mw.sum() / 1000.0, solar_gw=z_mw[0] / 1000.0, offshore_gw=z_mw[2] / 1000.0,
            area_km2=z_area, real_trillion=z_cost["real"], nominal_trillion=z_cost["nominal"],
        ))

    base_yr = results[0]["zero_year"]
    base_real = results[0]["real_total"]
    base_area = results[0]["area_km2"]
    for r in results:
        r["saved_years"] = int(base_yr - r["zero_year"])
        r["real_diff"] = float(r["real_total"] - base_real)
        r["area_cut_pct"] = float((1.0 - r["area_km2"] / base_area) * 100.0)
    save(pd.DataFrame(rows), "zero_scenarios")
    return results, curves
