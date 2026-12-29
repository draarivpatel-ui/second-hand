import {readdirSync,readFileSync,statSync,existsSync} from 'node:fs'
import {join,resolve,dirname,relative} from 'node:path'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'

function walk(dir) {
  return readdirSync(dir,{withFileTypes:true})
    .filter(e=>!['.git','node_modules'].includes(e.name))
    .flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)])
}
const files=walk('.')
let count=0
function check(ok,message) {
  assert(ok,message)
  count++
}
for(const file of files) {
  const body=readFileSync(file,'utf8')
  for(const [pattern,reason] of [
    [/(?:https?|wss?|ftp):|(?:^|[("'=])\/\/[a-z0-9.-]+\.[a-z]+/im,'external address'],
    [/Math\s*\.\s*random\b/,'unseeded randomness'],
    [/\/Users\//i,'private path'],
    [/[\u2013\u2014]/u,'long dash'],
    [/\u0000/,'binary file']
  ]) check(!pattern.test(body),file+' contains '+reason)
  if(/\.m?js$/.test(file)) {
    const result=spawnSync(process.execPath,['--check',file],{encoding:'utf8'})
    check(result.status===0,file+' '+result.stderr)
    for(const m of body.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g)) {
      const spec=m[1]
      if(spec.startsWith('node:') && !file.startsWith('src/')) continue
      const target=relative('.',resolve(dirname(file),spec))
      check(spec.startsWith('.') && files.includes(target),file+' unresolved module '+spec)
    }
  }
}
const manifest=JSON.parse(readFileSync('manifest.webmanifest'))
const pkg=JSON.parse(readFileSync('package.json'))
check(existsSync(manifest.start_url),'missing start file')
check(!Object.keys(pkg.dependencies??{}).length,'runtime dependencies')
check(statSync('.nojekyll').isFile(),'missing .nojekyll')
const license=readFileSync('LICENSE','utf8')
check(license.startsWith('MIT License') && license.includes('Permission is hereby granted') && license.includes('THE SOFTWARE IS PROVIDED "AS IS"'),'MIT license')
const sw=readFileSync('sw.js','utf8')
check(sw.includes("'second-hand-v2'"),'wrong cache')
for(const path of files.filter(p=>p.startsWith('src/')||['index.html','style.css','manifest.webmanifest'].includes(p))) {
  check(sw.includes("'./"+path+"'"),'missing offline file '+path)
}
for(const file of files.filter(f=>f.startsWith('src/') && f!=='src/app.js')) {
  const url=new URL('../'+file,import.meta.url)
  await import(url)
}
console.log(count+' checks passed in '+files.length+' files')
