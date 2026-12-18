// HEC-LUNA-PACING-1.0 — isolated name-only syllable pacing; no production imports.
const SDK='https://cdn.jsdelivr.net/gh/KittenML/KittenTTS-web@c846fe92858f3447f4912226471f5a63983b3f94/examples/html/assets/kittentts-web.js';
const CANDIDATES=Object.freeze({reference:'he ˈkaː tɛː',light:'he, ˈkaː tɛː',both:'he, ˈkaː, tɛː'});
const SPEEDS=Object.freeze({reference:1,light:1,both:1});
const NAME=/\b(?:hecate|hekate)\b/gi;
const CACHE='hecate-kitten-voice-lab-v1';
let engine=null,busy=false,choice='reference',mapping=null;
function replaceExact(ipa,needle,target,count){
 if(!needle)return null;
 const parts=ipa.split(needle);
 if(parts.length-1!==count)return null;
 return parts.join(target);
}
async function applyName(base,text,candidate){
 const target=CANDIDATES[candidate];if(!target)throw Error('Unknown pronunciation candidate');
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
self.onmessage=async({data:d})=>{
 if(!Number.isSafeInteger(d?.id))return;const id=d.id,send=(type,extra={})=>self.postMessage({id,type,...extra});
 if(busy){send('error',{message:'Already busy'});return;}busy=true;
 try{
 if(d.type==='load'){
  if(engine)throw Error('Already initialized');
  const t=performance.now();send('progress',{message:'Loading Luna’s speech engine…'});importScripts(SDK);
  const storage=new KittenTTSWeb.BrowserCacheAssetStorage(CACHE);
  const base=new KittenTTSWeb.CEPhonemizer({storage});
  const phonemizer={
   downloadIfNeeded:(...args)=>base.downloadIfNeeded(...args),
   dispose:()=>base.dispose(),
   phonemize:async text=>{mapping=await applyName(base,text,choice);return mapping.ipa;}
  };
  let last=0;engine=await KittenTTSWeb.KittenTTS.create({model:'nano-int8',defaultVoice:'luna',speed:1,ortNumThreads:1,analytics:false,storageDirectory:CACHE,storage,phonemizer,downloadRetries:2},(p,info)=>{const now=performance.now();if(now-last<400&&p!==1)return;last=now;send('progress',{message:'Preparing '+String(info?.asset||'model')+' '+(Number.isFinite(p)?Math.round(p*100)+'%':'')});});
  send('loaded',{loadMs:performance.now()-t});
 }else if(d.type==='synthesize'){
  if(!engine||!Object.hasOwn(CANDIDATES,d.candidate)||typeof d.text!=='string'||d.text.length>250||!d.text.trim())throw Error('Invalid test request');
  choice=d.candidate;mapping=null;const t=performance.now();const result=await engine.generate(d.text,{voice:'luna',speed:SPEEDS[choice]});const generateMs=performance.now()-t;
  const expected=(d.text.match(NAME)||[]).length;if(!mapping||mapping.count!==expected)throw Error('Name override not verified');
  const raw=stats(result.samples,result.sampleRate);if(!raw.length||raw.nonFinite||!Number.isFinite(raw.rms)||raw.rms<.0001)throw Error('Invalid raw audio');
  const bytes=result.wavData(),wav=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
  self.postMessage({id,type:'sample',wav,raw,generateMs,mapping,speed:SPEEDS[choice],effectiveSpeed:result.effectiveSpeed},[wav]);
 }else throw Error('Unknown request');
 }catch(e){send('error',{message:String(e?.message||e).slice(0,450)});}finally{busy=false;}
};
