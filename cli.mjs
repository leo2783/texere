#!/usr/bin/env node
import {cpSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
import {homedir} from 'node:os'
import {board,pages} from './skills/texere/scripts/board.mjs'
const [cmd,a,b,c] = process.argv.slice(2)
try {
  if(cmd==='install'){
    const base=resolve(a || join(process.env.CODEX_HOME || join(homedir(),'.codex'),'skills'))
    const dest=join(base,'texere')
    mkdirSync(base,{recursive:true})
    mkdirSync(dest)
    cpSync(fileURLToPath(new URL('./skills/texere/',import.meta.url)),dest,{recursive:true})
    cpSync(new URL('./LICENSE',import.meta.url),join(dest,'LICENSE'))
    console.log('Installed in',dest)
  }else if(cmd==='board') board(a,b)
  else if(cmd==='pages') pages(a,b,c)
  else if(cmd==='--version') console.log('0.1.0')
  else {
    console.log('texere board [output.html] [project.json]\ntexere pages new-directory plan.json review.json\ntexere install [skills-directory]')
    if(cmd && cmd!=='--help') process.exitCode=1
  }
}catch(e){console.error(e.code==='EEXIST'?'Destination already exists. Choose a new path.':e.message); process.exitCode=1}
