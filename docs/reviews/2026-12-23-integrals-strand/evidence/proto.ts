import { parseAnswer } from "/Users/kangaroologist/Developer/ap-calculus-practice-strands/src/grading";
import { evaluator, MathDomainError } from "/Users/kangaroologist/Developer/ap-calculus-practice-strands/src/math";
type E=any; const {calc,D}=evaluator(50) as any;
const bars=(e:E):E=>Array.isArray(e)?(e[0]==="Ln"&&!(Array.isArray(e[1])&&e[1][0]==="Abs")?["Ln",["Abs",bars(e[1])]]:[e[0],...e.slice(1).map(bars)]):e;
const C1="0.7390851",C2="-1.6180339";
function once(f:E,F:E,iv:number[][]):string{ let ok=0,bad=0,undef=0; const h=new D("1e-12"); const cd:any[]=[];
 for(let i=0;i<24;i++){const [a,b]=iv[i%iv.length]; const x=new D(a).plus(new D(b-a).times((i*0.6180339887)%1)); let v; try{v=calc(f,{x})}catch{continue}
  try{const at=(X:any,c:string)=>calc(F,{x:X,C:new D(c)}); const s=at(x.plus(h),C1).minus(at(x.minus(h),C1)).div(h.times(2));
   s.minus(v).abs().gt(new D("1e-12").plus(v.abs().times("1e-10")))?bad++:ok++; cd.push(at(x,C1).minus(at(x,C2)));}catch(e){if(e instanceof MathDomainError)undef++;else throw e}}
 if(bad)return "different"; if(undef)return "domain"; const k=cd[0]; if(k.abs().lt("1e-20"))return "constant missing"; if(cd.some(c=>c.minus(k).abs().gt("1e-20")))return "C not a constant term"; return "correct";}
function g(f:string,F:string,iv=[[-2.5,-0.2],[0.2,2.5]]){const fe=parseAnswer(f,["x"]),Fe=parseAnswer(F,["x","C"]); let r=once(fe,Fe,iv); if(r==="domain"&&once(fe,bars(Fe),iv)==="correct")r="correct + bars note"; return r;}
const T:[string,string,number[][]?][]=[["x","\\frac{x^2}{2}+C"],["x","\\frac{x^2}{2}+1"],["x","\\frac{x^2}{2}-C"],["x","\\frac{x^2}{2}+Cx"],["\\frac1x","\\ln x+C"],["\\frac1x","\\ln|x|+C"],["\\frac1x","\\ln|x|"],["\\frac1x","\\ln|Cx|"],["\\frac{1}{(x-1)(x+2)}","\\frac13\\ln\\left|\\frac{x-1}{x+2}\\right|+C",[[-4,-2.2],[-1.8,0.8],[1.2,3]]],["\\frac{1}{(x-1)(x+2)}","\\frac13\\ln(x-1)-\\frac13\\ln(x+2)+C",[[-4,-2.2],[-1.8,0.8],[1.2,3]]],["\\tan(x)","-\\ln(\\cos(x))+C",[[-1.4,1.4],[1.8,4.4]]],["\\tan(x)","\\ln|\\sec(x)|+C",[[-1.4,1.4],[1.8,4.4]]],["\\sin(x)\\cos(x)","-\\frac{\\cos(2x)}{4}+C"],["\\frac{1}{x^2+6x+10}","\\arctan(x+3)+C"],["x\\sqrt{x+1}","\\frac25(x+1)^{5/2}-\\frac23(x+1)^{3/2}+C",[[-0.8,0],[0.2,3]]],["xe^x","(x-1)e^x+C"],["2x(x^2+1)^4","\\frac{(x^2+1)^4}{4}+C"]];
for(const [f,F,iv] of T){let r; try{r=g(f,F,iv)}catch(e){r="THROW "+(e as Error).message} console.log(r.padEnd(24),f,"|",F)}
const num=(k:string,a:string)=>{const K=calc(parseAnswer(k,["x"]),{}),A=calc(parseAnswer(a,["x"]),{});return K.minus(A).abs().lt("1e-30")?"exact":K.minus(A).abs().lt("1e-3")?"rounded decimal":"different"};
for(const [k,a] of [["\\frac{\\pi}{4}","0.785"],["\\frac{\\pi}{4}","\\arctan(1)"],["\\frac{\\pi}{4}","0.785398163397448"],["\\frac52","2.5"],["\\frac13\\ln2","\\ln(2^{1/3})"],["\\frac{61}{3}","20.333"],["\\frac{e-1}{2}","\\frac{e}{2}-\\frac12"]]) console.log(num(k,a).padEnd(24),k,"|",a);
