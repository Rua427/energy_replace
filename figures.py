"""Write standalone SVG charts in Python. Inline copies inherit the deck's Korean font."""
import json
import math
import numpy as np
import pandas as pd

MINT,ORANGE,PAPER,SOFT,BLUE,GRID,BG='#82f1c8','#ffb17b','#f6f7e9','#b6cfcf','#83bafa','#395961','#082933'

def label(x,y,t,color=SOFT,anchor='middle',size=29,weight=500):
    return f'<text x="{x}" y="{y}" fill="{color}" text-anchor="{anchor}" font-size="{size}" font-weight="{weight}">{t}</text>'

def counter_label(x,y,value,digits=1,suffix='',color=SOFT,anchor='middle',size=29,weight=500):
    return (f'<text x="{x}" y="{y}" fill="{color}" text-anchor="{anchor}" font-size="{size}" font-weight="{weight}" '
            f'data-count="{value}" data-digits="{digits}" data-suffix="{suffix}">'
            f'<tspan x="{x}" class="finalValue">{value:,.{digits}f}{suffix}</tspan>'
            f'<tspan x="{x}" class="runningValue" aria-hidden="true"></tspan></text>')

def line(x,y,a,b,c=GRID,w=2,dash=''):
    return f'<line x1="{x}" y1="{y}" x2="{a}" y2="{b}" stroke="{c}" stroke-width="{w}" stroke-dasharray="{dash or "none"}"/>'

def dot(x,y,c,r=9):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}" stroke="{BG}" stroke-width="4"/>'

def legend(items):
    return ''.join(line(x,30,x+53,30,c,8,dash)+label(x+69,40,t,PAPER,'start') for x,c,t,dash in items)

def plot(xs,series,xticks,yticks,width=1100,height=530,unit='',mode='',cross=0):
    a,b=(112 if yticks[-1]>=10000 else 98),width-66
    low,high=height-63,92
    X=lambda x:a+(b-a)*(x-xs[0])/(xs[-1]-xs[0])
    Y=lambda y:low-(low-high)*y/yticks[-1]
    s=''
    if mode=='cross':
        s+=f'<rect x="{a}" y="{high}" width="{X(2025)-a}" height="{low-high}" fill="#16434c"/>'
    for y in yticks:
        s+=line(a,Y(y),b,Y(y))+label(a-19,Y(y)+10,f'{y:,}'+unit,SOFT,'end',27)
    for x in xticks:
        s+=label(X(x),low+47,x)
    if mode=='cross':
        s+=line(X(2025),high,X(2025),low,SOFT,2,'5 7')
        s+=label(X(2025)-12,high+34,'실적',SOFT,'end',25)+label(X(2025)+16,high+34,'추정',SOFT,'start',25)
    for values,color,dash in series:
        pts=[f'{X(x):.1f},{Y(y):.1f}' for x,y in zip(xs,values)]
        if mode=='cost':
            s+=f'<polygon points="{a},{low} {" ".join(pts)} {b},{low}" fill="{color}" opacity=".15"/>'
        if mode=='hour' and color==MINT:
            top=[f'{X(x):.1f},{Y(y):.1f}' for x,y in zip(xs,series[0][0])]
            s+=f'<polygon points="{" ".join(top+pts[::-1])}" fill="{ORANGE}" opacity=".28"/>'
        s+=f'<polyline points="{" ".join(pts)}" stroke="{color}" stroke-dasharray="{dash or "none"}" stroke-width="7" fill="none" stroke-linejoin="round"/>'
        s+=dot(b,Y(values[-1]),color)
        if mode=='history':
            s+=''.join(dot(X(x),Y(y),color,8) for x,y in zip(xs,values))
    if mode=='cross':
        yc=Y(series[0][0][-1]/2)
        s+=line(X(cross),high+62,X(cross),low,PAPER,2,'6 8')
        s+=dot(X(cross),yc,PAPER,14)+label(X(cross),high+42,f'{int(cross)}~{int(cross)+1}년 교차',PAPER,size=32,weight=750)
        for vals,c,_ in series:
            s+=label(b-5,Y(vals[-1])+(-20 if c==MINT else -35),f'{vals[-1]:.1f}%',c,'end',31,750)
    if mode=='hour':
        s+=line(X(22),Y(series[0][0][21]),X(22),Y(series[1][0][21]),ORANGE,6)
        s+=label(X(22),high-21,'22시',ORANGE)
    return s

