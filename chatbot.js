/* Codrax Academy FAQ assistant — local rule-based answers over course-data.js.
   No external API, no keys, chat is not saved. */
(() => {
  "use strict";
  if (document.getElementById("codrax-chat")) return;
  const courses = window.CODRAX_COURSES || [];
  const pkg = window.CODRAX_PACKAGE;
  const money = n => n == null ? "to be announced" : "₹" + Number(n).toLocaleString("en-IN");
  const contact = "Call/WhatsApp +91 70754 05512 or email codraxacademy@gmail.com.";

  function findCourse(q) {
    const aliases = [["java","java"],["spring","java"],["sql","java"],["dsa","dsa"],
      ["data structures","dsa"],["lld","lld"],["low level","lld"],["hld","hld"],
      ["high level","hld"],["git","git"],["html","html-css"],["css","html-css"],
      ["ai agent","ai-agents"],["python","python-data"],["data foundations","python-data"]];
    const hit = aliases.find(([k]) => q.includes(k));
    return hit ? courses.find(c => c.id === hit[1]) : null;
  }
  function courseReply(c) {
    const soon = c.status === "soon"
      ? " This course is coming soon — join the waitlist; no payment is taken until faculty and dates are confirmed." : "";
    return `${c.name}\nLaunch fee: ${money(c.price)} (inclusive of taxes) · ${c.duration} · ${c.sessions}.\n` +
      `Instructor: ${c.instructor}.\n${c.summary}${soon}\n` +
      "Live online, 3 classes/week, assignments after each class, weekend doubt support. " + contact;
  }
  function reply(raw) {
    const q = String(raw).toLowerCase();
    if (/refund|cancel/.test(q))
      return "Refund policy: full refund before your batch starts, pro-rata refund within the first 7 days of classes, no refund after that — except a full refund if we cancel the batch. Details: terms.html#refunds. " + contact;
    if (/certificate|degree|diploma|aicte|ugc/.test(q))
      return "You receive a Certificate of Completion from Codrax Academy after completing the course and capstone project. It is a skill certificate, not a degree or diploma, and we do not claim UGC/AICTE approval.";
    if (/package|complete developer/.test(q) && pkg)
      return `${pkg.description}\nPackage launch fee: ${money(pkg.price)} (separately ${money(pkg.individualOfferTotal)}, saving ${money(pkg.savings)}). Duration: ${pkg.duration}. Includes 3 mentor sessions. Note: the LLD module starts once its faculty is confirmed. ` + contact;
    if (/pay|installment|emi|fee|price|cost/.test(q) && !findCourse(q))
      return "Fees are launch fees, inclusive of taxes, listed on courses.html. Payment schedule is agreed in writing before enrolment; this website does not take payments. " + contact;
    if (/demo|trial/.test(q))
      return "Yes — request a free demo on contact.html or message us. We will agree a date and time and send the online joining link. " + contact;
    if (/when|batch|start|timing|schedule|language/.test(q))
      return "Next batch dates are to be announced. Join the enquiry list and we will share dates, IST timings and teaching language before enrolment. Classes are live online, 3 per week. " + contact;
    if (/job|placement|guarantee/.test(q))
      return "We do not guarantee jobs or placement. We focus on skills and capstone projects you can explain and show.";
    if (/who teach|teacher|faculty|instructor/.test(q))
      return "Java Backend, DSA, Git & GitHub and HTML & CSS are taught by Shaik Umar Farooq (MCA, 2025). Python & Data Foundations will be taught by our founder, Shaik Shamiulla. Coming-soon courses start only after faculty is confirmed.";
    const c = findCourse(q);
    if (c) return courseReply(c);
    return "I can answer questions about courses, fees, refunds, certificates and demos. For anything else, " + contact;
  }

  const btn = document.createElement("button");
  btn.className = "cx-chat-btn"; btn.type = "button"; btn.textContent = "Ask Codrax";
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-controls", "codrax-chat");
  const panel = document.createElement("section");
  panel.className = "cx-chat-panel"; panel.id = "codrax-chat"; panel.hidden = true;
  panel.setAttribute("aria-label", "Codrax Academy FAQ assistant");
  panel.innerHTML = `<div class="cx-chat-head"><div class="cx-chat-title"><strong>Ask Codrax</strong>
    <span>Prepared FAQ answers · chat is not saved</span></div>
    <button class="cx-chat-close" type="button" aria-label="Close Ask Codrax">✕</button></div>
    <div class="cx-chat-log" role="log" aria-live="polite"></div>
    <form class="cx-chat-form"><label class="sr-only" for="cx-q">Ask a course question</label>
    <input id="cx-q" placeholder="e.g. Java fee? Refund policy?" autocomplete="off">
    <button class="btn btn-primary btn-sm" type="submit">Ask</button></form>`;
  document.body.append(btn, panel);
  const log = panel.querySelector(".cx-chat-log");
  const add = (text, who) => {
    const p = document.createElement("p"); p.className = "cx-msg cx-" + who;
    p.textContent = text; log.append(p);
    requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
  };
  add("Hello! Ask me about courses, fees, refunds or certificates.", "bot");
  const setOpen = open => {
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) {
      log.scrollTop = log.scrollHeight;
      panel.querySelector("input").focus({ preventScroll: true });
    }
  };
  btn.addEventListener("click", () => setOpen(panel.hidden));
  panel.querySelector(".cx-chat-close").addEventListener("click", () => {
    setOpen(false); btn.focus({ preventScroll: true });
  });
  document.addEventListener("keydown", ev => {
    if (ev.key === "Escape" && !panel.hidden) {
      setOpen(false); btn.focus({ preventScroll: true });
    }
  });
  panel.querySelector("form").addEventListener("submit", ev => {
    ev.preventDefault();
    const input = panel.querySelector("input");
    const q = input.value.trim(); if (!q) return;
    add(q, "me"); input.value = ""; add(reply(q), "bot");
  });
})();
