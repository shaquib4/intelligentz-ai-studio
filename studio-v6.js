/* Local demonstrations only. No network requests, storage, tracking, or form submission. */
"use strict";
const WORKFLOWS = {
  leads: {
    tag: "Intake",
    title: "One enquiry, one owner.",
    intro:
      "A contact form hands an enquiry to the CRM without creating another record for the same person.",
    normal: { id: "ENQ-014", email: "ops@example.test", consent: true, existing: [] },
    edge: { id: "ENQ-014", email: "ops@example.test", consent: true, existing: ["ops@example.test"] },
    run(x) {
      const duplicate = x.existing.includes(x.email);
      return [
        "Form submission · " + x.id,
        duplicate
          ? "Consent present. Email matches an existing record."
          : "Consent present. No matching email.",
        duplicate
          ? "Keep the existing owner and log the repeat enquiry. No new lead."
          : "Create one CRM record and assign an owner.",
      ];
    },
  },
  orders: {
    tag: "Reconciliation",
    title: "Find the order that never arrived.",
    intro:
      "Compare the incoming batch with the orders you expected, then separate missing records from duplicates.",
    normal: { expected: ["PO-21", "PO-22"], received: ["PO-21", "PO-22"] },
    edge: { expected: ["PO-21", "PO-22"], received: ["PO-21", "PO-21"] },
    run(x) {
      const ids = new Set(x.received),
        missing = x.expected.filter((i) => !ids.has(i)),
        dups = x.received.filter((v, i, a) => a.indexOf(v) !== i);
      return [
        "Import · " + x.received.join(" / "),
        "Expected " +
          x.expected.join(" and ") +
          ". " +
          ids.size +
          " distinct ID" +
          (ids.size === 1 ? "" : "s") +
          " received.",
        missing.length || dups.length
          ? "Flag " + missing.join(", ") + " as missing. Ignore the duplicate " + dups.join(", ") + "."
          : "Both expected orders are present. Release the batch.",
      ];
    },
  },
  support: {
    tag: "Knowledge",
    title: "Answer only when there’s a source.",
    intro:
      "Match a question against a small approved knowledge set. Missing coverage goes to a reviewer, not a guessed answer.",
    normal: { question: "Where is my invoice?", topic: "invoice" },
    edge: { question: "Can my contract be extended?", topic: "contract" },
    run(x) {
      const sources = {
        invoice: { doc: "Billing guide, section 2", answer: "Invoices are in the Billing tab." },
      };
      const hit = sources[x.topic];
      return [
        x.question,
        hit
          ? "Approved passage found: " + hit.doc + "."
          : "No approved passage covers contract extensions.",
        hit
          ? hit.answer + " Cite " + hit.doc + "."
          : "Escalate to the support owner. Do not send an invented answer.",
      ];
    },
  },
  documents: {
    tag: "Extraction",
    title: "A missing field shouldn’t slip through.",
    intro:
      "Check the fields extracted from a sample invoice before passing it to an internal review queue.",
    normal: { id: "INV-07", total: 1800, currency: "INR" },
    edge: { id: "INV-07", total: null, currency: "INR" },
    run(x) {
      const ok = Number.isFinite(x.total) && !!x.currency;
      return [
        x.id + " · total: " + (x.total === null ? "not found" : x.currency + " " + x.total),
        ok ? "Invoice ID, total and currency are present." : "The total is missing. A blank is not a zero.",
        ok
          ? "Queue the complete draft for a reviewer. No payment is made."
          : "Hold the draft and ask the reviewer to check the original.",
      ];
    },
  },
  integrations: {
    tag: "Delivery",
    title: "Retry the message, not the side effect.",
    intro: "Keep a delivery receipt for each event so that repeating a webhook doesn't repeat the work.",
    normal: { event: "evt_214", seen: [] },
    edge: { event: "evt_214", seen: ["evt_214"] },
    run(x) {
      const seen = x.seen.includes(x.event);
      return [
        "Webhook received · " + x.event,
        seen
          ? "A completed receipt already exists for this event."
          : "No completed receipt exists for this event.",
        seen
          ? "Acknowledge the retry without creating another job."
          : "Create one downstream job and record its delivery receipt.",
      ];
    },
  },
  engineering: {
    tag: "Reliability",
    title: "Make a bug reproducible.",
    intro:
      "A sample order endpoint should return an empty line list for an empty order, not a server error.",
    normal: { id: "A-40", lines: ["item-1", "item-2"] },
    edge: { id: "A-41", lines: null },
    run(x) {
      const lines = x.lines ?? [];
      return [
        "GET /orders/" + x.id,
        Array.isArray(x.lines)
          ? "Line items are present."
          : "The upstream line list is null. Normalize it to an empty list.",
        "Return HTTP 200 with " +
          lines.length +
          " line items. " +
          (lines.length ? "Verify the everyday path." : "Keep this input as a regression test."),
      ];
    },
  },
};
const ACCEPTANCE = {
  leads: "Replaying one enquiry never creates a second CRM record.",
  orders: "Report the missing order and the duplicate separately.",
  support: "An unsupported question never becomes an invented answer.",
  documents: "A missing total stops the invoice draft from advancing.",
  integrations: "The same event ID never creates a second downstream job.",
  engineering: "A null line-item list returns a valid empty list, not an error.",
};
const NAMES = {
  leads: "Lead intake",
  orders: "Order reconciliation",
  support: "Support answers",
  documents: "Document review",
  integrations: "App integrations",
  engineering: "Custom engineering",
};
const el = (id) => document.getElementById(id),
  interest = el("interest");