def map_svg(raw,z,key):
    features=json.loads((raw/'korea.geojson').read_text())['features']
    by_zone=z.set_index('zone').share
    def xy(lon,lat):
        return (350+(lon-127.7)*84,12+(38.7-lat)*104)
    colors=['#86efcb','#5eceb4','#40b19d','#32928d','#267976','#215962']
    s=''
    found=set()
    for f in features:
        name=f['properties']['name']
        p=name[0]+name[2] if name.startswith(('충청','경상','전라')) else name[:2]
        found.add(p)
        zone=key[p]
        geo=f['geometry']
        polys=geo['coordinates'] if geo['type']=='MultiPolygon' else [geo['coordinates']]
        paths=[]
        for poly in polys:
            for ring in poly:
                pts=[]
                for lon,lat in ring:
                    x,y=xy(lon,lat)
                    if not pts or math.dist(pts[-1],(x,y))>.55:
                        pts.append((x,y))
                if len(pts)>2:
                    paths.append('M'+' '.join(f'{x:.1f},{y:.1f}' for x,y in pts)+'Z')
        s+=f'<path fill="{colors[z.zone.tolist().index(zone)]}" stroke="{BG}" stroke-width=".75" fill-rule="evenodd" d="{"".join(paths)}"/>'
    assert found==set(key.index) and len(features)==17
    points=[('경기권',127.1,37.55,181,102),('강원권',128.4,37.7,544,62),
            ('충청권',127.45,36.55,178,240),('경상권',128.75,35.95,586,302),
            ('전라권',126.96,35.18,163,394),('제주권',126.5,33.4,434,548)]
    for zone,lon,lat,a,b in points:
        x,y=xy(lon,lat)
        align='end' if x>a else 'start'
        s+=line(x,y,a,b,PAPER,2)+dot(x,y,PAPER,7)
        s+=label(a,b-10,zone,PAPER,align,28,650)+counter_label(a,b+28,by_zone[zone],1,'%',MINT,align,33,750)
    return s

def fuel_chart(kr, save):
    s=''
    for i,(t,k) in enumerate(zip(['석탄','가스','석유'],['coal','gas','oil'])):
        v=kr.loc[2025,k+'_electricity']
        y=62+i*112
        s+=label(0,y,t,PAPER,'start',36)+line(105,y-12,105+v*2.25,y-12,ORANGE,34)+counter_label(733,y,v,2,'',PAPER,'end',40,700)
    save('fuel',740,330,s)


def observed_charts(out, kr, country, save):
    fuel_chart(kr, save)
    s=legend([(190,PAPER,'소비량',''),(480,MINT,'재생발전량','')])
    s+=label(1360,40,'소비량 / 재생발전량 (TWh)',SOFT,'end')+label(1680,40,'소비 대비',SOFT,'end')
    rows=pd.read_csv(out.parent/'B_zones.csv').sort_values('consumption_GWh',ascending=False)
    for i,row in enumerate(rows.itertuples()):
        x,y=190,108+79*i
        a,b=row.consumption_GWh/1000,row.renewable_GWh/1000
        s+=label(0,y+11,row.zone,PAPER,'start',34)+line(x,y-11,x+a*3.6,y-11,PAPER,15)+line(x,y+11,x+b*3.6,y+11,MINT,15)
        s+=label(1360,y+11,f'{a:.1f}  /  {b:.1f}',PAPER,'end',35)+counter_label(1680,y+11,100*b/a,1,'%',MINT,'end',37,700)
    save('zones',1700,550,s)
    s=legend([(175,MINT,'재생',''),(410,ORANGE,'화석',''),(645,BLUE,'원전','')])
    for i,(code,name) in enumerate(zip(['KOR','CHN','JPN'],['한국','중국','일본'])):
        row=country.query('year==2025 and iso_code==@code').iloc[0]
        x,y=175,108+i*144
        s+=label(0,y+66,name,PAPER,'start',46,700)
        for k,c in zip(['renewables','fossil','nuclear'],[MINT,ORANGE,BLUE]):
            pct=100*row[k+'_electricity']/row.electricity_generation
            w=pct*14.9
            s+=f'<rect x="{x}" y="{y}" width="{w}" height="102" fill="{c}"/>'
            s+=counter_label(x+w/2,y+62,pct,1,'%',BG,size=26 if pct<7 else 35,weight=750)
            x+=w
    save('countries',1700,520,s)
    s=legend([(98,MINT,'재생발전량 (TWh)','')])
    s+=plot(kr.index.tolist(),[(kr.renewables_electricity.to_numpy(),MINT,'')],[2015,2018,2020,2023,2025],[0,20,40,60,80],820,475,mode='history')
    save('trend',820,475,s)

