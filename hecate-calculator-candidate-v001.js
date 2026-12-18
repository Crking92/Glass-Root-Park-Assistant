// HEC-RD-REFINE-001: bounded, local calculator; no network, eval or storage.
function hecateCalculate(input){
 if(typeof input!=='string'||input.length>160)return null;
 let q=input.trim().toLowerCase().replace(/[?]$/,'').trim();
 const prefix=/^(?:what is|what's|calculate|compute|convert)\s+/;
 if(!prefix.test(q))return null;
 q=q.replace(prefix,'').replace(/\bmultiplied by\b|\btimes\b/g,'*').replace(/\bdivided by\b/g,'/').replace(/\bplus\b/g,'+').replace(/\bminus\b/g,'-').replace(/[×]/g,'*').replace(/[÷]/g,'/').replace(/−/g,'-');
 const n='[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?';
 const finite=x=>Number.isFinite(x)&&Math.abs(x)<=1e15;
 const fmt=x=>String(Number(x.toPrecision(12)));
 const units={mm:['length',.001],cm:['length',.01],m:['length',1],km:['length',1000],in:['length',.0254],ft:['length',.3048],yd:['length',.9144],mi:['length',1609.344],mg:['mass',.001],g:['mass',1],kg:['mass',1000],lb:['mass',453.59237],oz:['mass',28.349523125],ml:['volume',.001],l:['volume',1], 'us gal':['volume',3.785411784], 'm²':['area',1], 'ft²':['area',.09290304],acre:['area',4046.8564224],ha:['area',10000]};
 const alias={meters:'m',meter:'m',metres:'m',feet:'ft',foot:'ft',inches:'in',inch:'in',kilometers:'km',centimeters:'cm',millimeters:'mm',miles:'mi',grams:'g',kilograms:'kg',pounds:'lb',ounces:'oz',liters:'l',litres:'l',milliliters:'ml',acres:'acre',hectares:'ha','square feet':'ft²','square meters':'m²','degrees celsius':'c','degrees fahrenheit':'f',celsius:'c',fahrenheit:'f',kelvin:'k','°c':'c','°f':'f'};
 const unit=s=>alias[s]||s;
 let m=q.match(new RegExp('^('+n+')\\s+([a-z°² ]+)\\s+(?:to|in)\\s+([a-z°² ]+)$'));
 if(m){let x=Number(m[1]),a=unit(m[2].trim()),b=unit(m[3].trim()),y;if(!finite(x))return null;
 if(['c','f','k'].includes(a)&&['c','f','k'].includes(b)){let k=a==='c'?x+273.15:a==='f'?(x-32)*5/9+273.15:x;if(k<0)return null;y=b==='c'?k-273.15:b==='f'?(k-273.15)*9/5+32:k;}
 else{if(!Object.hasOwn(units,a)||!Object.hasOwn(units,b)||units[a][0]!==units[b][0])return null;y=x*units[a][1]/units[b][1];}
 return finite(y)?fmt(x)+' '+a+' is '+fmt(y)+' '+b+'.':null;}
 m=q.match(new RegExp('^('+n+')\\s*(?:%|percent)\\s+of\\s+('+n+')$'));
 if(m){let a=Number(m[1]),b=Number(m[2]),v=a/100*b;return [a,b,v].every(finite)?fmt(a)+' percent of '+fmt(b)+' is '+fmt(v)+'.':null;}
 q=q.replace(/,/g,','); // grouping deliberately unsupported, never silently remove commas
 if(!/^[0-9e.+*/^()\s-]+$/.test(q)||!/[+*/^-]/.test(q))return null;
 const tokens=q.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[+*/^()-]/g)||[];
 if(tokens.length>64||tokens.join('')!==q.replace(/\s/g,''))return null;
 let i=0;const check=x=>{if(!finite(x))throw Error('range');return x;};
 function atom(){let t=tokens[i++];if(t==='('){let x=expr();if(tokens[i++]!==')')throw Error('paren');return x;}if(!t||!new RegExp('^'+n+'$').test(t))throw Error('number');return check(Number(t));}
 function power(){let x=atom();if(tokens[i]==='^'){i++;x=check(x**unary());}return x;}
 function unary(){if(tokens[i]==='+'){i++;return unary();}if(tokens[i]==='-'){i++;return -unary();}return power();}
 function term(){let x=unary();while(tokens[i]==='*'||tokens[i]==='/'){let op=tokens[i++],y=unary();x=check(op==='*'?x*y:x/y);}return x;}
 function expr(){let x=term();while(tokens[i]==='+'||tokens[i]==='-'){let op=tokens[i++],y=term();x=check(op==='+'?x+y:x-y);}return x;}
 try{let x=expr();return i===tokens.length?q+' equals '+fmt(x)+'.':null;}catch{return null;}
}
