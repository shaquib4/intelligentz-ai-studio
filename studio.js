/* Local demonstrations only. No network requests, storage, tracking, or form submission. */
"use strict";
const WORKFLOWS={
leads:{tag:"Intake",title:"One enquiry, one owner.",intro:"A contact form hands an enquiry to the CRM without creating another record for the same person.",normal:{id:"ENQ-014",email:"ops@example.test",consent:true,existing:[]},edge:{id:"ENQ-014",email:"ops@example.test",consent:true,existing:["ops@example.test"]},run(x){const duplicate=x.existing.includes(x.email);return["Form submission · "+x.id,duplicate?"Consent present. Email matches an existing record.":"Consent present. No matching email.",duplicate?"Keep the existing owner and log the repeat enquiry. No new lead.":"Create one CRM record and assign an owner."]}},
orders:{tag:"Reconciliation",title:"Find the order that never arrived.",intro:"Compare the incoming batch with the orders you expected, then separate missing records from duplicates.",normal:{expected:["PO-21","PO-22"],received:["PO-21","PO-22"]},edge:{expected:["PO-21","PO-22"],received:["PO-21","PO-21"]},run(x){const ids=new Set(x.received),missing=x.expected.filter(i=>!ids.has(i)),dups=x.received.filter((v,i,a)=>a.indexOf(v)!==i);return["Import · "+x.received.join(" / "),"Expected "+x.expected.join(" and ")+". "+ids.size+" distinct ID"+(ids.size===1?"":"s")+" received.",missing.length||dups.length?"Flag "+missing.join(", ")+" as missing. Ignore the duplicate "+dups.join(", ")+".":"Both expected orders are present. Release the batch."]}},
support:{tag:"Knowledge",title:"Answer only when there’s a source.",intro:"Match a question against a small approved knowledge set. Missing coverage goes to a reviewer, not a guessed answer.",normal:{question:"Where is my invoice?",topic:"invoice"},edge:{question:"Can my contract be extended?",topic:"contract"},run(x){const sources={invoice:{doc:"Billing guide, section 2",answer:"Invoices are in the Billing tab."}};const hit=sources[x.topic];return[x.question,hit?"Approved passage found: "+hit.doc+".":"No approved passage covers contract extensions.",hit?hit.answer+" Cite "+hit.doc+".":"Escalate to the support owner. Do not send an invented answer."]}},
documents:{tag:"Extraction",title:"A missing field shouldn’t slip through.",intro:"Check the fields extracted from a sample invoice before passing it to an internal review queue.",normal:{id:"INV-07",total:1800,currency:"INR"},edge:{id:"INV-07",total:null,currency:"INR"},run(x){const ok=Number.isFinite(x.total)&&!!x.currency;return[x.id+" · total: "+(x.total===null?"not found":x.currency+" "+x.total),ok?"Invoice ID, total and currency are present.":"The total is missing. A blank is not a zero.",ok?"Queue the complete draft for a reviewer. No payment is made.":"Hold the draft and ask the reviewer to check the original."]}},
integrations:{tag:"Delivery",title:"Retry the message, not the side effect.",intro:"Keep a delivery receipt for each event so that repeating a webhook doesn't repeat the work.",normal:{event:"evt_214",seen:[]},edge:{event:"evt_214",seen:["evt_214"]},run(x){const seen=x.seen.includes(x.event);return["Webhook received · "+x.event,seen?"A completed receipt already exists for this event.":"No completed receipt exists for this event.",seen?"Acknowledge the retry without creating another job.":"Create one downstream job and record its delivery receipt."]}},
engineering:{tag:"Reliability",title:"Make a bug reproducible.",intro:"A sample order endpoint should return an empty line list for an empty order, not a server error.",normal:{id:"A-40",lines:["item-1","item-2"]},edge:{id:"A-41",lines:null},run(x){const lines=x.lines??[];return["GET /orders/"+x.id,Array.isArray(x.lines)?"Line items are present.":"The upstream line list is null. Normalize it to an empty list.","Return HTTP 200 with "+lines.length+" line items. "+(lines.length?"Verify the everyday path.":"Keep this input as a regression test.")]}}
};
const ACCEPTANCE={
 leads:"Replaying one enquiry never creates a second CRM record.",
 orders:"Report the missing order and the duplicate separately.",
 support:"An unsupported question never becomes an invented answer.",
 documents:"A missing total stops the invoice draft from advancing.",
 integrations:"The same event ID never creates a second downstream job.",
 engineering:"A null line-item list returns a valid empty list, not an error."
};
const NAMES={leads:"Lead intake",orders:"Order reconciliation",support:"Support answers",documents:"Document review",integrations:"App integrations",engineering:"Custom engineering"};
const el=id=>document.getElementById(id),btns=Array.from(document.querySelectorAll("button[data-key]")),interest=el("interest");
let selected="leads",edge=false;
function updateBrief(){
  const topic=interest.value,subject="Intelligentz project enquiry: "+topic;
  const body="Hi Intelligentz,\n\nI’d like to discuss "+topic.toLowerCase()+".\n\nWhat starts the workflow:\nTools involved:\nWhere it gets stuck:\nWhat a successful test would look like:\n\nThanks,";
  el("preview-brief").textContent=subject+"\n\n"+body;
}
function render(announce=true){
  const w=WORKFLOWS[selected];
  btns.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.key===selected)));
  el("normal").setAttribute("aria-pressed",String(!edge));el("exception").setAttribute("aria-pressed",String(edge));
  el("sample-tag").textContent=w.tag;el("sample-title").textContent=w.title;el("sample-intro").textContent=w.intro;
  const row=w.run(edge?w.edge:w.normal);
  ["input","check","output"].forEach((id,i)=>el(id).textContent=row[i]);
  el("result").dataset.state=edge?"exception":"normal";
  const test=document.createElement("strong");test.textContent="Test: ";el("acceptance").replaceChildren(test,document.createTextNode(ACCEPTANCE[selected]));
  if(announce)el("announcement").textContent=w.tag+", "+(edge?"exception":"standard")+" case. "+row[2];
}
function choose(key){if(!Object.hasOwn(WORKFLOWS,key))return;selected=key;edge=false;interest.value=NAMES[selected];updateBrief();render()}
btns.forEach(b=>b.addEventListener("click",()=>choose(b.dataset.key)));
document.querySelectorAll("a[data-jump]").forEach(a=>a.addEventListener("click",()=>choose(a.dataset.jump)));
el("normal").addEventListener("click",()=>{edge=false;render()});el("exception").addEventListener("click",()=>{edge=true;render()});
document.querySelector(".sample-link").addEventListener("click",()=>{interest.value=NAMES[selected];updateBrief()});
interest.addEventListener("change",updateBrief);el("email-brief").addEventListener("click",()=>{const panel=el("preview-brief");panel.hidden=!panel.hidden;el("email-brief").setAttribute("aria-expanded",String(!panel.hidden));});updateBrief();render(false);

/* Independent, no-network hero demonstration. Uses the same reconciliation function as the lab. */
const heroRun=el("hero-run"),heroSample=heroRun.closest(".hero-sample");
let heroEdge=false;
function renderHero(){
  const w=WORKFLOWS.orders,row=w.run(heroEdge?w.edge:w.normal);
  heroSample.dataset.edge=String(heroEdge);
  el("hero-state").textContent=heroEdge?"Review required":"Batch cleared";
  el("hero-input").textContent=row[0];
  el("hero-output").textContent=row[2];
  el("hero-run-label").textContent=heroEdge?"Restore standard order batch":"Try missing + duplicate orders";
  el("flow-received").textContent=heroEdge?"PO-21 · 21":"PO-21 · 22";
}
heroRun.addEventListener("click",()=>{
  heroEdge=!heroEdge;renderHero();heroSample.classList.remove("flash");
  void heroSample.offsetWidth;
  heroSample.classList.add("flash");
});
renderHero();
if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches){requestAnimationFrame(()=>heroSample.classList.add("flash"));}