def charts(out,kr,country,path,z,key,m,cost,day,zero_scenarios=None,zero_curves=None):
    result={}
    folder=out/'figures'
    folder.mkdir(exist_ok=True)
    def save(name,w,h,s):
        svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" style="background:{BG}">{s}</svg>'
        (folder/(name+'.svg')).write_text(svg)
        result[name]=svg
    use=pd.read_csv(out.parent/'A_power.csv')
    s=legend([(98,PAPER,'전력 소비',''),(390,BLUE,'총발전','16 9')])
    s+=plot(use.year.tolist(),[(use.consumption_GWh.to_numpy()/1000,PAPER,''),(kr.electricity_generation.iloc[:10].to_numpy(),BLUE,'16 9')],
        [2015,2018,2021,2024],[0,200,400,600,800])
    save('history',1100,530,s)
    observed_charts(out, kr, country, save)
    s=legend([(98,MINT,'재생',''),(308,ORANGE,'화석','16 9')])+label(1124,40,'총발전량 대비 비중',SOFT,'end')
    s+=plot(path.year.tolist(),[(path.renew_pct.to_numpy(),MINT,''),(path.fossil_pct.to_numpy(),ORANGE,'16 9')],
        [2015,2025,2040,m['first_above'],2080,m['full']],[0,20,40,60,80],1190,575,'%',mode='cross',cross=m['cross'])
    save('cross',1190,575,s)
    save('map',748,610,map_svg(out/'raw',z,key))
    s=legend([(110,MINT,'명목 누계',''),(397,ORANGE,'2024년 가격','14 8')])+label(824,40,'조 원',SOFT,'end')
    s+=plot(cost.index.tolist(),[(cost.cum_nominal.to_numpy(),MINT,''),
        (cost.cum_total_2024.to_numpy(),ORANGE,'14 8')],[2026,2050,2075,m['full']],
        [0,3000,6000,9000,12000],865,410)
    save('cost',865,410,s)
    s=legend([(98,PAPER,'수요','15 9'),(348,MINT,'저장 반영 공급',''),(740,ORANGE,'부족분','')])
    s+=plot(day.hour_end.tolist(),[(day.load_GW.to_numpy(),PAPER,'15 9'),
        (np.minimum(day.load_GW,day.served_available_GW).to_numpy(),MINT,'')],[1,4,8,12,16,20,24],[0,30,60,90,120],1100,520,mode='hour')
    save('hour',1100,520,s)
    if zero_scenarios and zero_curves:
        for idx, sc in enumerate(zero_scenarios):
            a, b, low, high = 94, 775, 330, 84
            X = lambda x: a + (b - a) * (x - 2060) / (2245 - 2060)
            Y = lambda y: low - (low - high) * min(y, 200.0) / 200.0
            sg = legend([(94, MINT, '선택 시나리오', ''), (360, SOFT, '다른 시나리오', '10 8'), (615, ORANGE, '2102년', '5 7')])
            for yv in [0, 50, 100, 150, 200]:
                sg += line(a, Y(yv), b, Y(yv)) + label(a - 14, Y(yv) + 8, str(yv), SOFT, 'end', 23)
            sg += label(a - 14, high - 18, 'TWh', SOFT, 'end', 21)
            for xv in [2060, 2102, 2150, 2200, 2245]:
                sg += label(X(xv), low + 38, str(xv), ORANGE if xv == 2102 else SOFT, 'middle', 23)
            sg += line(X(2102), high, X(2102), low, ORANGE, 2, '5 7')
            for c_idx, cv in enumerate(zero_curves):
                if c_idx == idx:
                    continue
                pts = ' '.join(f'{X(x):.1f},{Y(y):.1f}' for x, y in zip(cv['years'], cv['gaps']))
                sg += f'<polyline points="{pts}" stroke="{SOFT}" stroke-dasharray="9 7" stroke-width="3.5" opacity=".58" fill="none" stroke-linejoin="round"/>'
            cv = zero_curves[idx]
            pts_list = [f'{X(x):.1f},{Y(y):.1f}' for x, y in zip(cv['years'], cv['gaps'])]
            pts_str = ' '.join(pts_list)
            sg += f'<polygon points="{X(cv["years"][0]):.1f},{low} {pts_str} {X(cv["years"][-1]):.1f},{low}" fill="{MINT}" opacity=".15"/>'
            sg += f'<polyline points="{pts_str}" stroke="{MINT}" stroke-width="6.5" fill="none" stroke-linejoin="round"/>'
            zx = X(sc['zero_year'])
            z_anchor = 'end' if sc['zero_year'] >= 2220 else 'middle'
            sg += dot(zx, Y(0), MINT, 10) + label(zx, Y(0) - 22, f'{sc["zero_year"]}년 (0 TWh)', MINT, z_anchor, 25, 750)
            p_gap = sc['parity_gap_TWh']
            sg += dot(X(2102), Y(p_gap), PAPER, 7) + label(X(2102) + 12, Y(p_gap) - 14, f'{p_gap:.1f} TWh', PAPER, 'start', 22, 650)
            save(f'zero_gap_{idx}', 820, 385, sg)

            sc_svg = legend([(16, ORANGE, '발전 신설·교체', ''), (300, MINT, '저장장치', ''), (495, BLUE, '운영·임대·송전', '')])
            x0, max_w, max_v = 155, 485, 14000.0
            for r_idx, row in enumerate(zero_scenarios):
                y = 98 + r_idx * 116
                active = r_idx == idx
                if active:
                    sc_svg += f'<rect x="2" y="{y-14}" width="816" height="90" rx="10" fill="#113943" stroke="{MINT}" stroke-width="2"/>'
                op = '' if active else ' opacity=".68"'
                sc_svg += label(18, y + 26, row['name'], MINT if active else PAPER, 'start', 28, 750 if active else 600)
                sc_svg += label(18, y + 58, f'{row["zero_year"]}년', SOFT, 'start', 22, 500)
                cur = x0
                parts = [
                    (row['gen_repower'], ORANGE),
                    (row['bess_cost'], MINT),
                    (row['om_land'] + row['grid_infra'], BLUE),
                ]
                for val, col in parts:
                    w = val / max_v * max_w
                    sc_svg += f'<rect x="{cur:.1f}" y="{y+2}" width="{w:.1f}" height="58" fill="{col}"{op}/>'
                    cur += w
                sc_svg += label(804, y + 40, f'{row["real_total"]:,.0f}조', MINT if active else PAPER, 'end', 29, 750 if active else 600)
            save(f'zero_cost_{idx}', 820, 325, sc_svg)
    return result

