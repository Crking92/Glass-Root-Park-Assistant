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

// Hecate-only local speech worker; model weights are downloaded, speech stays local.
// HEC-ID-002: Classical Attic /he.ká.tɛː/. Kokoro's stress token stands in for pitch accent;
// the length marker requests the sustained final vowel. Keep written text unchanged.
const HECATE_IPA='heˈkatɛː';
const HECATE_NAME=/\b(?:hecate|hekate)\b/gi;
const HECATE_ENGLISH_PHONEMES='hˈɛkətˌeɪ';
async function generateHecateSpeech(model,text,options){
 const names=String(text).match(HECATE_NAME);
 if(!names)return model.generate(text,options);
 // Normalize only matching names within the private speech request. Preserve the
 // pinned engine's original contextual phonemizer, tokenizer, and single synthesis.
 const speechText=text.replace(HECATE_NAME,'Hecate');
 const receiver={
  _validate_voice:voice=>model._validate_voice(voice),
  tokenizer(phonemes,tokenOptions){
   const count=phonemes.split(HECATE_ENGLISH_PHONEMES).length-1;
   // Keep conversation audio available if an unusual text context phonemizes
   // differently. Never retry inference or display the private pronunciation.
   if(count!==names.length)console.warn('HEC-ID-002: unexpected name phoneme count; preserving available speech.');
   const corrected=count>0&&count<=names.length?phonemes.replaceAll(HECATE_ENGLISH_PHONEMES,HECATE_IPA):phonemes;
   return model.tokenizer(corrected,tokenOptions);
  },
  generate_from_ids:(ids,opts)=>model.generate_from_ids(ids,opts)
 };
 return model.generate.call(receiver,speechText,options);
}

// Isolated voice benchmark. Does not import or modify the live assistant.
const CONFIGS=Object.freeze({
 cpu:{device:'wasm',dtype:'q8'},
 gpu16:{device:'webgpu',dtype:'fp16'},
 gpu8:{device:'webgpu',dtype:'q8'},
 gpu32:{device:'webgpu',dtype:'fp32'}
});
const MODEL='onnx-community/Kokoro-82M-v1.0-ONNX';
let model=null,config=null,busy=false,submitCount=0,observeGPU=false;
function send(id,type,extra={}){self.postMessage({id,type,...extra});}
function safeError(e){return String(e?.name||'Error')+': '+String(e?.message||e||'Unknown error').slice(0,350);}
function observeSubmissions(){
 // Best-effort evidence of GPU queue usage, not a per-operator profiler.
 // Failure to instrument is not a claim that CPU fallback occurred.
 try{
  const p=self.GPUQueue?.prototype, original=p?.submit;
  if(typeof original!=='function')return false;
  const replacement=function(...args){submitCount++;return Reflect.apply(original,this,args);};
  p.submit=replacement;
  return p.submit===replacement;
 }catch{return false;}
}
async function loadModel(id,which){
 if(config||!Object.hasOwn(CONFIGS,which))throw new Error('Invalid or repeated configuration');
 config=CONFIGS[which];
 const started=performance.now();
 let adapterInfo=null;
 if(config.device==='webgpu'){
  if(!navigator.gpu)throw new Error('WebGPU API is unavailable in this worker');
  const adapter=await navigator.gpu.requestAdapter();
  if(!adapter)throw new Error('No WebGPU adapter was returned');
  adapterInfo={fp16:adapter.features.has('shader-f16'),fallback:adapter.info?.isFallbackAdapter===true};
  if(adapterInfo.fallback)throw new Error('Software fallback adapter returned');
  if(config.dtype==='fp16'&&!adapterInfo.fp16)throw new Error('FP16 is not available on this adapter');
  observeGPU=observeSubmissions();
 }
 send(id,'progress',{message:'Loading pinned Kokoro runtime…'});
 const {KokoroTTS}=await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js');
 const imported=performance.now();
 send(id,'progress',{message:'Loading '+config.dtype+' model and initializing '+config.device+'…'});
 let last=0;
 model=await KokoroTTS.from_pretrained(MODEL,{
  dtype:config.dtype,device:config.device,
  progress_callback:p=>{
   const now=performance.now();
   if(p?.status==='progress'&&Number.isFinite(p.progress)&&now-last>500){
    last=now;send(id,'progress',{message:'Loading '+String(p.file||'model').split('/').pop().slice(0,80)+': '+Math.round(p.progress)+'%'});
   }
  }
 });
 send(id,'loaded',{loadMs:performance.now()-started,importMs:imported-started,setupMs:performance.now()-imported,config,adapterInfo,queueObserver:observeGPU});
}
function rawStats(audio){
 try{
  const a=audio.audio??audio.data;
  if(!ArrayBuffer.isView(a)||typeof a.length!=='number')return {available:false};
  let n=0,nonFinite=0,sum=0,peak=0;
  for(let i=0;i<a.length;i++){const x=a[i];if(!Number.isFinite(x)){nonFinite++;continue;}n++;sum+=x*x;peak=Math.max(peak,Math.abs(x));}
  return {available:true,length:a.length,nonFinite,peak,rms:n?Math.sqrt(sum/n):0,sampleRate:audio.sampling_rate??null};
 }catch(e){return {available:false,error:safeError(e)};}
}
async function synthesize(id,text){
 if(!model||typeof text!=='string'||!text.trim()||text.length>500)throw new Error('Invalid synthesis request');
 const before=submitCount,started=performance.now();
 send(id,'progress',{message:'Model inference'});
 const audio=await generateHecateSpeech(model,text,{voice:'af_nova',speed:1});
 const generated=performance.now();
 send(id,'progress',{message:'Inspecting raw waveform'});
 const raw=rawStats(audio);
 const encodingStart=performance.now();
 send(id,'progress',{message:'Encoding WAV'});
 const wav=await audio.toBlob().arrayBuffer();
 const encoded=performance.now();
 if(!wav.byteLength)throw new Error('Kokoro returned empty audio');
 self.postMessage({id,type:'sample',wav,generateMs:generated-started,raw,encodeMs:encoded-encodingStart,inspectMs:encodingStart-generated,
  workerMs:encoded-started,gpuSubmissions:observeGPU?submitCount-before:null},[wav]);
}
self.onmessage=async({data})=>{
 const id=data?.id;
 if(!Number.isSafeInteger(id))return;
 if(busy){send(id,'error',{message:'Worker already busy'});return;}
 busy=true;
 try{
  if(data.type==='load')await loadModel(id,data.profile);
  else if(data.type==='synthesize')await synthesize(id,data.text);
  else throw new Error('Unknown request');
 }catch(e){send(id,'error',{message:safeError(e)});}
 finally{busy=false;}
};
