// Kokoro speech synthesis runs outside the UI thread. No API key or remote inference.
const VOICES=new Set(['af_heart','af_bella','af_nicole','af_sarah','bf_emma','bf_isabella']);
let modelPromise=null;
function load(){
 if(!modelPromise)modelPromise=(async()=>{
  const {KokoroTTS}=await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js');
  return KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'wasm'});
 })().catch(e=>{modelPromise=null;throw e;});
 return modelPromise;
}
self.onmessage=async({data})=>{
 const {id,text,voice,speed}=data||{};
 if(!Number.isSafeInteger(id)||typeof text!=='string'||!text.trim()||text.length>1200||!VOICES.has(voice))return;
 try{
  const model=await load();
  self.postMessage({id,stage:'synthesizing'});
  const audio=await model.generate(text,{voice,speed:Math.min(1.35,Math.max(.65,Number(speed)||1))});
  const wav=await audio.toBlob().arrayBuffer();
  self.postMessage({id,wav},[wav]);
 }catch{self.postMessage({id,error:'Neural voice unavailable on this browser.'});}
};