def wind_bars(cases, metric):
    """같은 풍력 비중 순서로 설비와 명목 지출을 비교한다."""
    cost = metric == "cost"
    title = "누적 명목 지출 (조 원)" if cost else "필요한 신규 설비 (GW)"
    right = "2024년 가격" if cost else "합계"
    body = label(0, 39, "풍력 비중", SOFT, "start", 27)
    body += label(175, 39, title, PAPER, "start", 29, 700)
    body += label(1084, 39, right, SOFT, "end", 27)
    if not cost:
        for x, color, text in [(537, ORANGE, "태양광"), (690, MINT, "육상풍력")]:
            body += line(x, 30, x + 26, 30, color, 14)
            body += label(x + 36, 39, text, PAPER, "start", 25)
    body += line(0, 68, 1090, 68)
    for index, row in cases.iterrows():
        y = 125 + index * 104
        share = f"{row.wind_pct:.1f}%" if index == 0 else f"{row.wind_pct:.0f}%"
        body += label(132, y + 12, share, PAPER, "end", 38, 700)
        if cost:
            # 가로축은 0에서 시작한다. 막대 길이는 명목 지출에 비례한다.
            width = 665 * row.nominal_trillion / cases.nominal_trillion.max()
            body += line(175, y, 175 + width, y, BLUE if index == 0 else MINT, 56)
            body += label(159 + width, y + 10, f"{row.nominal_trillion:,.1f}", BG, "end", 31, 750)
            value = f"{row.real_trillion:,.1f}조"
        else:
            scale = 665 / (cases.solar_GW + cases.wind_GW).max()
            split = 175 + row.solar_GW * scale
            end = split + row.wind_GW * scale
            body += line(175, y, split, y, ORANGE, 56)
            body += line(split, y, end, y, MINT, 56)
            value = f"{row.solar_GW + row.wind_GW:,.1f} GW"
        body += label(1084, y + 11, value, PAPER, "end", 33, 700)
    return body