const btns = Object.entries(NAMES).map(([key, name], i) => {
  const b = document.createElement("button");
  b.dataset.key = key;
  const num = document.createElement("small");
  num.textContent = "0" + (i + 1);
  b.append(num, name);
  document.querySelector(".switcher").append(b);
  return b;
});
let selected = "leads",
  edge = false;
const briefs = {
  leads: [
    "A new enquiry arrives through our contact form.",
    "Form, email and CRM",
    "A repeat submission creates another lead.",
  ],
  orders: [
    "A supplier sends the day’s orders.",
    "Email and our order spreadsheet",
    "Duplicates can hide a missing order.",
  ],
  support: [
    "A customer asks a billing question.",
    "Support inbox and billing guide",
    "Agents have to search several documents.",
  ],
  documents: [
    "An invoice arrives as a PDF.",
    "Email and an approval queue",
    "A missing total sometimes appears as a zero.",
  ],
  integrations: [
    "Our app receives a webhook.",
    "API and job queue",
    "Repeating the webhook runs the same job twice.",
  ],
  engineering: [
    "A customer opens an empty order.",
    "Orders API and web app",
    "The server fails when there are no line items.",
  ],
};
function updateBrief() {
  const topic = interest.value,
    key = Object.keys(NAMES).find((k) => NAMES[k] === topic);
  const [start, tools, issue] = briefs[key] || [
    "A weekly report is due.",
    "Two spreadsheets",
    "We copy the same totals by hand.",
  ];
  const test = ACCEPTANCE[key] || "The report matches both source sheets without manual entry.";
  el("preview-brief").textContent =
    "Project: " +
    topic +
    "\n\nTrigger: " +
    start +
    "\nTools: " +
    tools +
    "\nProblem: " +
    issue +
    "\n\nSuccess test: " +
    test;
}
function render(announce = true) {
  const w = WORKFLOWS[selected];
  btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.key === selected)));
  el("normal").setAttribute("aria-pressed", String(!edge));
  el("exception").setAttribute("aria-pressed", String(edge));
  el("sample-tag").textContent = w.tag;
  el("sample-title").textContent = w.title;
  el("sample-intro").textContent = w.intro;
  const row = w.run(edge ? w.edge : w.normal);
  ["input", "check", "output"].forEach((id, i) => (el(id).textContent = row[i]));
  el("result").dataset.state = edge ? "exception" : "normal";
  const test = document.createElement("strong");
  test.textContent = "Test: ";
  el("acceptance").replaceChildren(test, document.createTextNode(ACCEPTANCE[selected]));
  if (announce)
    el("announcement").textContent = w.tag + ", " + (edge ? "exception" : "standard") + " case. " + row[2];
}
function choose(key) {
  if (!Object.hasOwn(WORKFLOWS, key)) return;
  selected = key;
  edge = false;
  interest.value = NAMES[selected];
  updateBrief();
  render();
}
btns.forEach((b) => b.addEventListener("click", () => choose(b.dataset.key)));
document
  .querySelectorAll("a[data-jump]")
  .forEach((a) => a.addEventListener("click", () => choose(a.dataset.jump)));
