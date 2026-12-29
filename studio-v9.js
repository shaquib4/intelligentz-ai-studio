/* Local demonstrations only. No network requests, storage, tracking, or form submission. */
"use strict";
const WORKFLOWS = {
  leads: {
    tag: "Intake",
    title: "One enquiry, one owner.",
    intro:
      "When someone fills out your form twice, your team still sees just one customer record.",
    normal: {
      id: "ENQ-014",
      email: "ops@example.test",
      consent: true,
      existing: [],
    },
    edge: {
      id: "ENQ-014",
      email: "ops@example.test",
      consent: true,
      existing: ["ops@example.test"],
    },
    run(x) {
      const duplicate = x.existing.includes(x.email);
      return [
        "Form submission · " + x.id,
        duplicate
          ? "Consent present. Email matches an existing record."
          : "Consent present. No matching email.",
        duplicate
          ? "Keep the existing owner and log the repeat enquiry. No new lead."
          : "Save the enquiry and assign it to a team member.",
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
          ? "Flag " +
            missing.join(", ") +
            " as missing. Ignore the duplicate " +
            dups.join(", ") +
            "."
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
        invoice: {
          doc: "Billing guide, section 2",
          answer: "Invoices are in the Billing tab.",
        },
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
        x.id +
          " · total: " +
          (x.total === null ? "not found" : x.currency + " " + x.total),
        ok
          ? "Invoice ID, total and currency are present."
          : "The total is missing. A blank is not a zero.",
        ok
          ? "Queue the complete draft for a reviewer. No payment is made."
          : "Hold the draft and ask the reviewer to check the original.",
      ];
    },
  },
  integrations: {
    tag: "Delivery",
    title: "Retry the message, not the side effect.",
    intro:
      "Keep a delivery receipt for each event so that repeating a webhook doesn't repeat the work.",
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
          (lines.length
            ? "Verify the everyday path."
            : "Keep this input as a regression test."),
      ];
    },
  },
};
const ACCEPTANCE = {
  leads: "Submitting the form twice creates just one record.",
  orders: "Report the missing order and the duplicate separately.",
  support: "An unsupported question never becomes an invented answer.",
  documents: "A missing total stops the invoice draft from advancing.",
  integrations: "The same event ID never creates a second downstream job.",
  engineering:
    "A null line-item list returns a valid empty list, not an error.",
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
const extras = {
  websites: [
    "Online store",
    "Pack for the trail.",
    "Change quantities to see the basket total update.",
  ],
  apps: [
    "Booking app",
    "Plan your visit.",
    "Choose a time to reserve a sample appointment.",
  ],
  games: [
    "Quick quiz",
    "Which word fits?",
    "Pick the word that matches each clue.",
  ],
  reels: [
    "Reel storyboard",
    "Direct a 12-second spot.",
    "Choose a hook and a closing line to change the three scenes.",
  ],
};
const MENU = {
  support: "AI assistant",
  websites: "Online store",
  apps: "Booking app",
  games: "Quick quiz",
  reels: "Reel storyboard",
  orders: "Order checks",
  leads: "Lead intake",
  documents: "Document review",
  integrations: "App integrations",
  engineering: "Bug fixes",
};
function showCreative(key) {
  const [kind, title, guide] = extras[key];
  el("creative").hidden = false;
  document.querySelector(".test:not(#creative)").hidden = true;
  btns.forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.key === key)),
  );
  el("demo-kind").textContent = kind;
  el("demo-title").textContent = title;
  el("demo-guide").textContent = guide;
  const ui = el("demo-ui");
  ui.replaceChildren();
  const add = (tag, text, fn) => {
    const n = document.createElement(tag);
    n.textContent = text;
    if (fn) n.onclick = fn;
    ui.append(n);
    return n;
  };
  const result = () => {
    const n = add("output", "");
    n.setAttribute("aria-live", "polite");
    return n;
  };
  const button = (name, fn) => add("button", name, fn);
  el("creative-link").onclick = () => {
    interest.value = PROJECTS[key][0];
    updateBrief();
    setBriefOpen(true);
  };
  if (key === "websites") {
    const qty = [1, 0],
      prices = [28, 15];
    ["Trail bag", "Water bottle"].forEach((name, i) => {
      const row = add("div", "");
      row.className = "item";
      const title = add("span", name + " · $" + prices[i]);
      const minus = button("−", () => change(-1)),
        num = add("b", qty[i]),
        plus = button("+", () => change(1));
      minus.setAttribute("aria-label", "Remove " + name);
      plus.setAttribute("aria-label", "Add " + name);
      minus.disabled = !qty[i];
      row.append(title, minus, num, plus);
      function change(delta) {
        qty[i] += delta;
        num.textContent = qty[i];
        minus.disabled = !qty[i];
        plus.disabled = qty[i] >= 9;
        total.textContent = "Basket total · $" + (qty[0] * 28 + qty[1] * 15);
      }
    });
    const total = result();
    total.textContent = "Basket total · $28";
  } else if (key === "apps") {
    let slot = "";
    const times = ["09:00", "11:30", "14:00"].map((t) =>
      button(t, () => {
        slot = t;
        times.forEach((b) =>
          b.setAttribute("aria-pressed", String(t === b.textContent)),
        );
        save.disabled = false;
        msg.textContent = "Selected · " + t;
      }),
    );
    const save = button("Confirm sample visit", () => {
      msg.textContent = "Sample visit confirmed for " + slot + ".";
      save.disabled = true;
    });
    save.disabled = true;
    const msg = result();
  } else if (key === "games") {
    const questions = [
      ["A river crossing", "Bridge", "Tunnel", "Valley"],
      ["A group of stars", "Constellation", "Compass", "Comet"],
      ["A book of maps", "Atlas", "Diary", "Index"],
    ];
    let i = 0,
      score = 0;
    function draw() {
      ui.replaceChildren();
      const [clue, answer, ...rest] = questions[i];
      add("p", i + 1 + " / 3 · " + clue);
      rest.splice((i + 1) % 3, 0, answer);
      const choices = rest.map((word) =>
        button(word, () => {
          choices.forEach((b) => (b.disabled = true));
          if (word === answer) score++;
          out.textContent =
            (word === answer ? "Correct! " : "Answer — " + answer + ". ") +
            "Score " +
            score +
            " / 3";
          button(i === 2 ? "Play again" : "Next clue", () => {
            i = (i + 1) % 3;
            if (!i) score = 0;
            draw();
          });
        }),
      );
      const out = result();
    }
    draw();
  } else {
    const hook = add("select", ""),
      end = add("select", "");
    function options(node, name, values) {
      node.setAttribute("aria-label", name);
      values.forEach((v) => node.add(new Option(v, v)));
      node.onchange = draw;
    }
    options(hook, "Opening line", [
      "Before the city wakes",
      "Trade your inbox for this view",
    ]);
    options(end, "Closing line", ["Book a sunrise walk", "Save this trail"]);
    const shots = add("div", "");
    shots.className = "shots";
    function draw() {
      shots.replaceChildren(
        ...[hook.value, "Follow the ridge", end.value].map((line, i) => {
          const n = document.createElement("div");
          n.textContent = "0" + i * 4 + "s — " + line;
          return n;
        }),
      );
    }
    draw();
  }
}

