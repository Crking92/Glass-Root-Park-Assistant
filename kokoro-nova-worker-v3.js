// Older WebKit lacks async iteration on ReadableStream. Install before
// dynamically importing Kokoro, whose phonemizer reads decompressed streams.
function installStreamIterator(Stream){
 if(!Stream||typeof Stream.prototype[Symbol.asyncIterator]==='function')return false;
 async function* values(options={}){
  const reader=this.getReader();let done=false;
  try{while(true){const item=await reader.read();if(item.done){done=true;return;}yield item.value;}}
  finally{try{if(!done&&!options.preventCancel)await reader.cancel();}finally{reader.releaseLock();}}
 }
 if(typeof Stream.prototype.values!=='function')Object.defineProperty(Stream.prototype,'values',{value:values,writable:true,configurable:true});
 Object.defineProperty(Stream.prototype,Symbol.asyncIterator,{value:Stream.prototype.values,writable:true,configurable:true});return true;
}
installStreamIterator(self.ReadableStream);

// Nova-only local speech worker; model weights are downloaded, speech stays local.
let modelPromise=null;
let activeId=0;
self.addEventListener('unhandledrejection',event=>{event.preventDefault();if(activeId){self.postMessage({id:activeId,error:'Speech dependency failed: '+String(event.reason?.name||'Error').slice(0,50)});activeId=0;}modelPromise=null;});
function send(stage,extra={}){self.postMessage({id:activeId,stage,...extra});}
function load(){
 if(!modelPromise)modelPromise=(async()=>{
  send('runtime');
  const {KokoroTTS}=await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js');
  send('model');
  return KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{
   dtype:'q8',device:'wasm',
   progress_callback:p=>{if(p?.status==='progress'&&Number.isFinite(p.progress))send('download',{percent:Math.round(p.progress),file:String(p.file||'').split('/').pop().slice(0,80)});else if(p?.status==='ready')send('ready');}
  });
 })().catch(e=>{modelPromise=null;throw e;});
 return modelPromise;
}
self.onmessage=async({data})=>{
 const {id,text,speed}=data||{};
 if(!Number.isSafeInteger(id)||typeof text!=='string'||!text.trim()||text.length>1200)return;
 activeId=id;let phase='loading';
 try{
  const model=await load();phase='synthesis';send('synthesizing');
  const audio=await model.generate(text,{voice:'af_nova',speed:Math.min(1.35,Math.max(.65,Number(speed)||1))});
  phase='encoding';const wav=await audio.toBlob().arrayBuffer();
  if(activeId===id)self.postMessage({id,wav},[wav]);
 }catch(e){if(activeId===id)self.postMessage({id,error:phase+': '+String(e?.name||'Error').slice(0,50)});}finally{if(activeId===id)activeId=0;}
};