el("normal").addEventListener("click", () => {
  edge = false;
  render();
});
el("exception").addEventListener("click", () => {
  edge = true;
  render();
});
document.querySelector(".sample-link").addEventListener("click", () => {
  interest.value = NAMES[selected];
  updateBrief();
  setBriefOpen(true);
});
function setBriefOpen(on) {
  el("preview-brief").hidden = !on;
  el("email-brief").setAttribute("aria-expanded", String(on));
  el("email-brief").firstChild.textContent = on ? "Hide brief " : "Preview brief ";
}
interest.addEventListener("change", updateBrief);
el("email-brief").addEventListener("click", () => setBriefOpen(el("preview-brief").hidden));
updateBrief();
render(false);
const menu = document.querySelector(".menu");
function toggleMenu(on) {
  menu.setAttribute("aria-expanded", String(on));
  el("nav").classList.toggle("visible", on);
  if (on) el("nav").querySelector("a").focus({ preventScroll: true });
}
menu.onclick = () => toggleMenu(menu.getAttribute("aria-expanded") !== "true");
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    toggleMenu(false);
    menu.focus();
  }
});
document.addEventListener("focusin", (e) => {
  if (!menu.contains(e.target) && !el("nav").contains(e.target)) toggleMenu(false);
});
const diagrams = {
  automation: ["01 / Order routing", "Incoming orders", "Release batch", "Review issues"],
  agents: ["02 / Support assistant", "Customer question", "Cite source", "Ask support"],
  software: ["03 / API checks", "Order request", "Return items", "Return empty list"],
};
const tabs = [...document.querySelectorAll("details")];
function reveal(tab) {
  tabs.forEach((d) => (d.open = d === tab));
  const labels = diagrams[tab.id];
  document.querySelectorAll("#fig,.source,.targets div").forEach((n, i) => (n.textContent = labels[i]));
}
tabs.forEach((tab) =>
  tab.querySelector("summary").addEventListener("click", (e) => {
    if (!tab.open) {
      e.preventDefault();
      reveal(tab);
    }
  }),
);
function targetTab(hash) {
  const t = tabs.find((t) => "#" + t.id === hash);
  if (t && !t.open) reveal(t);
}
document.querySelectorAll(".strip a").forEach((a) => (a.onclick = () => targetTab(a.hash)));
window.addEventListener("hashchange", () => targetTab(location.hash));
targetTab(location.hash);
const dialog = document.querySelector("dialog");
let heroEdge = false;
function demonstrate(fail) {
  heroEdge = fail;
  const orders = WORKFLOWS.orders,
    batch = fail ? orders.edge : orders.normal;
  el("order2").textContent = batch.received[1];
  dialog.dataset.review = String(fail);
  el("hero-state").textContent = fail ? "Hold for review" : "Batch cleared";
  el("hero-output").textContent = orders.run(batch)[2];
  el("hero-run").textContent = fail ? "Restore PO-22" : "Try a duplicate";
}
el("open-demo").onclick = () => {
  demonstrate(false);
  dialog.showModal();
};
el("hero-run").onclick = () => demonstrate(!heroEdge);
el("close").onclick = () => dialog.close();
dialog.addEventListener("click", (e) => {
  if (e.target === dialog || e.target.closest("a")) {
    dialog.close();
    if (heroEdge && e.target.closest("a")) {
      edge = true;
      render();
    }
  }
});
const motion = matchMedia("(prefers-reduced-motion: reduce)"),
  hero = document.querySelector(".hero"),
  art = document.querySelector(".sculpture");
hero.addEventListener("pointermove", (e) => {
  if (motion.matches || e.pointerType !== "mouse") return;
  const box = hero.getBoundingClientRect(),
    x = (e.clientX - box.left) / box.width - 0.5,
    y = (e.clientY - box.top) / box.height - 0.5;
  art.style.transform = "translate(" + x * 20 + "px," + y * 17 + "px) rotate(" + x * 6 + "deg)";
});
hero.addEventListener("pointerleave", () => (art.style.transform = ""));