const btns = Object.entries(MENU).map(([key, name], i) => {
  const b = document.createElement("button");
  b.dataset.key = key;
  const num = document.createElement("small");
  num.textContent = String(i + 1).padStart(2, "0");
  b.append(num, name);
  document.querySelector(".switcher").append(b);
  return b;
});
let selected = "support",
  edge = false;
const briefs = {
  leads: [
    "A new enquiry arrives through our contact form.",
    "Form, email and customer list",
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
const PROJECTS = {
  agents: [
    "AI agent or assistant",
    "Answer customer questions using our own guides.",
    "An assistant that cites its sources and sends unanswered questions to our team.",
    "It links to the correct guide for a known question and flags a missing answer.",
  ],
  websites: [
    "Custom website",
    "Help people choose and book a guided walk.",
    "A mobile-friendly site with tour pages, available dates and a booking flow.",
    "A visitor can select a tour, reserve an available date and see a confirmation.",
  ],
  apps: [
    "Web or mobile app",
    "Give field staff one place to track visits.",
    "A mobile checklist and a web dashboard for supervisors.",
    "A completed visit appears on the dashboard with the correct status.",
  ],
  games: [
    "Word puzzle or game",
    "Give visitors a short game to play each day.",
    "A branded word puzzle with clues, hints and a daily round.",
    "Players can solve a puzzle, undo mistakes and see their result on a phone.",
  ],
  reels: [
    "AI Reel or short video",
    "Introduce a sunrise walking tour to new visitors.",
    "A 15-second vertical video with an opening hook, AI visuals, captions and a booking prompt.",
    "Viewers can understand the offer and the next step with sound off.",
  ],
  software: [
    "Software bug fix",
    "Stop the app from crashing on empty orders.",
    "Reproduce the failure, patch the code and add a regression test.",
    "An empty order opens correctly and standard orders still work.",
  ],
};
function updateBrief() {
  const project = Object.values(PROJECTS).find((p) => p[0] === interest.value);
  if (project) {
    el("preview-brief").textContent =
      project[0] +
      "\n\nGoal\n" +
      project[1] +
      "\n\nWhat we build\n" +
      project[2] +
      "\n\nHow we check it\n" +
      project[3];
    return;
  }

  const topic = interest.value,
    key = Object.keys(NAMES).find((k) => NAMES[k] === topic);
  const [start, tools, issue] = briefs[key] || [
    "A weekly report is due.",
    "Two spreadsheets",
    "We copy the same totals by hand.",
  ];
  const test =
    ACCEPTANCE[key] ||
    "The report matches both source sheets without manual entry.";
  el("preview-brief").textContent =
    "Project: " +
    topic +
    "\n\nTrigger: " +
    start +
    "\nTools: " +
    tools +
    "\nProblem: " +
    issue +
    "\n\nHow we check it: " +
    test;
}
function render(announce = true) {
  const w = WORKFLOWS[selected];
  btns.forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.key === selected)),
  );
  el("normal").setAttribute("aria-pressed", String(!edge));
  el("exception").setAttribute("aria-pressed", String(edge));
  el("sample-tag").textContent = w.tag;
  el("sample-title").textContent = w.title;
  el("sample-intro").textContent = w.intro;
  const row = w.run(edge ? w.edge : w.normal);
  ["input", "check", "output"].forEach(
    (id, i) => (el(id).textContent = row[i]),
  );
  el("result").dataset.state = edge ? "exception" : "normal";
  const test = document.createElement("strong");
  test.textContent = "Test: ";
  el("acceptance").replaceChildren(
    test,
    document.createTextNode(ACCEPTANCE[selected]),
  );
  if (announce)
    el("announcement").textContent =
      w.tag + ", " + (edge ? "exception" : "standard") + " case. " + row[2];
}
function choose(key) {
  if (Object.hasOwn(extras, key)) return showCreative(key);
  el("creative").hidden = true;
  document.querySelector(".test:not(#creative)").hidden = false;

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
  el("email-brief").firstChild.textContent = on
    ? "Hide sample plan "
    : "See sample plan ";
}
interest.addEventListener("change", updateBrief);
el("email-brief").addEventListener("click", () =>
  setBriefOpen(el("preview-brief").hidden),
);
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
  if (!menu.contains(e.target) && !el("nav").contains(e.target))
    toggleMenu(false);
});
function showLogic(id) {
  const zone = el("logic-content");
  el("logic-tag").textContent = {
    agents: "Support assistant",
    automation: "Order audit",
    software: "Bug fix",
  }[id];
  if (id === "agents") {
    zone.innerHTML =
      '<p class="bubble">Where is my invoice?</p><p class="reply">Open the Billing tab to find your invoices.<br><small>Billing guide · Section 2</small></p><button>Ask about a contract</button>';
    let other = false;
    zone.querySelector("button").onclick = (e) => {
      other = !other;
      const w = WORKFLOWS.support,
        x = other ? w.edge : w.normal;
      zone.querySelector(".bubble").textContent = x.question;
      zone.querySelector(".reply").textContent = other
        ? "I couldn’t find a contract policy. I’ll flag this for the support team."
        : w.run(x)[2].replace("Cite ", "Source — ");
      e.target.textContent = other
        ? "Ask about an invoice"
        : "Ask about a contract";
    };
  } else if (id === "automation") {
    zone.innerHTML =
      '<div class="audit"><h3>Order reconciliation</h3><div class="audit-row"><b>Expected</b><b>Received</b></div><div class="audit-row"><span>PO-21 ✓</span><span>PO-21 ✓</span></div><div class="audit-row" id="difference"></div><p role="status"></p><button></button></div>';
    let bad = true;
    function audit() {
      el("difference").innerHTML = bad
        ? '<span class="missing">PO-22 missing</span><span class="repeat">PO-21 twice</span>'
        : "<span>PO-22 ✓</span><span>PO-22 ✓</span>";
      zone.querySelector("p").textContent = bad
        ? "On hold · One duplicate, one missing order."
        : "Ready to ship · Both orders match.";
      zone.querySelector("button").textContent = bad
        ? "Replace duplicate with PO-22"
        : "Try a duplicate";
    }
    audit();
    zone.querySelector("button").onclick = () => {
      bad = !bad;
      audit();
    };
  } else {
    zone.innerHTML =
      '<h3>Empty order test</h3><pre>GET /orders/A-41</pre><pre id="patch"></pre><p role="status"></p><button>Apply fix</button>';
    let fixed = false;
    function run() {
      const lines = null;
      el("patch").textContent = fixed ? "(lines ?? []).length" : "lines.length";
      try {
        const n = fixed ? (lines ?? []).length : lines.length;
        zone.querySelector("p").textContent =
          "Passed · " + n + " items returned.";
      } catch {
        zone.querySelector("p").textContent =
          "Failed · Cannot read the length of a missing list.";
      }
      zone.querySelector("button").textContent = fixed
        ? "Reproduce bug"
        : "Apply fix";
    }
    run();
    zone.querySelector("button").onclick = () => {
      fixed = !fixed;
      run();
    };
  }
}
const samples = {
  websites: "web-example",
  apps: "app-example",
  games: "game-example",
  reels: "reel-example",
};
const tabs = [...document.querySelectorAll(".choices details")];
const narrow = matchMedia("(max-width:760px)");
const stage = document.querySelector(".showcase");
const demos = [...stage.children];
function reveal(tab) {
  tabs.forEach((d) => (d.open = d === tab));
  const example = el(samples[tab.id] || "logic-example");
  if (tab.id !== "reels") pauseFilm();
  demos.forEach((d) => {
    d.hidden = d !== example;
    if (d.parentElement !== stage) stage.append(d);
  });
  if (narrow.matches) tab.querySelector("a").before(example);
  if (!samples[tab.id]) showLogic(tab.id);
  if (samples[tab.id]) showCreative(tab.id);
  else choose(tab.querySelector("a").dataset.jump);
}
narrow.addEventListener("change", () =>
  reveal(tabs.find((t) => t.open) || tabs[0]),
);
tabs.forEach((tab) =>
  tab.querySelector("summary").addEventListener("click", (e) => {
    e.preventDefault();
    if (tab.open) return;
    reveal(tab);
    if (tab.getBoundingClientRect().top < 0)
      tab.scrollIntoView({ block: "start" });
  }),
);
function targetTab(hash) {
  const t = tabs.find((t) => "#" + t.id === hash);
  if (t && !t.open) reveal(t);
}
document
  .querySelectorAll(".strip a")
  .forEach((a) => (a.onclick = () => targetTab(a.hash)));
