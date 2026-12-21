'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../hecate-ipad-001.html'),'utf8');
const source=html.match(/<script>([\s\S]*)<\/script>/)[1];
const keys=new Map(), blobs=new Map();let seq=0;
class FakeBlob{constructor(parts){this.source=parts.join('')}}
class FakeWorker{
 constructor(url){this.stopped=false;setTimeout(()=>{if(this.stopped)return;const ctx={navigator:{},performance,WebAssembly,postMessage:data=>{if(!this.stopped)this.onmessage?.({data})}};try{vm.runInNewContext(blobs.get(url),ctx)}catch(e){this.onerror?.({message:e.message})}},10)}
 terminate(){this.stopped=true}
}
class El{constructor(){this.children=[];this.value='iPad A16'} replaceChildren(){this.children=[]}append(e){this.children.push(e)}}
function boot(){
 const els=new Map(), events={};const document={hidden:false,getElementById:id=>{if(!els.has(id))els.set(id,new El());return els.get(id)},createElement:()=>new El(),addEventListener:(key,cb)=>events[key]=cb};
 const ctx={document,performance,WebAssembly,Blob:FakeBlob,Worker:FakeWorker,URL:{createObjectURL:b=>{const key='blob:'+ ++seq;blobs.set(key,b.source);return key},revokeObjectURL:k=>blobs.delete(k)},localStorage:{setItem:(k,v)=>keys.set(k,v),getItem:k=>keys.get(k)??null,removeItem:k=>keys.delete(k)},navigator:{userAgent:'test',hardwareConcurrency:4},isSecureContext:true,setTimeout,clearTimeout,window:{addEventListener:(k,cb)=>events[k]=cb}};
 vm.createContext(ctx);vm.runInContext(source,ctx);return {ctx,els,events};
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let {ctx,els,events}=boot();els.get('device').value='Laptop';
 const first=ctx.start();await wait(20);ctx.stop('Stopped.');await first;
 const saved=JSON.parse(keys.get('hecate-device-lab-001-v1'));assert.ok(saved.stages.length>=1&&saved.stages.length<5);
 ({ctx,els,events}=boot());assert.match(els.get('status').textContent,/Checkpoint restored/);await ctx.start();
 const report=JSON.parse(els.get('report').value);assert.equal(report.stages.length,5);assert.deepEqual(report.stages.slice(0,saved.stages.length),saved.stages);
 assert.equal(report.stages[0].result.browser.status,'API unavailable');assert.equal(report.stages[0].result.worker.status,'API unavailable');
 assert.equal(report.stages[1].result.referenceChecksum,204175823);assert.equal(report.stages[1].result.js.status,'passed');assert.equal(report.stages[1].result.wasm.status,'passed');
 assert.equal(report.stages[2].result.status,'API unavailable');assert.equal(report.stages[3].result.status,'passed');assert.equal(report.stages[3].result.heldOutAfter.correct,16);
 assert.equal(report.stages[4].result.sustained.status,'passed');assert.equal(report.stages[4].result.storage.status,'passed');assert.equal(report.checkpointStored,true);
 ({ctx,els,events}=boot());assert.match(els.get('status').textContent,/Previous results restored/);assert.equal(els.get('device').value,'Laptop');
 console.log('PASS: VM worker source, actual JS/WASM arithmetic, fixed reference checksum, training/gradient and holdout, unsupported GPU, stage stop/resume/reload, storage roundtrip. DOM, worker API and storage simulated; no physical GPU or browser verified.');
 console.log('Training loss: '+report.stages[3].result.trainingBefore.loss+' → '+report.stages[3].result.trainingAfter.loss+'; holdout '+report.stages[3].result.heldOutBefore.correct+' → '+report.stages[3].result.heldOutAfter.correct);
})().catch(e=>{console.error(e);process.exitCode=1});
