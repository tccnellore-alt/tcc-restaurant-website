(function(){
"use strict";
const ORIGIN="https://tcc-restaurant-website.pages.dev";
const LOCAL="http://127.0.0.1:3000";
const PRINTERS={food:"kot",drink:"POS-80C",bill:"POS-80C"};
let connectionPromise=null;
let initialized=false;
function status(message,kind){
 let el=document.getElementById("tccPrinterStatus");
 if(!el){el=document.createElement("button");el.id="tccPrinterStatus";el.type="button";el.style.cssText="border:1px solid #d8d2c2;border-radius:999px;padding:8px 12px;background:#fffdf8;color:#254b35;font:700 12px Arial;cursor:pointer";el.addEventListener("click",()=>connect(true).catch(e=>alert("Printer connection failed: "+e.message)));const host=document.querySelector(".topbar-actions");if(host)host.prepend(el);}
 el.textContent=message;el.dataset.state=kind||"idle";
 el.style.borderColor=kind==="ready"?"#39835a":kind==="error"?"#b94b42":"#d8d2c2";
 el.style.color=kind==="error"?"#a8322b":"#254b35";
}
function initSecurity(){
 if(initialized)return;
 if(!window.qz)throw new Error("QZ Tray library did not load.");
 qz.security.setCertificatePromise(function(resolve,reject){
  fetch(LOCAL+"/certificate",{method:"GET",mode:"cors",cache:"no-store",headers:{"Accept":"text/plain"}})
   .then(r=>{if(!r.ok)throw new Error("Certificate endpoint returned "+r.status);return r.text();})
   .then(resolve).catch(reject);
 });
 qz.security.setSignatureAlgorithm("SHA512");
 qz.security.setSignaturePromise(function(toSign){
  return function(resolve,reject){
   fetch(LOCAL+"/sign",{method:"POST",mode:"cors",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:toSign})})
    .then(r=>{if(!r.ok)throw new Error("Signing endpoint returned "+r.status);return r.json();})
    .then(data=>{if(!data||!data.signature)throw new Error("Signing service returned no signature.");resolve(data.signature);})
    .catch(reject);
  };
 });
 initialized=true;
}
async function connect(showErrors){
 try{
  initSecurity();
  if(qz.websocket.isActive()){status("Printers connected · Click to reconnect","ready");return true;}
  if(!connectionPromise)connectionPromise=qz.websocket.connect({host:"localhost",port:{ secure:[8181,8282,8383,8484], insecure:[8182,8283,8384,8485] }}).finally(()=>{connectionPromise=null;});
  await connectionPromise;
  status("Printers connected · QZ Tray ready","ready");
  return true;
 }catch(error){
  status("Printer offline · Retry","error");
  if(showErrors)throw error;
  console.warn("TCC printer connection:",error);
  return false;
 }
}
function esc(value){return String(value??"").replace(/₹/g,"Rs ").replace(/[\r\n\t]+/g," ").replace(/[^\x20-\x7E]/g,"?").trim();}
function rule(width){return "-".repeat(width)+"\n";}
function wrap(value,width){
 const words=esc(value).split(/\s+/);const lines=[];let line="";
 for(const word of words){if(!word)continue;if((line?line.length+1:0)+word.length>width&&line){lines.push(line);line=word;}else line+=(line?" ":"")+word;}
 if(line)lines.push(line);return lines;
}
function ticketText(order,kind,items){
 const width=42,lines=["TCC - "+(kind==="food"?"FOOD KOT":"DRINK KOT"),"KITCHEN ORDER TICKET",rule(width),
 "ORDER: "+esc(order.order_number||"-"),order.order_type==="dine-in"?"TABLE: "+esc(order.table_number||"-"):"TAKEAWAY",
 "CUSTOMER: "+esc(order.customer_name||"Guest"),
 "RECEIVED: "+(order.created_at?new Date(order.created_at).toLocaleString("en-IN"):""),rule(width)];
 items.forEach(item=>{
  if(item.combo_child)lines.push("COMBO: "+esc(item.combo_parent));
  lines.push(...wrap((Math.max(1,Number(item.quantity)||1))+" x "+cleanName(item.name),width));
  (Array.isArray(item.addons)?item.addons:[]).forEach(a=>lines.push(...wrap("  ADD: "+a.name,width)));
  if(item.fulfillment_type==="takeaway"||order.order_type==="takeaway")lines.push("  PACK AS TAKEAWAY");
  if(item.note)lines.push(...wrap("  NOTE: "+item.note,width));
  lines.push("");
 });
 if(order.customer_note){lines.push(rule(width),"ORDER NOTE:",...wrap(order.customer_note,width));}
 lines.push(rule(width),"PLEASE PREPARE","","");
 return lines.join("\n");
}
function cleanName(value){return String(value||"").replace(/\s*♛\s*BEST SELLER/gi,"").replace(/\s*✦\s*TCC\s+SPECIAL/gi,"").trim();}
function formatReceipt(kind,text){
 const rows=String(text??"").replace(/\r/g,"").split("\n");
 const output=["\x1B@"];
 rows.forEach(raw=>{
  const line=String(raw??"").replace(/₹/g,"Rs ").replace(/[·•]/g,"-").replace(/×/g,"x").replace(/[—–]/g,"-").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^\x20-\x7E]/g,"").replace(/[ \t]+$/g,"");
  if(!line){output.push("\n");return;}
  if(/^TABLE\s*:/i.test(line)){
   const table="TABLE "+line.replace(/^TABLE\s*:\s*/i,"").trim();
   output.push("\x1Ba0","-".repeat(42),"\n","\x1Ba1","\x1bE\x01","\x1d!\x11",table,"\x1d!\x00","\x1bE\x00","\n","\x1Ba0","-".repeat(42),"\n");
   return;
  }
  let align=0,bold=false,size="\x00";
  if(/^(TCC - |THE COFFEE CLUB$|NELLORE$|Good Food, Brighter Days\.$|KITCHEN ORDER TICKET$|CUSTOMER BILL$)/i.test(line)||/^PLEASE PREPARE$/i.test(line)){align=1;bold=true;size="\x10";}
  else if(/^\d+\s*x\s+/.test(line)){bold=true;size="\x10";}
  else if(/^ORDER:/i.test(line)){bold=true;}
  else if(/^GRAND TOTAL:/i.test(line)){bold=true;size="\x10";}
  else if(/^TAKEAWAY$/i.test(line)){align=1;bold=true;size="\x11";}
  output.push("\x1Ba"+align,"\x1bE"+(bold?"\x01":"\x00"),"\x1d!"+size,line,"\x1d!\x00","\x1bE\x00","\n");
  if(kind==="bill"&&/^\s*Rs .+\s+x\s+\d+\s+=\s+Rs /i.test(line))output.push("-".repeat(42),"\n");
 });
 output.push("\x1Ba0","\x1bE\x00","\x1d!\x00","\n\n");
 return output.join("");
}
async function printText(kind,text){
 const printer=PRINTERS[kind];if(!printer)throw new Error("Unknown printer route.");
 if(!await connect(false))throw new Error("QZ Tray or the local signing service is not connected. Start both and retry.");
 const found=await qz.printers.find(printer);
 const config=qz.configs.create(found,{encoding:"CP437",copies:1});
 const payload=formatReceipt(kind,text)+"\x1DV\x41\x03";
 await qz.print(config,[{type:"raw",format:"plain",data:payload}]);
 status("Last print: "+printer,"ready");
 return true;
}

async function printHtml(kind,html){
 const printer=PRINTERS[kind];if(!printer)throw new Error("Unknown printer route.");
 if(!await connect(false))throw new Error("QZ Tray or the local signing service is not connected. Start both and retry.");
 const found=await qz.printers.find(printer);
 const config=qz.configs.create(found,{margins:0,copies:1,colorType:"grayscale",jobName:"TCC "+kind.toUpperCase()+" RECEIPT"});
 const data=[{type:"pixel",format:"html",flavor:"plain",data:String(html??""),options:{pageWidth:3.15}}];
 await qz.print(config,data);
 status("Last print: "+printer,"ready");
 return true;
}
window.TCCQZ={connect,printText,printHtml,ticketText,status,printerFor:kind=>PRINTERS[kind]};
document.addEventListener("DOMContentLoaded",()=>{status("Printer service · Checking…","idle");connect(false);});
})();