window.addEventListener("hashchange", () => targetTab(location.hash));
document.querySelectorAll("[data-brief]").forEach((a) =>
  a.addEventListener("click", () => {
    interest.value = PROJECTS[a.dataset.brief][0];
    updateBrief();
    setBriefOpen(true);
  }),
);
function tour(evening) {
  el("web-example").classList.toggle("evening", evening);
  el("dawn").setAttribute("aria-pressed", String(!evening));
  el("dusk").setAttribute("aria-pressed", String(evening));
  el("tour-title").textContent = evening ? "Last light." : "First light.";
  el("tour-info").textContent = evening
    ? "17:30 · 3 km · Summit trail"
    : "06:00 · 4 km · Riverside trail";
}
el("dawn").onclick = () => tour(false);
el("dusk").onclick = () => tour(true);
const tasks = [...document.querySelectorAll(".phone input")];
function trackVisit() {
  const n = tasks.filter((t) => t.checked).length;
  el("progress-fill").style.width = (100 * n) / tasks.length + "%";
  el("visit-total").textContent =
    n === tasks.length ? "All done · Visit complete" : n + " of 3 tasks done";
}
tasks.forEach((t) => (t.onchange = trackVisit));
trackVisit();

const words = [
  ["ORBIT", "TIBRO", "The path a planet takes around a star."],
  ["PIANO", "NAPOI", "An instrument with black and white keys."],
  ["CLOUD", "DUOLC", "A fluffy shape that can bring rain."],
  ["RIVER", "VRREI", "A stream of water flowing toward the sea."],
  ["LIGHT", "GHTIL", "It travels from the sun to your eyes."],
];
let round = 0,
  picks = [];
