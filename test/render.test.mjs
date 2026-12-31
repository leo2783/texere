import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {execFileSync,spawnSync} from 'node:child_process'
import {loadImage,createCanvas} from '@napi-rs/canvas'
import {lookup} from '../skills/texere/scripts/library.mjs'

function previewDirectory(t){
  // Blender treats # and braces in some OS temporary paths as output tokens.
  const dir=mkdtempSync(resolve('.test-texere-previews-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return dir
}

test('棚燈範本保留藍色材質且背景透明',async t=>{
  const file=join(previewDirectory(t),'studio.png')
  const blender=process.env.BLENDER||'blender'
  const result=spawnSync(blender,['-b','--factory-startup','--python-exit-code','1','-P','skills/texere/library/studio.py','--',file,'0.4'],{encoding:'utf8'})
  if(result.error?.code==='ENOENT')return t.skip('Set BLENDER to the Blender executable')
  assert.equal(result.status,0,result.stderr||result.stdout)
  const image=await loadImage(file)
  const ctx=createCanvas(image.width,image.height).getContext('2d')
  ctx.drawImage(image,0,0)
  const [r,,b,a]=ctx.getImageData(image.width/2,image.height/2,1,1).data
  assert.ok(b>r+25&&a===255)
  assert.equal(ctx.getImageData(0,0,1,1).data[3],0)
})
test('動態範本可完整解碼且畫面有變化',t=>{
  const dir=previewDirectory(t)
  execFileSync(process.execPath,['test/render-templates.mjs'],{env:{...process.env,TEXERE_PREVIEW_DIR:dir}})
  for(const {id,engine} of lookup()){
    if(engine==='style'||id==='studio'||id==='flow')continue
    const file=join(dir,id+'.mp4')
    const data=execFileSync('ffmpeg',['-v','error','-xerror','-i',file,'-vf','scale=32:18','-pix_fmt','gray','-f','rawvideo','-'])
    assert.equal(data.length,32*18*48)
    assert.notDeepEqual(data.subarray(0,576),data.subarray(576*20,576*21))
  }
})
test('原生粒子範本可產生完整的動態 RGBA 畫格',t=>{
  const dir=previewDirectory(t)
  const binary=join(dir,process.platform==='win32'?'flow.exe':'flow')
  const compiler=process.env.CXX||'g++'
  const compile=spawnSync(compiler,['-std=c++17','skills/texere/library/flow.cpp','-o',binary],{encoding:'utf8'})
  if(compile.error?.code==='ENOENT')return t.skip('Set CXX to a C++17 compiler')
  assert.equal(compile.status,0,compile.stderr)
  const bytes=96*54*4
  const data=execFileSync(binary,['96','54','700','45'],{maxBuffer:bytes*46})
  assert.equal(data.length,bytes*45)
  assert.notDeepEqual(data.subarray(0,bytes),data.subarray(20*bytes,21*bytes))
})
