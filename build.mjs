import {build} from 'esbuild'
import {existsSync, mkdirSync, readFileSync as read, writeFileSync as write} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const condaPython='/opt/homebrew/Caskroom/miniconda/base/envs/ds-2026-02/bin/python'
const py=process.env.PYTHON || (existsSync(condaPython)?condaPython:'python3')
const data=JSON.parse(execFileSync(py,['-B','check_demand.py'],{encoding:'utf8'}))
const readNotes=filename=>read(filename,'utf8').split(/^## /m).slice(1).map(s=>s.trim().split(/\n\n+/))
const notes=readNotes('발표대본.md')
const revisedNotes=readNotes('발표대본-B.md')
const editedNotes=readNotes('발표대본-C.md')
if(editedNotes.length!==14) throw Error('편집안 대본은 14장이어야 합니다.')
if(revisedNotes.length!==12) throw Error('개선안 대본은 12장이어야 합니다.')
if(notes.length!==17) throw Error('대본은 17장이어야 합니다.')
const bundle=await build({entryPoints:['src/main.jsx'],bundle:true,minify:true,write:false,
 loader:{'.woff2':'dataurl','.webp':'dataurl','.gif':'dataurl'},define:{'process.env.NODE_ENV':'"production"'},
 plugins:[{name:'data',setup(b){
 b.onResolve({filter:/^deck-input$/},()=>({path:'deck-input',namespace:'deck'}))
 b.onLoad({filter:/.*/,namespace:'deck'},()=>({contents:JSON.stringify({data,notes,revisedNotes,editedNotes}),loader:'json'}))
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

