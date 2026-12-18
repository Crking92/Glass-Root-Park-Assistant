/* HEC-RD-REFINE-001: bounded, exact local calculator, no network or dynamic code execution. */
(function(root){
'use strict';
const LIMIT=10n**30n,MAX_LEN=160,MAX_OPS=24,MAX_DEPTH=8;
const abs=n=>n<0n?-n:n;
function gcd(a,b){a=abs(a);b=abs(b);while(b){const t=a%b;a=b;b=t;}return a||1n;}
function rational(n,d=1n){if(d===0n)throw Error('Division by zero');if(d<0n){n=-n;d=-d;}const g=gcd(n,d);n/=g;d/=g;if(abs(n)>LIMIT||d>LIMIT)throw Error('Calculation exceeds the supported numeric range');return {n,d};}
function literal(s){if(!/^(?:\d{1,12}(?:\.\d{1,6})?|\.\d{1,6})$/.test(s))throw Error('Use up to 12 integer and 6 decimal digits');const [a,b='']=s.split('.');return rational(BigInt((a||'0')+b),10n**BigInt(b.length));}
function signed(s){const sign=s[0]==='-'?-1n:1n;const r=literal(s.replace(/^[+-]/,''));return rational(sign*r.n,r.d);}
const plus=(a,b)=>rational(a.n*b.d+b.n*a.d,a.d*b.d);
const minus=(a,b)=>rational(a.n*b.d-b.n*a.d,a.d*b.d);
const times=(a,b)=>rational(a.n*b.n,a.d*b.d);
const divide=(a,b)=>rational(a.n*b.d,a.d*b.n);
function expression(s){
 let at=0,ops=0,depth=0;
 const skip=()=>{while(at<s.length&&/[ \t]/.test(s[at]))at++;};
 const count=()=>{if(++ops>MAX_OPS)throw Error('Too many operations');};
 function atom(){skip();if(++depth>MAX_DEPTH)throw Error('Too many nested operations');try{
  const c=s[at];if(c==='+'||c==='-'){count();at++;const x=atom();return c==='-'?rational(-x.n,x.d):x;}
  if(c==='('){at++;const x=sum();skip();if(s[at++]!==')')throw Error('Missing closing parenthesis');return x;}
  const match=s.slice(at).match(/^(?:\d+(?:\.\d+)?|\.\d+)/);if(!match)throw Error('Expected a number or parenthesis');at+=match[0].length;return literal(match[0]);
 }finally{depth--;}}
 function product(){let x=atom();for(;;){skip();const c=s[at];if(c!=='*'&&c!=='/')break;count();at++;const y=atom();x=c==='*'?times(x,y):divide(x,y);}return x;}
 function sum(){let x=product();for(;;){skip();const c=s[at];if(c!=='+'&&c!=='-')break;count();at++;const y=product();x=c==='+'?plus(x,y):minus(x,y);}return x;}
 const x=sum();skip();if(at!==s.length)throw Error('Unsupported or ambiguous expression');return x;
}
const unit=(dimension,factor,label)=>Object.freeze({dimension,factor:literal(factor),label});
const U=Object.freeze({
 mm:unit('length','0.001','mm'),cm:unit('length','0.01','cm'),m:unit('length','1','m'),km:unit('length','1000','km'),
 in:unit('length','0.0254','in'),ft:unit('length','0.3048','ft'),yd:unit('length','0.9144','yd'),
 m2:unit('area','1','m²'),ha:unit('area','10000','ha'),ft2:Object.freeze({dimension:'area',factor:rational(9290304n,100000000n),label:'ft²'}),yd2:Object.freeze({dimension:'area',factor:rational(83612736n,100000000n),label:'yd²'}),acre:Object.freeze({dimension:'area',factor:rational(40468564224n,10000000n),label:'acre'}),
 g:unit('mass','1','g'),kg:unit('mass','1000','kg'),lb:Object.freeze({dimension:'mass',factor:rational(45359237n,100000n),label:'lb'}),
 mL:unit('volume','0.001','mL'),L:unit('volume','1','L'),
 s:unit('time','1','s'),min:unit('time','60','min'),h:unit('time','3600','h')
});
function render(x){
 if(x.d===1n)return {display:x.n.toString(),approx:false};
 const sign=x.n<0n?'-':'',n=abs(x.n),whole=n/x.d;let rem=n%x.d,digits='';
 for(let i=0;i<12&&rem;i++){rem*=10n;digits+=(rem/x.d).toString();rem%=x.d;}
 if(!rem)return {display:sign+whole+(digits?'.'+digits:''),approx:false};
 // Exact fraction always retained; use up to 12 places for the rounded decimal.
 let scaled=(n*10n**12n)/x.d;const remaining=(n*10n**12n)%x.d;if(remaining*2n>=x.d)scaled++;
 const w=scaled/10n**12n,frac=(scaled%10n**12n).toString().padStart(12,'0').replace(/0+$/,'');
 return {display:x.n+'/'+x.d+' (approximately '+sign+w+(frac?'.'+frac:'')+')',approx:true};
}
function evaluate(input){
 if(typeof input!=='string')return {status:'out-of-scope'};
 // Exact whole-message commands only. No model-inferred quantities, no attachments or history.
 const source=input.trim();let normalized=source.replace(/[×]/g,'*').replace(/[÷]/g,'/').replace(/−/g,'-');
 if(/^convert\b/i.test(normalized))normalized=normalized.replace(/\b(m|ft|yd)²(?=\s|$)/g,(_m,u)=>u+'2');
 if(!/^(?:calculate|convert)\b/i.test(normalized))return {status:'out-of-scope'};
 if(source.length>MAX_LEN)return {status:'rejected',reason:'Request too long'};
 try{
  const c=normalized.match(/^calculate\s*:?\s+(.+)$/i)||normalized.match(/^calculate:\s*(.+)$/i);
  let x,unitLabel='';
  if(c){const percent=c[1].match(/^([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*%\s+of\s+([+-]?(?:\d+(?:\.\d+)?|\.\d+))$/i);if(percent)x=divide(times(signed(percent[1]),signed(percent[2])),rational(100n));else {if(!/^[\d.+*/() \t-]+$/.test(c[1]))throw Error('Use a self-contained arithmetic expression or percentage of a number');x=expression(c[1]);}}
  else {
   const m=normalized.match(/^convert\s*:?\s+([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s+([A-Za-z0-9]+)\s+to\s+([A-Za-z0-9]+)$/i)||normalized.match(/^convert:\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s+([A-Za-z0-9]+)\s+to\s+([A-Za-z0-9]+)$/i);
   if(!m||!Object.hasOwn(U,m[2])||!Object.hasOwn(U,m[3]))throw Error('Unsupported or ambiguous unit; use a listed unit exactly');
   const a=U[m[2]],b=U[m[3]];if(a.dimension!==b.dimension)throw Error('Incompatible unit dimensions');
   x=divide(times(signed(m[1]),a.factor),b.factor);unitLabel=b.label;
  }
  const r=render(x);return {status:'ok',exact:String(x.n)+'/'+String(x.d),unit:unitLabel,display:r.display+(unitLabel?' '+unitLabel:'')};
 }catch(e){return {status:'rejected',reason:String(e.message||e)};}
}
root.HECRDCalc=Object.freeze({version:'HEC-RD-CALC-0.1.0',units:Object.keys(U),evaluate});
})(globalThis);
