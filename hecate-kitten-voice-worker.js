// HEC-KITTEN-VOICE-1.0.0 -- isolated CPU inference only.
// Official SDK's checked-in browser bundle, pinned to a repository revision.
const SDK='https://cdn.jsdelivr.net/gh/KittenML/KittenTTS-web@c846fe92858f3447f4912226471f5a63983b3f94/examples/html/assets/kittentts-web.js';
let engine=null,busy=false;
function stats(a,rate){
 let sum=0,peak=0,nonFinite=0,clipped=0,n=0;
 for(const x of a){if(!Number.isFinite(x)){nonFinite++;continue;}n++;sum+=x*x;peak=Math.max(peak,Math.abs(x));if(Math.abs(x)>=.999)clipped++;}
 return {available:true,length:a.length,sampleRate:rate,nonFinite,peak,rms:n?Math.sqrt(sum/n):0,clipPercent:a.length?clipped/a.length*100:0};
}
self.onmessage=async({data:d})=>{
 if(!Number.isSafeInteger(d?.id))return;
 const id=d.id,send=(type,extra={})=>self.postMessage({id,type,...extra});
 if(busy){send('error',{message:'Worker already busy'});return;}busy=true;
 try{
  if(d.type==='load'){
   if(engine)throw Error('Already initialized');
   const start=performance.now();
   send('progress',{message:'Loading pinned KittenTTS SDK…'});
   importScripts(SDK);
   if(typeof KittenTTSWeb?.KittenTTS?.create!=='function')throw Error('Kitten SDK did not initialize');
   const imported=performance.now();
   send('progress',{message:'Preparing Nano INT8 and pronunciation files…'});
   let last=0;
   engine=await KittenTTSWeb.KittenTTS.create({model:'nano-int8',defaultVoice:'luna',speed:1,ortNumThreads:1,analytics:false,storageDirectory:'hecate-kitten-voice-lab-v1',downloadRetries:2},(p,info)=>{
    const now=performance.now();if(now-last<400&&p!==1)return;last=now;
    send('progress',{message:'Preparing '+String(info?.asset||'model')+' · '+String(info?.stage||'')+' '+(Number.isFinite(p)?Math.round(p*100)+'%':'')});
   });
   send('loaded',{loadMs:performance.now()-start,importMs:imported-start,setupMs:performance.now()-imported,profile:'nano-int8',backend:'wasm',configuredThreads:1,analytics:false});
  }else if(d.type==='synthesize'){
   if(!engine||!['luna','bella'].includes(d.voice)||typeof d.text!=='string'||!d.text.trim()||d.text.length>250)throw Error('Invalid request');
   send('progress',{message:'Synthesizing '+d.voice+'…'});const start=performance.now();
   const result=await engine.generate(d.text,{voice:d.voice,speed:1});
   const generated=performance.now(),raw=stats(result.samples,result.sampleRate);
   if(!raw.length||raw.nonFinite||!Number.isFinite(raw.rms)||raw.rms<.0001||raw.peak<.001)throw Error('Silent or invalid raw waveform');
   const bytes=result.wavData(),wav=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
   self.postMessage({id,type:'sample',wav,raw,effectiveSpeed:result.effectiveSpeed,generateMs:generated-start,workerMs:performance.now()-start},[wav]);
  }else throw Error('Unknown request');
 }catch(e){send('error',{message:String(e?.message||e).slice(0,400)});}
 finally{busy=false;}
};
