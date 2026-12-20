// Build first. Only the tracked project tree and a clean production dist are eligible.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync as read, writeFileSync as write, mkdirSync, existsSync, readdirSync, lstatSync} from 'node:fs'
import {zipSync,unzipSync,strToU8} from 'three/addons/libs/fflate.module.js'
import {strict as assert} from 'node:assert'
const stem='Banana-Imperium-4.0.0-NOVARIUS'
const release='release/'
mkdirSync(release,{recursive:true})
const manifest='RELEASE_FILES.txt'
const source=existsSync('.git')?execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean):read(manifest,'utf8').trim().split(/\r?\n/)
const tree={},pages={}
const add=(o,name,path)=>{
 assert(!/(^|\/)\.\.(\/|$)|^\//.test(name)&&!name.includes('\\')&&lstatSync(path).isFile(),name)
 o[name]=read(path)
}
for(const name of source){
 assert(!/^(?:node_modules|\.git|qa|release|dist)\//.test(name))
 add(tree,name,name)
}
tree[manifest]=strToU8(source.join('\n')+'\n')
for(const base of readdirSync('dist',{recursive:true})){
 const name=base.replaceAll('\\','/'),path='dist/'+name
 if(lstatSync(path).isDirectory())continue
 add(pages,name,path);tree[path]=pages[name]
}
assert(pages['.nojekyll']&&pages['index.html'].toString().includes('NOVARIUS'))
for(const [k,v] of Object.entries(pages))if(k.endsWith('.js'))assert(!v.toString().includes('window.__banana='),'Do not pack a QA build')
const sums=[]
function pack(name,files){
 const file=name+'.zip'
 const data=zipSync(files,{level:6})
 write(release+file,data)
 const fromDisk=read(release+file),verify=unzipSync(fromDisk)
 assert.equal(Object.keys(verify).length,Object.keys(files).length)
 for(const [path,content] of Object.entries(files))assert(Buffer.from(verify[path]).equals(content),path)
 sums.push(createHash('sha256').update(fromDisk).digest('hex')+'  '+file)
 console.log(file,Object.keys(files).length+' files',data.length+' bytes','verified')
}
pack(stem,tree)
pack('NOVARIUS-4.0.0-Pages',pages)
write(release+'SHA256SUMS.txt',sums.join('\n')+'\n')
