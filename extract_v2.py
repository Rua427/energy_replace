"""Extract the archived public datasets. Run before building when inputs change."""
import hashlib
import logging
import re
from pathlib import Path
import pandas as pd
from pypdf import PdfReader

logging.getLogger("pypdf").setLevel(logging.ERROR)
data = Path(__file__).resolve().parents[1] / 'data'
out = data / "v2"
raw = out / "raw"
sources = {
    'wage_148505.html': 'https://www.index.go.kr/unity/potal/eNara/sub/showStblGams3.do?freq=Y&idx_cd=1485&period=N&stts_cd=148505',
    'cpi_F014901.html': 'https://www.index.go.kr/unity/potal/eNara/sub/showStblGams3.do?freq=Y&idx_cd=F0149&period=N&stts_cd=F014901',
    'labor_rule.html': 'https://www.law.go.kr/LSW/deccInfoP.do?deccSeq=271917&mode=3',
    'owid.csv': 'https://raw.githubusercontent.com/owid/energy-data/master/owid-energy-data.csv',
    'regions.pdf': 'https://kesis.keei.re.kr/boardDownload.es?bid=0015&list_no=2508&seq=2',
    'korea.geojson': 'https://raw.githubusercontent.com/southkorea/southkorea-maps/master/kostat/2018/json/skorea-provinces-2018-geo.json',
    'keei.html': 'https://nkis.re.kr/subject_view1.do?otpId=OTP_0000000000015876&otpSeq=0',
    'cost.pdf': 'https://www.keei.re.kr/boardDownload.es?bid=0001&list_no=124918&seq=1',
}
def save(df, name):
    df.to_csv(out / (name+'.csv'), encoding='utf-8-sig', index=False)

save(pd.DataFrame([dict(file=f,url=url,retrieved_KST='2026-12-13',
    sha256=hashlib.sha256((raw/f).read_bytes()).hexdigest()) for f,url in sources.items()]),'sources')
owid = pd.read_csv(raw/'owid.csv')
cols = ['iso_code','year','electricity_generation']+[k+'_electricity' for k in
    ('coal','gas','oil','fossil','renewables','nuclear','solar','wind','hydro')]
country = owid.query("iso_code in ('KOR','CHN','JPN') and 2015 <= year <= 2025")[cols]
assert len(country)==33 and not country.isna().any().any()
save(country,'generation_TWh')

# Printed p.204, PDF p.218. Dashes retained as missing in the source CSV.
page = PdfReader(raw/'regions.pdf').pages[217].extract_text().splitlines()
provinces = ['전국'] + pd.read_csv(data/'B_region.csv').province.tolist()
assert [s for s in page if s in provinces][:18] == provinces
rows = []
for tech in ['태양광','풍력','수력','해양','바이오','폐기물']:
    values = next(s for s in page if re.match(tech+r'[0-9,]*\s',s)).split()[1:19]
    assert len(values)==18
    for p,x in zip(provinces,values):
        rows.append([2024,p,tech,None if x=='-' else int(x.replace(',',''))])
region=pd.DataFrame(rows,columns=['year','province','technology','generation_MWh'])
pd.testing.assert_frame_equal(region,pd.read_csv(data/'C_region_renewables.csv')[region.columns])
save(region,'regions_2024')

pdf=PdfReader(raw/'cost.pdf')
summary=(raw/'keei.html').read_text()
terms=[]
for tech,size,capex,op,rent,i,j in [('태양광',1,1281,21198,13261,51,55),('육상풍력',40,2910,2033843,209560,52,56)]:
    assert f'{size}MW' in summary and f'{capex:,}천 원/kW' in summary
    assert f'총 운영유지비용(연간) {op:,}' in pdf.pages[i].extract_text()
    assert f'{rent:,}' in pdf.pages[j].extract_text()
    terms.append([tech,size,capex,op,rent])
save(pd.DataFrame(terms,columns=['technology','project_MW','thousand_KRW_per_kW',
    'annual_om_thousand_KRW_per_project','annual_rent_thousand_KRW_per_project']),'cost_2024')

# National indicators, annual tables. Keep the original unit and published change.
def series(file, name):
    table = pd.read_html(raw/file, encoding="utf-8", flavor="lxml")[0]
    labels = table.iloc[:,0].fillna('').str.replace(chr(160),' ')
    selected = table[labels==name] if file.startswith('wage') else table[labels.str.startswith(name)]
    assert len(selected)==1
    result = selected.iloc[0,1:].astype(float)
    result.index = result.index.astype(int)
    return result.rename_axis("year")

wage=pd.DataFrame(dict(monthly_thousand_KRW=series('wage_148505.html','임금총액'),published_yoy_pct=series('wage_148505.html','임금총액 상승률(%)')))
cpi=pd.DataFrame(dict(index_2020_100=series('cpi_F014901.html','소비자물가지수'),
                      published_yoy_pct=series('cpi_F014901.html','소비자물가상승률')))
assert wage.index.tolist()==list(range(2020,2026)) and cpi.index.tolist()==list(range(2016,2026))
save(wage.reset_index(),'wage')
save(cpi.reset_index(),'cpi')

# KEEI tables (printed pages 16, 25, 30-31). Select 1 MW PV, 40 MW wind.
def number(i,label,col):
    line=next(s for s in pdf.pages[i].extract_text().splitlines() if s.startswith(label))
    return int(line[len(label):].replace(',','').split()[col])
ratio=int(re.search(r'2024년도 일반 건설공사의 노무비율은 총공사 금액의 100분의 (\d+)',(raw/'labor_rule.html').read_text()).group(1))/100
labor=pd.DataFrame([
    ['solar_civil',number(37,'토목공사',9),'천원/kW','KEEI p16'],
    ['solar_structure',number(37,'구조물 및 시공',9),'천원/kW','KEEI p16'],
    ['solar_electrical',number(37,'전기자재, 공사',9),'천원/kW','KEEI p16'],
    ['wind_direct',number(46,'직접노무비',-2),'천원/kW','KEEI p25'],
    ['solar_safety',int(re.search(r'1MW\s+전기안전관리 ([\d,]+)',pdf.pages[51].extract_text()).group(1).replace(',','')),'천원/1MW·년','KEEI p30'],
    ['wind_safety',int(re.search(r'40MW\s+전기안전관리자 선임 비용 ([\d,]+)',pdf.pages[52].extract_text()).group(1).replace(',','')),'천원/40MW·년','KEEI p31'],
    ['construction_ratio',ratio,'비율','고용노동부 고시 2023-073 일반 건설공사']
],columns=['item','value','unit','source'])
assert labor.value.tolist()==[25,210,150,618,12338,227592,.27]
save(labor,'labor_2024')
