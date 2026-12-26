import {execFileSync} from 'node:child_process'
import {copyFileSync, mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
const out=resolve(process.argv[2]||'dist/night-crossing')
const source=fileURLToPath(new URL('.',import.meta.url))
mkdirSync(out,{recursive:true})
for(const file of ['plan.html','review.html','style.css','sound.m4a'])
  copyFileSync(join(source,file),join(out,file))
for(const mode of ['boards','film'])
  execFileSync(process.execPath,[join(source,'film.mjs'),mode],{cwd:out,stdio:'inherit'})
execFileSync('ffmpeg',['-v','error','-y','-ss','18.5','-i','film.mp4','-an','-c:v','libx264','-crf','16','-vf','scale=960:540','-movflags','+faststart','send.mp4'],{cwd:out,stdio:'inherit'})
console.log(out)
