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
  const audio=await generateHecateSpeech(model,text,{voice:'af_nova',speed:Math.min(1.35,Math.max(.65,Number(speed)||1))});
  phase='encoding';const wav=await audio.toBlob().arrayBuffer();
  if(activeId===id)self.postMessage({id,wav},[wav]);
 }catch(e){if(activeId===id)self.postMessage({id,error:phase+': '+String(e?.name||'Error').slice(0,50)});}finally{if(activeId===id)activeId=0;}
};