"""Recalculate notebook cells and build the presentation from the verified outputs."""
from contextlib import redirect_stdout
from io import StringIO
import json
from pathlib import Path
from textwrap import dedent

from figures import MINT, ORANGE, PAPER, label, legend, observed_charts, plot

notebook = json.loads(Path("demand.ipynb").read_text())
cells = {}
scope = {}
for cell in notebook["cells"]:
    if cell["cell_type"] != "code":
        continue
    source = "".join(cell["source"])
    saved = "".join("".join(o["text"]) for o in cell["outputs"] if o.get("name") == "stdout")
    capture = StringIO()
    with redirect_stdout(capture):
        exec(compile(source, "demand.ipynb#" + cell["id"], "exec"), scope)
    if cell["execution_count"] != len(cells) + 1 or capture.getvalue().strip() != saved.strip():
        raise ValueError(f'{cell["id"]} 셀이 바뀌었습니다. demand.ipynb 전체를 다시 실행하세요.')
    cells[cell["id"]] = dict(source=source, output="\n".join(line.rstrip() for line in saved.strip().splitlines()),
                             number=cell["execution_count"])

pd = scope["pd"]
out = scope["v2"]
kr = scope["kr"]
green = scope["green"]
sales = scope["sales"]
trend = scope["trend"]
charts = {}


def save(name, w, h, drawing):
    charts[name] = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{drawing}</svg>'


country = pd.read_csv(out / "generation_TWh.csv")
observed_charts(out, kr, country, save)
history = legend([(98, PAPER, "연간 전력소비량 (TWh)", "")])
history += plot(sales.index.tolist(), [(sales.to_numpy(), PAPER, "")],
                [2015, 2018, 2021, 2025], [0, 200, 400, 600], 1100, 530, mode="history")
save("history", 1100, 530, history)
renewable = legend([(98, MINT, "재생발전량 (TWh)", "")])
renewable += plot(kr.index.tolist(), [(green.to_numpy(), MINT, "")],
                  [2015, 2018, 2020, 2023, 2025], [0, 20, 40, 60, 80], 820, 475, mode="history")
save("trend", 820, 475, renewable)
growth = legend([(117, ORANGE, "전력소비 증가", "16 9"), (460, MINT, "재생발전 증가", "")])
growth += label(1124, 40, "2025년 대비 증가량 (TWh)", anchor="end")
displayed = trend.query("year >= 2050")
growth += plot(displayed.year.tolist(), [(displayed.consumption_growth_TWh.to_numpy(), ORANGE, "16 9"),
                                       (displayed.renewable_growth_TWh.to_numpy(), MINT, "")],
               [2050, 2100, 2200, 2300], [0, 600, 1200, 1800, 2400], 1190, 575)
save("growth", 1190, 575, growth)
zone_code = dedent("""\
    regions = pd.read_csv(data / "B_region.csv")
    g = regions.groupby("zone")
    total = g.consumption_GWh.sum()
    people = g.population.sum()
    per = total * 1_000_000 / people
    """)
exec(zone_code, scope)
zone_renew = scope["g"].renewable_GWh.sum()
zones = pd.DataFrame(dict(total=scope["total"], per=scope["per"], renew=zone_renew,
                          ratio=100 * zone_renew / scope["total"])).reset_index()
base = scope["base"]
prices = scope["prices"]
ghg = pd.read_csv(out / "raw" / "owid.csv", usecols=["iso_code", "year", "greenhouse_gas_emissions"])
ghg_mt = ghg.query("iso_code == 'KOR' and year == 2025").greenhouse_gas_emissions.iloc[0]
print(json.dumps(dict(
    codes=dict(zones=zone_code), zones=zones.to_dict("records"), charts=charts,
    metrics=dict(ghg_mt=ghg_mt, fossil_TWh=scope["fossil"], fossil_share=100*scope["fossil"]/base.electricity_generation,
                 TWh_per_year=scope["renew"]),
    demand=dict(cells=cells, rows=scope["summary"].reset_index().to_dict("records"), sales=scope["sales_step"],
                renew=scope["renew"], currentSales=sales[2025], previousSales=sales[2020],
                gap=trend.set_index("year").at[2102, "fossil_needed_TWh"], cpi=prices["cpi"], wage=prices["wage"])
), ensure_ascii=False))
