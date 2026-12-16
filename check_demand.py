"""Recalculate notebook cells and build the presentation from the verified outputs."""
from contextlib import redirect_stdout
from io import StringIO
import json
from pathlib import Path
from textwrap import dedent

from figures import MINT, ORANGE, fuel_chart, label, legend, plot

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


fuel_chart(kr, save)
comparison = legend([(98, MINT, "재생발전량", ""), (382, ORANGE, "전력 소비량", "16 9")])
comparison += label(754, 40, "TWh", anchor="end")
comparison += plot(sales.index.tolist(), [(green.to_numpy(), MINT, ""), (sales.to_numpy(), ORANGE, "16 9")],
                   [2015, 2018, 2020, 2023, 2025], [0, 100, 200, 300, 400, 500, 600], 820, 475, mode="history")
save("trendWithConsumption", 820, 475, comparison)
growth = legend([(117, ORANGE, "전력소비 증가", "16 9"), (460, MINT, "재생발전 증가", "")])
growth += label(1124, 40, "2025년 대비 증가량 (TWh)", anchor="end")
displayed = trend.query("year >= 2050")
growth += plot(displayed.year.tolist(), [(displayed.consumption_growth_TWh.to_numpy(), ORANGE, "16 9"),
                                       (displayed.renewable_growth_TWh.to_numpy(), MINT, "")],
               [2050, 2100, 2200, 2300], [0, 600, 1200, 1800, 2400], 1190, 575)
save("growth", 1190, 575, growth)
base = scope["base"]
prices = scope["prices"]
cols = ["iso_code", "year", "greenhouse_gas_emissions"]
ghg = pd.read_csv(out / "raw" / "owid.csv", usecols=cols)
korea = ghg.query("iso_code == 'KOR' and year == 2025")
ghg_mt = korea.greenhouse_gas_emissions.iloc[0]
module = Path("nominal.py").read_text()
def excerpt(first, last):
    start = module.index(first)
    end = module.index(last, start) + len(last)
    return dedent(module[start:end]).strip()

indices = excerpt("DATA = Path", '["value"]')
factors = excerpt("    def annual_rate", "wage_index = factor(wage, 2020)")
print(json.dumps(dict(
    codes=dict(indices=indices, factors=factors), charts=charts,
    metrics=dict(ghg_mt=ghg_mt, fossil_TWh=scope["fossil"], fossil_share=100*scope["fossil"]/base.electricity_generation),
    demand=dict(cells=cells, rows=scope["summary"].reset_index().to_dict("records"), sales=scope["sales_step"],
                renew=scope["renew"], currentSales=sales[2025], previousSales=sales[2020],
                cpi=prices["cpi"], wage=prices["wage"])
), ensure_ascii=False))
