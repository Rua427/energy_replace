import {spawn} from 'node:child_process'
import {watch, readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {fileURLToPath} from 'node:url'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))

let building = false
let pending = false
let timer

function rebuild() {
  if (building) {
    pending = true
    return
  }
  building = true
  console.log('발표 자료를 빌드합니다...')
  const child = spawn(process.execPath, ['build.mjs'], {stdio: 'inherit'})
  child.on('exit', code => {
    building = false
    console.log(code === 0 ? '빌드 완료. 브라우저를 새로고침하세요.' : `빌드 실패 (종료 코드 ${code})`)
    if (pending) {
      pending = false
      rebuild()
    }
  })
}

for (const path of ['src', 'assets', '발표대본.md', '발표대본-B.md', '발표대본-C.md', 'demand.ipynb', 'sales_2025.csv', 'check_demand.py', 'build.mjs', 'figures.py', 'nominal.py']) {
  watch(path, {recursive: true}, () => {
    clearTimeout(timer)
    timer = setTimeout(rebuild, 300)
  })
}

const files = {
  '/': ['dist/index.html', 'text/html; charset=utf-8'],
  '/index.html': ['dist/index.html', 'text/html; charset=utf-8'],
  '/main.js': ['dist/main.js', 'text/javascript; charset=utf-8'],
  '/main.css': ['dist/main.css', 'text/css; charset=utf-8']
}

createServer((request, response) => {
  const file = files[new URL(request.url, 'http://localhost').pathname]
  if (!file) {
    response.writeHead(404).end('Not found')
    return
  }
  try {
    const contents = readFileSync(file[0])
    response.writeHead(200, {'Content-Type': file[1], 'Cache-Control': 'no-store'}).end(contents)
  } catch {
    response.writeHead(503).end('빌드가 완료될 때까지 기다려 주세요.')
  }
}).listen(Number(process.env.PORT) || 3000, '127.0.0.1', () => {
  console.log(`개발 서버: http://localhost:${Number(process.env.PORT) || 3000}`)
  rebuild()
})