function newPuzzle() {
  picks = [];
  const [word, rack, clue] = words[round];
  el("round").textContent = "Round " + (round + 1) + " / " + words.length;
  el("clue").textContent = clue;
  el("bank").replaceChildren(
    ...Array.from(rack, (letter, index) => {
      const key = document.createElement("button");
      key.textContent = letter;
      key.onclick = () => {
        if (!picks.includes(index) && picks.length < word.length) {
          picks.push(index);
          paintPuzzle();
        }
      };
      return key;
    }),
  );
  paintPuzzle();
}
function paintPuzzle() {
  const [word, rack] = words[round];
  const guess = picks.map((i) => rack[i]).join(""),
    won = guess === word;
  el("game-example").classList.toggle("won", won);
  el("answer").replaceChildren(
    ...Array.from(word, (_, i) => {
      const cell = document.createElement("span");
      cell.textContent = guess[i] || "";
      return cell;
    }),
  );
  [...el("bank").children].forEach((b, i) => {
    b.setAttribute("aria-disabled", String(picks.includes(i)));
  });
  el("play-status").textContent = won
    ? round === words.length - 1
      ? "Five out of five. Well played!"
      : "You got it!"
    : guess.length === word.length
      ? "Try again. Undo a letter or clear the word."
      : guess
        ? guess.split("").join(" · ")
        : "Tap the letters in order.";
  for (const id of ["undo", "reset", "hint"]) el(id).hidden = won;
  el("undo").disabled = el("reset").disabled = !picks.length;
  el("next").hidden = !won;
  el("next").textContent =
    round === words.length - 1 ? "Play again" : "Next puzzle →";
  if (won) el("next").focus({ preventScroll: true });
}
el("undo").onclick = () => {
  picks.pop();
  paintPuzzle();
};
el("reset").onclick = () => {
  picks = [];
  paintPuzzle();
};
el("hint").onclick = () => {
  const [word, rack] = words[round];
  let i = 0;
  while (i < picks.length && word[i] === rack[picks[i]]) i++;
  el("play-status").textContent = "Letter " + (i + 1) + " is " + word[i] + ".";
};
el("next").onclick = () => {
  round = (round + 1) % words.length;
  newPuzzle();
  el("bank").firstElementChild.focus({ preventScroll: true });
};
newPuzzle();
const dialog = document.querySelector("dialog");
let heroEdge = false;
function demonstrate(fail) {
  heroEdge = fail;
  const orders = WORKFLOWS.orders,
    batch = fail ? orders.edge : orders.normal;
  el("order2").textContent = batch.received[1];
  dialog.dataset.review = String(fail);el("scan-status").textContent=fail?"Duplicate":"Match";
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
  art.style.transform =
    "translate(" + x * 20 + "px," + y * 17 + "px) rotate(" + x * 6 + "deg)";
});
hero.addEventListener("pointerleave", () => (art.style.transform = ""));

