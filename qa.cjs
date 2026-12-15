const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

process.chdir(__dirname)
const read = file => fs.readFileSync(file, 'utf8')
const lines = read('demand_summary.csv').trim().split('\n')
const columns = lines.shift().split(',')
const summary = lines.map(line => Object.fromEntries(
  line.split(',').map((value, i) => [columns[i], Number(value)])
))
const consumptionGrowth = (549.417 - 509.270) / 5
assert.deepEqual(summary.map(r => r.target), [2100, 2200, 2300])
for (const r of summary) {
  assert.ok(Math.abs(r.step - (375.06 / (r.target - 2025) + consumptionGrowth)) < 1e-8)
  assert.ok(Math.abs(r.nominal - r.real - r.inflation - r.wage_growth) < 1e-6)
}
const decode = text => text.replace(/\\u([0-9a-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
const html = decode(read('index.html'))
assert.ok(html.includes('주피터 분석과 실행 결과'))
assert.ok(html.includes('재생발전이 전력소비 증가를 따라가지 못한다'))
assert.ok(html.includes('2025년 대비 증가량 (TWh)'))
assert.ok(!/수요 고정 비교안|풍력 비중별 비교|밤에는 전력이 부족|왕복효율|dispatch\(load/.test(html))
assert.equal((read('발표대본.md').match(/^## /gm) ?? []).length, 17)
const mainJs = decode(read(path.join('dist', 'main.js')))
assert.ok(mainJs.includes('스마트폰 완충 횟수'))
assert.ok(mainJs.includes('19.25 Wh'))
assert.ok(!mainJs.includes('폴드8'))
assert.ok(!mainJs.includes('historyChart'))
assert.ok(mainJs.includes('375.06 TWh, 피카츄 백만볼트로 몇 번일까?'))
assert.ok(mainJs.includes('그래서 최종 비용은?'))
assert.ok(mainJs.includes('2300년 비용, 연봉 10억으로 모으면?'))
assert.ok(mainJs.includes('연봉 10억'))
assert.ok(mainJs.includes('약 45억 4,000만 년'))
assert.ok(mainJs.includes('화석발전 100% 대체, 더 빠른 증설과 전환 비용'))
assert.ok(mainJs.includes('화석연료 발전은 탄소배출의 핵심 원인'))
assert.ok(mainJs.includes('재생에너지 발전량을 훨씬 더 많이 증설해야 함'))
assert.ok(!/물가와 임금 상승분을 더하면 비용이 얼마나 늘까\?|전량 대체를 목표로 하면 얼마가 들까\?/.test(mainJs))
console.log('17 slides, three target schedules and packaged presentation verified')
for (const csv of ['owid','B_region','A_power','sales_2025','generation_TWh',
 'assumptions','cost_2024','C_renewable_forecast','C_storage_plan','cpi','wage','labor_2024']) {
 assert.ok(mainJs.includes(csv+'.csv'), 'Missing CSV input: '+csv)
}
