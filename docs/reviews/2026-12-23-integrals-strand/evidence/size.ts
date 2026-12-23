import { zlibSync, strToU8 } from "/Users/kangaroologist/Developer/ap-calculus-practice-strands/node_modules/fflate";
import QRCode from "/Users/kangaroologist/Developer/ap-calculus-practice-strands/node_modules/qrcode";
const R=Math.random, hex=()=>Array.from({length:8},()=>"0123456789abcdef"[Math.floor(R()*16)]).join("");
const now=Date.parse("2026-12-23T01:00:00Z");
for (const n of [28,48,70,95]) {
  const sig:string[]=[]; const s=()=>{sig.push(hex());return sig.length-1};
  const rows=Array.from({length:n},(_,i)=>[i,[now+Math.floor(R()*1e10),+(R()*100).toFixed(8),+(R()*10).toFixed(8),0,Math.floor(R()*180),0,Math.floor(R()*30),Math.floor(R()*4),2,now-Math.floor(R()*1e10)],[2,1,0,0,s()],[1,1,0,0,s()],0,Math.floor(R()*5),0,now-Math.floor(R()*1e10),Math.floor(R()*1000),Math.floor(R()*40)]);
  const recent=Array.from({length:10},s);
  const a=[5,now,now,[6,7],4000,12,Array.from({length:31},(_,i)=>[20000+i,Math.floor(R()*60)]),sig,recent,[],rows];
  const body=Buffer.from(zlibSync(strToU8(JSON.stringify(a)),{level:9})).toString("base64url");
  let v="none"; try{v=String(QRCode.create("https://ap-calculus-practice.pages.dev/#progress=DSP2.00000000."+body,{errorCorrectionLevel:"L"}).version)}catch{}
  console.log(n,"skills: code",body.length+14,"chars, signatures",sig.length,", QR version (L)",v);
}
