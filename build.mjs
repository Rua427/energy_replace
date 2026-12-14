import {build} from 'esbuild'
import {existsSync, mkdirSync, readFileSync as read, writeFileSync as write} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const condaPython='/opt/homebrew/Caskroom/miniconda/base/envs/ds-2026-02/bin/python'
const py=process.env.PYTHON || (existsSync(condaPython)?condaPython:'python3')
const data=JSON.parse(execFileSync(py,['-B','prepare.py'],{encoding:'utf8'}))
const {cells}=JSON.parse(read('slide_charts.ipynb','utf8'))
const text=value=>Array.isArray(value)?value.join(''):value
const cell=id=>cells.find(c=>c.id===id)
// CSV rounding can change the final marker by a fraction of a pixel.
const drawing=svg=>svg.replace(/^<svg[^>]*>(<title>.*?<\/title>)?/,'')
 .replace(/\d+\.\d{7,}/g,n=>Number(n).toFixed(6))
function chartRun(name,key){
 const chart=cell(name+'-chart')
 const svg=text(chart.outputs.find(o=>o.data?.['image/svg+xml'])?.data['image/svg+xml'])
 if(!svg||drawing(svg)!==drawing(data.charts[key]))
  throw Error('slide_charts.ipynb의 모든 셀을 다시 실행하고 저장하세요. 그래프 불일치 '+key)
 return {code:[cell(name+'-data'),chart].map(c=>text(c.source)).join('\n\n'),
  result:chart.outputs.filter(o=>o.name==='stdout').map(o=>text(o.text)).join('').trim()}
}
data.notebook={setup:text(cell('setup').source),cross:chartRun('share','cross'),cost:chartRun('cost','cost'),
 wind_capacity:chartRun('wind-capacity','wind_capacity'),wind_cost:chartRun('wind-cost','wind_cost')}
const verified=execFileSync(py,['-B','check_mix.py'],{encoding:'utf8'}).trim()
if(verified!==text(cell('mix-check').outputs[0].text).trim())throw Error('노트북의 mix-check 검산 결과를 갱신하세요.')
data.notebook.checked=verified
const notes=read('발표대본.md','utf8').split(/^## /m).slice(1).map(s=>s.trim().split(/\n\n+/))
if(notes.length!==15) throw Error('대본은 15장이어야 합니다.')
const bundle=await build({entryPoints:['src/main.jsx'],bundle:true,minify:true,write:false,
 loader:{'.woff2':'dataurl','.webp':'dataurl'},define:{'process.env.NODE_ENV':'"production"'},
 plugins:[{name:'data',setup(b){
 b.onResolve({filter:/^deck-input$/},()=>({path:'deck-input',namespace:'deck'}))
 b.onLoad({filter:/.*/,namespace:'deck'},()=>({contents:JSON.stringify({data,notes}),loader:'json'}))
 }}],outdir:'dist'})
const get=ext=>bundle.outputFiles.find(x=>x.path.endsWith(ext)).text
const css=read('src/viewport-base.css','utf8')+'\n'+get('.css')
const js=get('.js')
const licenses=['noto-sans-kr','archivo','jetbrains-mono'].map(name=>read('node_modules/@fontsource-variable/'+name+'/LICENSE','utf8')).join('\n')
const html=(styles,script)=>`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>한국은 언제 화석발전을 멈출 수 있을까?</title>${styles}<body><div id="root"></div>${script}<!--\n${licenses.replaceAll('--','—')}\n--></body></html>`

mkdirSync('dist',{recursive:true})
write('dist/main.css',css)
write('dist/main.js',js)
write('dist/index.html',html('<link rel="stylesheet" href="./main.css">','<script src="./main.js"></script>'))
write('index.html',html(`<style>${css}</style>`,`<script>${js.replace(/<\/script/gi,'<\\/script')}</script>`))

