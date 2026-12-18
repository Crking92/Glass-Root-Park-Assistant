// HEC-RD-REFINE-001: bounded, local calculator; no network, eval or storage.
function hecateCalculate(input){
 if(typeof input!=='string'||input.length>160)return null;
 let q=input.trim().toLowerCase().replace(/[?]$/,'').trim();
 const prefix=/^(?:what is|what's|calculate|compute|convert|how much is|how many)\s+/;
 if(!prefix.test(q))return null;
 q=q.replace(prefix,'').replace(/\bmultiplied by\b|\btimes\b/g,'*').replace(/\bdivided by\b/g,'/').replace(/\bplus\b/g,'+').replace(/\bminus\b/g,'-').replace(/[×]/g,'*').replace(/[÷]/g,'/').replace(/−/g,'-');
 const n='[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?';
 const finite=x=>Number.isFinite(x)&&Math.abs(x)<=1e15&&(x===0||Math.abs(x)>=1e-100);
 const fmt=x=>String(Number(x.toPrecision(12)));
 const units={mm:['length',.001],cm:['length',.01],m:['length',1],km:['length',1000],in:['length',.0254],ft:['length',.3048],yd:['length',.9144],mi:['length',1609.344],mg:['mass',.001],g:['mass',1],kg:['mass',1000],lb:['mass',453.59237],oz:['mass',28.349523125],ml:['volume',.001],l:['volume',1], 'us gal':['volume',3.785411784], 'm²':['area',1], 'ft²':['area',.09290304],acre:['area',4046.8564224],ha:['area',10000]};
 const alias={meters:'m',meter:'m',metres:'m',feet:'ft',foot:'ft',inches:'in',inch:'in',kilometers:'km',centimeters:'cm',millimeters:'mm',miles:'mi',grams:'g',kilograms:'kg',pounds:'lb',ounces:'oz',liters:'l',litres:'l',milliliters:'ml',acres:'acre',hectares:'ha','square feet':'ft²','square meters':'m²','degrees celsius':'c','degrees fahrenheit':'f',celsius:'c',fahrenheit:'f',kelvin:'k','°c':'c','°f':'f'};
 const unit=s=>Object.hasOwn(alias,s)?alias[s]:s;
 const gcd=(a,b)=>{a=a<0n?-a:a;while(b){let t=a%b;a=b;b=t;}return a||1n;};
 function rat(a,b=1n){if(!b)throw Error('zero');if(b<0n){a=-a;b=-b;}let g=gcd(a,b);a/=g;b/=g;if(a.toString().length>200||b.toString().length>200|| (a<0n?-a:a)>1000000000000000n*b)throw Error('range');return [a,b];}
 function literal(t){let m=t.match(/^(\d+(?:\.\d*)?|\.\d+)(?:e([+-]?\d+))?$/);if(!m)throw Error('number');let p=m[1].split('.'),e=Number(m[2]||0)-(p[1]||'').length;if(Math.abs(e)>100)throw Error('exponent');let a=BigInt(p.join(''));return e>=0?rat(a*10n**BigInt(e)):rat(a,10n**BigInt(-e));}
 function render(x){let [a,b]=x;let sign=a<0n?'-':'';if(a<0n)a=-a;let whole=a/b,rem=a%b,frac='';while(rem&&frac.length<100){rem*=10n;frac+=String(rem/b);rem%=b;}if(rem){let v=Number(x[0])/Number(x[1]);if(!Number.isFinite(v)||v===0)throw Error('range');return 'approximately '+fmt(v);}return sign+whole+(frac?'.'+frac:'');}

 const parse=t=>{let neg=t.startsWith('-');let x=literal(t.replace(/^[+-]/,''));return neg?[-x[0],x[1]]:x;};
 const mul=(x,y)=>rat(x[0]*y[0],x[1]*y[1]),div=(x,y)=>rat(x[0]*y[1],x[1]*y[0]),add=(x,y)=>rat(x[0]*y[1]+y[0]*x[1],x[1]*y[1]),sub=(x,y)=>add(x,[-y[0],y[1]]);
 const R=t=>parse(String(t));
 let m=q.match(new RegExp('^('+n+')\\s+([a-z°² ]+)\\s+(?:to|in)\\s+([a-z°² ]+)$'));
 if(m){try{let x=parse(m[1]),a=unit(m[2].trim()),b=unit(m[3].trim()),y;
 if(['c','f','k'].includes(a)&&['c','f','k'].includes(b)){let k=a==='c'?add(x,R('273.15')):a==='f'?add(mul(sub(x,R(32)),rat(5n,9n)),R('273.15')):x;if(k[0]<0n)return null;y=b==='c'?sub(k,R('273.15')):b==='f'?add(mul(sub(k,R('273.15')),rat(9n,5n)),R(32)):k;}
 else{if(!Object.hasOwn(units,a)||!Object.hasOwn(units,b)||units[a][0]!==units[b][0])return null;y=div(mul(x,R(units[a][1])),R(units[b][1]));}
 return render(x)+' '+a+' is '+render(y)+' '+b+'.';}catch{return null;}}
 m=q.match(new RegExp('^('+n+')\\s*(?:%|percent)\\s+of\\s+('+n+')$'));
 if(m){try{let a=parse(m[1]),b=parse(m[2]),v=mul(div(a,R(100)),b);return render(a)+' percent of '+render(b)+' is '+render(v)+'.';}catch{return null;}}
 m=q.match(new RegExp('^(?:the )?(?:square root of|sqrt)\\s*('+n+')$'));
 if(m){try{let x=parse(m[1]);if(x[0]<0n)return null;const root=a=>{if(a<2n)return a;let b=a,c=(b+1n)/2n;while(c<b){b=c;c=(b+a/b)/2n;}return b;};let a=root(x[0]),b=root(x[1]);let v=a*a===x[0]&&b*b===x[1]?render(rat(a,b)):'approximately '+fmt(Math.sqrt(Number(x[0])/Number(x[1])));return 'The square root of '+render(x)+' is '+v+'.';}catch{return null;}}
 m=q.match(new RegExp('^(?:the )?percent(?:age)? (change|increase|decrease) from ('+n+') to ('+n+')$'));
 if(m){try{let a=parse(m[2]),b=parse(m[3]);if(a[0]<=0n)return null;let v=mul(div(sub(b,a),a),R(100));if(m[1]==='increase'&&v[0]<0n||m[1]==='decrease'&&v[0]>0n)return null;let direction=v[0]<0n?'decrease':v[0]>0n?'increase':'change';return render(rat(v[0]<0n?-v[0]:v[0],v[1]))+' percent '+direction+'.';}catch{return null;}}
 m=q.match(new RegExp('^('+n+')\\s+(increased|decreased) by\\s+('+n+')\\s*(?:%|percent)$'));
 if(m){try{let a=parse(m[1]),p=parse(m[3]);if(p[0]<0n||a[0]<0n)return null;let d=mul(a,div(p,R(100)));return render(m[2]==='increased'?add(a,d):sub(a,d))+'.';}catch{return null;}}
 q=q.replace(/,/g,','); // grouping deliberately unsupported, never silently remove commas
 if(!/^[0-9e.+*/^()\s-]+$/.test(q)||!/[+*/^-]/.test(q))return null;
 const tokens=q.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[+*/^()-]/g)||[];
 if(tokens.length>64||tokens.join('')!==q.replace(/\s/g,''))return null;
 let i=0;
 // Exact bounded rational arithmetic for numeric expressions.
 function atom(){let t=tokens[i++];if(t==='('){let x=expr();if(tokens[i++]!==')')throw Error('paren');return x;}return literal(t||'');}
 function power(){let x=atom();if(tokens[i]==='^'){i++;let y=unary();if(y[1]!==1n||y[0]<-100n||y[0]>100n||(!x[0]&&!y[0]))throw Error('power');let e=y[0];if(e<0n){x=[x[1],x[0]];e=-e;}x=rat(x[0]**e,x[1]**e);}return x;}
 function unary(){if(tokens[i]==='+'){i++;return unary();}if(tokens[i]==='-'){i++;let x=unary();return [-x[0],x[1]];}return power();}
 function term(){let x=unary();while(tokens[i]==='*'||tokens[i]==='/'){let op=tokens[i++],y=unary();x=op==='*'?rat(x[0]*y[0],x[1]*y[1]):rat(x[0]*y[1],x[1]*y[0]);}return x;}
 function expr(){let x=term();while(tokens[i]==='+'||tokens[i]==='-'){let op=tokens[i++],y=term();x=rat(x[0]*y[1]+(op==='+'?1n:-1n)*y[0]*x[1],x[1]*y[1]);}return x;}
 try{let x=expr();return i===tokens.length?q+' equals '+render(x)+'.':null;}catch{return null;}
}