// A locally drawn vertical spot for the same fictional walking tours as the website.
const pen = el("film").getContext("2d"),
  play = el("play-film");
let filmTime = 0,
  frame = 0,
  started = 0;
const fx = (n) => Math.sin(n * 71.53) * 0.5 + 0.5;
const layers = Array.from({ length: 5 }, (_, i) => {
  const layer = document.createElement("canvas");
  layer.width = 800;
  layer.height = 960;
  const g = layer.getContext("2d");
  const height = (x) =>
    415 +
    i * 104 +
    Math.cos(x / 107 + i * 2.5) * 55 +
    Math.sin(x / 36 + i) * 11 +
    Math.cos(x / 8) * 4 +
    fx(x) * 4;
  g.fillStyle = ["#c97f66", "#98596a", "#553958", "#292840", "#101827"][i];
  g.beginPath();
  g.moveTo(0, 960);
  for (let x = 0; x <= 800; x++) g.lineTo(x, height(x));
  g.lineTo(800, 960);
  g.fill();
  if (i > 1)
    for (let x = 0; x < 800; x += 4 + i) {
      const y = height(x),
        h = (13 + fx(x) * (i - 1) * 15) * (i - 1);
      for (let j = 0; j < 6; j++) {
        const r = h * (0.037 + j * 0.017),
          b = y + 5 - h + j * h * 0.14;
        g.beginPath();
        g.moveTo(x, b);
        g.lineTo(x - r, b + h * 0.36);
        g.lineTo(x, b + h * 0.31);
        g.lineTo(x + r, b + h * 0.36);
        g.fill();
      }
    }
  return layer;
});
function drawFilm(t) {
  const sky = pen.createLinearGradient(0, 0, 0, 660);
  sky.addColorStop(0, "#232141");
  sky.addColorStop(0.3, "#995779");
  sky.addColorStop(0.59, "#f9976d");
  sky.addColorStop(0.84, "#ffd18c");
  pen.fillStyle = sky;
  pen.fillRect(0, 0, 540, 960);
  const y = 420 - 153 * (1 - Math.pow(1 - t / 12, 2));
  const light = pen.createRadialGradient(330, y, 31, 330, y, 206);
  light.addColorStop(0, "#ffed9499");
  light.addColorStop(1, "#ffbf4700");
  pen.fillStyle = light;
  pen.fillRect(0, 0, 540, 960);
  pen.beginPath();
  pen.arc(330, y, 54, 0, 2 * Math.PI);
  pen.fillStyle = "#ffedb2";
  pen.fill();
  for (let k = 0; k < 6; k++) {
    const x = -30 + k * 26 + t * 45,
      h = 269 + fx(k) * 54 - Math.sin(t * 0.5 + k) * 12,
      wing = 6 * Math.sin(t * 5 + k);
    pen.strokeStyle = "#4e253c";
    pen.lineWidth = 2.3;
    pen.beginPath();
    pen.moveTo(x - 10, h - wing);
    pen.quadraticCurveTo(x - 3, h - 3, x, h + 2);
    pen.quadraticCurveTo(x + 4, h - 4, x + 11, h - wing);
    pen.stroke();
  }
  layers.forEach((layer, i) =>
    pen.drawImage(layer, -30 - t * (1 + i * i * 0.7), t * i * 0.65),
  );
  const shot = Math.floor(Math.min(t, 11.99) / 4);
  el("film-line").textContent = [
    "Before the city wakes.",
    "Take the high trail.",
    "Ridge.",
  ][shot];
  el("film-end").textContent = shot === 2 ? "Sunrise walks · 06:00" : "";
  el("film-line").parentNode.style.opacity = Math.min(
    1,
    (t - shot * 4) * 3 + 0.1,
    shot === 2 ? 1 : ((shot + 1) * 4 - t) * 3,
  );
  if (t === 0) el("film-line").parentNode.style.opacity = 1;
  el("film-time").style.width = (t / 12) * 100 + "%";
}
function pauseFilm() {
  cancelAnimationFrame(frame);
  frame = 0;
  play.textContent =
    filmTime >= 12 ? "Replay" : filmTime > 0 ? "Resume" : "Play promo";
}
function loop(now) {
  filmTime = Math.max(0, Math.min(12, (now - started) / 1000));
  drawFilm(filmTime);
  if (filmTime >= 12) pauseFilm();
  else frame = requestAnimationFrame(loop);
}
play.onclick = () => {
  if (frame) {
    pauseFilm();
    return;
  }
  if (filmTime >= 12) filmTime = 0;
  started = performance.now() - filmTime * 1000;
  play.textContent = "Pause";
  frame = requestAnimationFrame(loop);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseFilm();
});
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) pauseFilm();
}).observe(el("film"));
drawFilm(0);
reveal(tabs.find((t) => "#" + t.id === location.hash) || tabs[0]);
if (!tabs.some(tab=>'#'+tab.id===location.hash))showCreative('websites');
