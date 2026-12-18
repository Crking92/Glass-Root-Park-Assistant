// HEC-VOICE-STD-001 · selected Luna pronunciation · isolated conversation preview.
const SDK='https://cdn.jsdelivr.net/gh/KittenML/KittenTTS-web@c846fe92858f3447f4912226471f5a63983b3f94/examples/html/assets/kittentts-web.js';
const TARGET='he ˈkaː tɛː';
const NAME=/\b(?:hecate|hekate)\b/gi;
const CACHE='hecate-kitten-voice-lab-v1';
let engine=null,busy=false,mapped=0,phonemizerCalls=0;
function replaceExact(ipa,needle,target,count){
 if(!needle)return null;
 const parts=ipa.split(needle);
 if(parts.length-1!==count)return null;
 return parts.join(target);
}
async function applyName(base,text){
 const target=TARGET;
 const matches=text.match(NAME)||[];const canonical=text.replace(NAME,'Hecate');
 if(!matches.length)return {ipa:await base.phonemize(text),method:'unchanged',count:0,target:null};
 const original=String(await base.phonemize('Hecate')).trim();
 let ipa=String(await base.phonemize(canonical));
 let updated=replaceExact(ipa,original,target,matches.length);
 if(updated!==null)return {ipa:updated,method:'contextual-name-match',count:matches.length,target,original};
 // A guarded placeholder fallback for this test. Preserve the complete sentence.
 // Never modify an input with an existing placeholder or accept an ambiguous mapping.
 const placeholder='zebra';
 if(/\bzebra\b/i.test(text))throw Error('Ambiguous pronunciation mapping');
 const marker=String(await base.phonemize(placeholder)).trim();
 ipa=String(await base.phonemize(canonical.replace(NAME,placeholder)));
 updated=replaceExact(ipa,marker,target,matches.length);
 if(updated===null)throw Error('Could not safely locate the name phonemes in the sentence');
 return {ipa:updated,method:'guarded-context-marker',count:matches.length,target,original};
}
function stats(a,rate){let sum=0,peak=0,nonFinite=0,n=0,clipped=0;for(const x of a){if(!Number.isFinite(x)){nonFinite++;continue;}n++;sum+=x*x;peak=Math.max(peak,Math.abs(x));if(Math.abs(x)>=.999)clipped++;}return {length:a.length,sampleRate:rate,nonFinite,peak,rms:n?Math.sqrt(sum/n):0,clipPercent:a.length?clipped/a.length*100:0};}

async function loadEngine(send){
 if(engine)return;
 send({stage:'runtime'});
 importScripts(SDK);
 const storage=new KittenTTSWeb.BrowserCacheAssetStorage(CACHE);
 const base=new KittenTTSWeb.CEPhonemizer({storage});
 const phonemizer={
  downloadIfNeeded:(...args)=>base.downloadIfNeeded(...args),
  dispose:()=>base.dispose(),
  phonemize:async text=>{
   const mapping=await applyName(base,text);
   phonemizerCalls++;
   mapped+=mapping.count;
   return mapping.ipa;
  }
 };
 send({stage:'model'});
 let last=0;
 engine=await KittenTTSWeb.KittenTTS.create({
  model:'nano-int8',defaultVoice:'luna',speed:1,ortNumThreads:1,analytics:false,
  storageDirectory:CACHE,storage,phonemizer,downloadRetries:2
 },(progress,info)=>{
  const now=performance.now();
  if(now-last<400&&progress!==1)return;
  last=now;
  if(Number.isFinite(progress))send({stage:'download',file:String(info?.asset||'model').slice(0,80),percent:Math.max(0,Math.min(100,Math.round(progress*100)))});
 });
 send({stage:'ready'});
}
function validWav(wav){
 if(!(wav instanceof ArrayBuffer)||wav.byteLength<46)return false;
 const v=new DataView(wav);
 return v.getUint32(0,false)===0x52494646&&
  v.getUint32(8,false)===0x57415645&&
  v.getUint32(12,false)===0x666d7420&&
  v.getUint16(20,true)===1&&v.getUint16(22,true)===1&&
  v.getUint32(24,true)===24000&&v.getUint16(34,true)===16;
}
self.onmessage=async({data:d})=>{
 if(!Number.isSafeInteger(d?.id))return;
 const id=d.id,send=extra=>self.postMessage({id,...extra});
 if(busy){send({error:'Luna is already generating audio'});return;}
 if(d.voice!=='luna'||typeof d.text!=='string'||!d.text.trim()||d.text.length>3000||
    !Number.isFinite(d.speed)||d.speed<.65||d.speed>1.35){send({error:'Invalid Luna voice request'});return;}
 busy=true;
 try{
  await loadEngine(send);
  mapped=0;phonemizerCalls=0;
  const expected=(d.text.match(NAME)||[]).length;
  send({stage:'synthesizing'});
  const started=performance.now();
  const result=await engine.generate(d.text,{voice:'luna',speed:d.speed});
  const generateMs=performance.now()-started;
  if(!phonemizerCalls||mapped!==expected)throw Error('Hecate name pronunciation could not be verified');
  const raw=stats(result.samples,result.sampleRate);
  if(!raw.length||raw.sampleRate!==24000||raw.nonFinite||!Number.isFinite(raw.rms)||raw.rms<.0001)throw Error('Invalid Luna waveform');
  const bytes=result.wavData(),wav=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
  if(!validWav(wav))throw Error('Invalid Luna PCM audio');
  self.postMessage({id,wav,generateMs,nameMappings:mapped,raw},[wav]);
 }catch(e){send({error:String(e?.message||e).slice(0,300)});}
 finally{busy=false;}
};
