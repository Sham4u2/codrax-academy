/* Ask Codrax — Codrax Academy assistant.
   Local rule-based answers over course-data.js (single source for fees,
   durations and instructors). No external API, no keys, chat is not saved. */
(() => {
  "use strict";
  if (document.getElementById("codrax-chat")) return;

  const courses = window.CODRAX_COURSES || [];
  const pkg = window.CODRAX_PACKAGE;
  const PHONE = "+91 70754 05512";
  const EMAIL = "codraxacademy@gmail.com";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const money = n => n == null ? "Fee to be announced"
    : "₹" + Number(n).toLocaleString("en-IN");
  const wa = msg => "https://wa.me/917075405512?text=" + encodeURIComponent(msg);
  const byId = id => courses.find(c => c.id === id) || null;

  /* ---------- understanding the question ---------- */
  const TYPOS = {
    fess: "fees", fee_: "fee", prise: "price", costt: "cost", refound: "refund",
    certifcate: "certificate", certificte: "certificate", duraton: "duration",
    timmings: "timings", timing_: "timings", langauge: "language",
    placment: "placement", faclty: "faculty", pakage: "package",
    coures: "course", corse: "course", instalment: "installment",
    instalments: "installments", pythn: "python", javaa: "java",
    begginer: "beginner", beginer: "beginner", recrdings: "recordings",
    demoo: "demo", syllbus: "syllabus", teachr: "teacher", instrutor: "instructor"
  };
  const norm = raw => String(raw).toLowerCase()
    .replace(/[₹,]/g, " ").replace(/[^a-z0-9&+ ]/g, " ")
    .split(/\s+/).filter(Boolean)
    .map(w => TYPOS[w] || w).join(" ");

  // small edit-distance check so "certficate" / "refnd" still land
  function near(a, b) {
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1 || a.length < 5) return false;
    let i = 0, j = 0, edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; }
      else if (++edits > 1) return false;
      else if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else { i++; j++; }
    }
    return edits + (a.length - i) + (b.length - j) <= 1;
  }
  const has = (q, ...words) => {
    const toks = q.split(" ");
    return words.some(w => w.includes(" ") ? (" " + q + " ").includes(" " + w + " ")
      : toks.some(t => t === w || near(t, w)));
  };

  const COURSE_ALIASES = [
    ["python-data", ["python", "excel", "eda", "data foundations", "data analysis", "pandas"]],
    ["ai-agents", ["ai agents", "ai agent", "agents", "genai", "gen ai", "llm", "rag", "chatgpt", "artificial intelligence"]],
    ["hld", ["hld", "high level", "system design", "distributed"]],
    ["lld", ["lld", "low level", "design patterns", "solid"]],
    ["dsa", ["dsa", "data structures", "algorithms", "algorithm", "problem solving"]],
    ["html-css", ["html", "css", "web design", "webpage", "web page", "frontend", "front end"]],
    ["git", ["git", "github", "version control"]],
    ["java", ["java", "spring", "springboot", "spring boot", "backend", "back end", "sql", "database"]]
  ];
  function findCourse(q) {
    for (const [id, names] of COURSE_ALIASES)
      if (has(q, ...names)) return byId(id);
    return null;
  }

  /* ---------- conversation state ---------- */
  const state = { course: null, greeted: false };

  /* ---------- reply builders (text + optional card/actions/chips) ---------- */
  const HOME_CHIPS = ["Courses & fees", "Free demo", "Refund policy", "Certificate", "Talk to us"];
  const courseChips = c => c
    ? [`${shortName(c)} fee`, `${shortName(c)} duration`, "Who teaches it?", "Free demo", "All courses"]
    : HOME_CHIPS;
  function shortName(c) {
    return { java: "Java", dsa: "DSA", "html-css": "HTML & CSS", git: "Git",
      lld: "LLD", hld: "HLD", "ai-agents": "AI & Agents",
      "python-data": "Python" }[c.id] || c.name;
  }
  const demoAction = c => ({
    label: "Request free demo",
    href: wa(`Hi Codrax Academy, I would like a free demo${c ? " for " + c.name : ""}.`)
  });
  const talkActions = [
    { label: "WhatsApp us", href: wa("Hi Codrax Academy, I have a question.") },
    { label: "Email us", href: "mailto:" + EMAIL }
  ];

  function courseCard(c) {
    return {
      title: c.name,
      badge: c.status === "soon" ? "Coming soon — waitlist" : "Enquiries open",
      badgeSoon: c.status === "soon",
      rows: [
        ["Launch fee", c.price == null ? "To be announced" : money(c.price) + " (incl. taxes)"],
        ["Duration", `${c.duration} · ${c.sessions}`],
        ["Instructor", c.instructor],
        ["Level", c.level]
      ],
      note: c.status === "soon"
        ? "Join the waitlist — no payment is taken until faculty and dates are confirmed."
        : "Live online, 3 classes/week, assignments after each class, weekend doubt support."
    };
  }
  function courseAnswer(c, lead) {
    state.course = c;
    return {
      text: lead || c.summary,
      card: courseCard(c),
      actions: [
        { label: "View course", href: c.href },
        demoAction(c),
        { label: "Fees & refund policy", href: "terms.html#refunds" }
      ],
      chips: courseChips(c)
    };
  }
  function feesAnswer() {
    const lines = courses.map(c =>
      `• ${c.name} — ${c.price == null ? "fee to be announced" : money(c.price)}` +
      (c.status === "soon" ? " (coming soon)" : "")).join("\n");
    return {
      text: "Launch fees, inclusive of taxes:\n" + lines +
        (pkg ? `\n• ${pkg.name} — ${money(pkg.price)} (saves ${money(pkg.savings)})` : "") +
        "\nAsk about any course by name for details.",
      actions: [{ label: "View all courses", href: "courses.html" },
        { label: "Refund policy", href: "terms.html#refunds" }],
      chips: ["Java fee", "Python course", "Complete package", "Free demo", "EMI / installments"]
    };
  }

  function answer(raw) {
    const q = norm(raw);
    const course = findCourse(q);
    const wantsPackage = has(q, "package", "combo", "complete developer", "bundle");
    const ctx = course || state.course; // follow-ups refer to last course discussed

    if (has(q, "hi", "hello", "hey", "namaste", "hii") && q.split(" ").length <= 3)
      return { text: "Hello! I can help with courses, fees, durations, demos, refunds and certificates. What would you like to know?",
        chips: HOME_CHIPS };
    if (has(q, "thank", "thanks", "thankyou"))
      return { text: "You're welcome! Anything else — a course, the fees, or a free demo?",
        chips: HOME_CHIPS };
    if (has(q, "bye", "goodbye"))
      return { text: `Goodbye, and all the best with your learning! You can reach us anytime on WhatsApp ${PHONE}.`,
        actions: talkActions, chips: HOME_CHIPS };

    if (wantsPackage && pkg) {
      state.course = null;
      return {
        text: pkg.description,
        card: { title: pkg.name, badge: "Enquiries open", rows: [
            ["Launch fee", money(pkg.price) + " (incl. taxes)"],
            ["Bought separately", money(pkg.individualOfferTotal) + ` — you save ${money(pkg.savings)}`],
            ["Duration", pkg.duration],
            ["Mentor sessions", "3 included (45 minutes each)"] ],
          note: "The Low-Level Design module starts once its faculty is confirmed — you will be told before you pay." },
        actions: [{ label: "View package", href: pkg.href }, demoAction(null),
          { label: "Fees & refund policy", href: "terms.html#refunds" }],
        chips: ["Java fee", "Refund policy", "Free demo", "All courses"]
      };
    }

    if (has(q, "refund", "refunds", "cancel", "cancellation", "money back"))
      return { text: "Our refund policy, in short:\n• Before your batch starts — full refund\n• Within the first 7 days of classes — pro-rata refund for the unused portion\n• After 7 days — no refund, except a full refund if we cancel the batch\nApproved refunds reach your original payment method within 7–10 working days.",
        actions: [{ label: "Read full policy", href: "terms.html#refunds" }],
        chips: ["Courses & fees", "Free demo", "Certificate", "Talk to us"] };

    if (has(q, "certificate", "certification", "degree", "diploma", "aicte", "ugc", "accredited", "recognised", "recognized"))
      return { text: "You receive a Certificate of Completion from Codrax Academy when you finish the course and its capstone project. It carries your name, course, duration, completion date and a unique certificate ID.\nTo be clear: it is a skill certificate — not a degree or diploma — and we do not claim UGC/AICTE approval.",
        actions: [{ label: "Certificate policy", href: "terms.html#certificate" }],
        chips: ["Courses & fees", "Free demo", "Refund policy", "Talk to us"] };

    if (has(q, "placement", "job", "jobs", "guarantee", "guaranteed", "hiring", "salary"))
      return { text: "Honest answer: we do not guarantee jobs or placement. What you leave with is practical skill, assignments, and a capstone project you can explain and show — that is what helps in interviews.",
        chips: ["Courses & fees", "Free demo", "Certificate", "Talk to us"] };

    if (has(q, "emi", "installment", "installments", "instalment", "pay later", "payment", "pay", "upi", "card"))
      return { text: "Fees are launch fees, inclusive of taxes. The payment schedule — including instalment options, if any — is agreed in writing before enrolment, and we issue a receipt for every payment. This website does not take payments directly; talk to us and we will confirm the schedule for your course.",
        actions: talkActions,
        chips: ["Courses & fees", "Refund policy", "Free demo"] };

    if (has(q, "demo", "trial", "sample class", "free class"))
      return { text: `Yes — the demo is free. Tell us the course${ctx ? " (for example " + ctx.name + ")" : ""} and a time that suits you; we agree the date and send the online joining link.`,
        actions: [demoAction(ctx), { label: "Enquiry form", href: "contact.html" }],
        chips: ["Courses & fees", "Batch timings", "Talk to us"] };

    if (has(q, "recordings", "recording", "recorded", "missed class", "miss a class"))
      return { text: "Class recordings are shared with enrolled learners for personal revision during the course. If you miss a class, use the recording plus the weekend doubt session to catch up. Recordings are for your own revision and may not be redistributed.",
        chips: ["Batch timings", "Courses & fees", "Free demo"] };

    if (has(q, "laptop", "computer", "pc", "system requirements", "internet", "mobile enough", "phone enough"))
      return { text: "You need a laptop or desktop with internet access and time to practise — coding on a phone alone is not enough for these courses. No high-end machine is needed for the beginner courses.",
        chips: ["Courses & fees", "Free demo", "Batch timings"] };

    if (has(q, "college", "group", "bulk", "institution", "campus", "team", "friends together"))
      return { text: "We run fully online batches and also work with colleges and groups — a 2–3 month course ending in an end-to-end project. Share your college/group size and the course you have in mind, and we will respond with a plan.",
        actions: [{ label: "WhatsApp us", href: wa("Hi Codrax Academy, I want to discuss a college/group batch.") },
          { label: "Email us", href: "mailto:" + EMAIL }],
        chips: ["Courses & fees", "Free demo", "Talk to us"] };

    if (has(q, "mentor", "mentoring", "mentorship", "doubt", "doubts", "support", "help during"))
      return { text: "Every course includes assignments after each class and weekend group doubt sessions. Mentor sessions: 1 with the Java Backend batch and 3 with the Complete Developer Package (45 minutes each, booked during your programme).",
        chips: ["Complete package", "Java course", "Free demo"] };

    if (has(q, "timings", "timing", "schedule", "when", "batch", "start", "starts", "language", "medium", "english", "telugu", "hindi", "days", "time"))
      return { text: "Classes are live online, 3 per week. Next batch dates are to be announced — join the enquiry list and we will share dates, IST timings and the teaching language before enrolment opens, so you can decide with full information.",
        actions: [{ label: "Join enquiry list", href: "contact.html" }, demoAction(ctx)],
        chips: ["Courses & fees", "Free demo", "Recordings", "Talk to us"] };

    if (has(q, "online", "offline", "location", "where", "address", "centre", "center", "classroom"))
      return { text: "Codrax Academy is fully online — live classes you can join from anywhere in India. There is no physical classroom to visit; demos and classes happen over an online meeting link.",
        chips: ["Batch timings", "Courses & fees", "Free demo"] };

    if (has(q, "contact", "talk", "human", "call", "phone", "whatsapp", "email", "reach"))
      return { text: `You can reach a human here:\n• Call / WhatsApp: ${PHONE}\n• Email: ${EMAIL}\nOr send the enquiry form and we will get back to you.`,
        actions: [...talkActions, { label: "Enquiry form", href: "contact.html" }],
        chips: HOME_CHIPS };

    if (has(q, "beginner", "beginners", "fresher", "no experience", "zero", "suitable", "eligibility", "who can join", "prerequisite"))
      return { text: course
          ? `${course.name}: ${course.level}. ${course.summary}`
          : "Beginners are welcome in Java Backend Development, HTML & CSS, Git & GitHub, AI & Agents and Python & Data Foundations. DSA recommends basic programming first, and LLD/HLD assume some experience. Tell me your background and I will point you to the right start.",
        card: course ? courseCard(course) : undefined,
        actions: course ? [{ label: "View course", href: course.href }, demoAction(course)]
          : [{ label: "View all courses", href: "courses.html" }, demoAction(null)],
        chips: course ? courseChips(course) : ["Java course", "Python course", "HTML & CSS", "Free demo"] };

    if (has(q, "syllabus", "topics", "curriculum", "modules", "contents", "what will i learn", "covers", "learn"))
      if (ctx) return { text: `${ctx.name} covers:\n` +
          ctx.highlights.map(h => "• " + h).join("\n"),
          card: courseCard(ctx),
          actions: [{ label: "Full syllabus", href: ctx.href }, demoAction(ctx)],
          chips: courseChips(ctx) };

    if (has(q, "who teaches", "teacher", "faculty", "instructor", "trainer", "taught by", "who teach"))
      if (ctx) return { text: ctx.status === "soon" && /announced/i.test(ctx.instructor)
            ? `${ctx.name} is coming soon — its faculty is yet to be announced, and the course starts only after a named teacher is confirmed. No payment is taken before that.`
            : `${ctx.name} is taught by ${ctx.instructor}.`,
          card: courseCard(ctx),
          actions: [{ label: "Meet the faculty", href: "faculty.html" }, demoAction(ctx)],
          chips: courseChips(ctx) };
      else return { text: "Java Backend, DSA, Git & GitHub and HTML & CSS are taught by our founder, Shaik Umar Farooq (MCA, 2025). Python & Data Foundations will be taught by our co-founder, Shaik Shamiulla. Coming-soon courses start only after their faculty is confirmed — we never sell a course without a named teacher.",
        actions: [{ label: "Meet the faculty", href: "faculty.html" }],
        chips: ["Java course", "Python course", "Courses & fees", "Free demo"] };

    if (has(q, "duration", "long", "months", "weeks", "sessions", "how many classes"))
      if (ctx) return { text: `${ctx.name} runs ${ctx.duration.toLowerCase()} (${ctx.sessions}, 3 live classes a week)` +
            (ctx.durationDetail ? ` — ${ctx.durationDetail}.` : "."),
          card: courseCard(ctx),
          actions: [{ label: "View course", href: ctx.href }, demoAction(ctx)],
          chips: courseChips(ctx) };

    if (has(q, "fee", "fees", "price", "cost", "charges", "tuition", "how much"))
      if (course) return courseAnswer(course,
          `${course.name} launch fee is ${course.price == null ? "to be announced" : money(course.price) + ", inclusive of taxes"}.`);
      else if (ctx && q.split(" ").length <= 4 && !has(q, "courses")) return courseAnswer(ctx,
          `${ctx.name} launch fee is ${ctx.price == null ? "to be announced" : money(ctx.price) + ", inclusive of taxes"}.`);
      else return feesAnswer();

    if (has(q, "courses", "course list", "all courses", "what courses", "catalogue", "catalog", "options") && !course)
      return feesAnswer();

    if (course) return courseAnswer(course);

    return { text: "I didn't quite get that. I can answer questions about courses, fees, durations, faculty, demos, refunds and certificates — try one of these, or talk to us directly:",
      actions: talkActions, chips: HOME_CHIPS };
  }

  /* ---------- widget UI ---------- */
  const btn = document.createElement("button");
  btn.className = "cx-chat-btn"; btn.type = "button"; btn.textContent = "Ask Codrax";
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-controls", "codrax-chat");

  const panel = document.createElement("section");
  panel.className = "cx-chat-panel"; panel.id = "codrax-chat"; panel.hidden = true;
  panel.setAttribute("aria-label", "Ask Codrax, Codrax Academy assistant");
  panel.innerHTML = `
    <div class="cx-chat-head">
      <div class="cx-chat-title"><strong>Ask Codrax</strong>
      <span>Course assistant · chat is not saved</span></div>
      <div class="cx-chat-head-btns">
        <button class="cx-chat-icon" type="button" data-act="reset" aria-label="Clear and restart chat" title="Restart chat">↺</button>
        <button class="cx-chat-icon cx-chat-close" type="button" aria-label="Close Ask Codrax">✕</button>
      </div>
    </div>
    <div class="cx-chat-log" role="log" aria-live="polite" aria-label="Conversation"></div>
    <div class="cx-chips" role="group" aria-label="Suggested questions"></div>
    <form class="cx-chat-form">
      <label class="sr-only" for="cx-q">Ask a course question</label>
      <input id="cx-q" placeholder="e.g. Java fee? Refund policy?" autocomplete="off" enterkeyhint="send">
      <button class="btn btn-primary btn-sm" type="submit">Ask</button>
    </form>`;
  document.body.append(btn, panel);

  const log = panel.querySelector(".cx-chat-log");
  const chipsBox = panel.querySelector(".cx-chips");
  const input = panel.querySelector("input");
  const scrollDown = () => requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
  const stamp = () => new Date().toLocaleTimeString("en-IN",
    { hour: "numeric", minute: "2-digit" });

  function bubble(who) {
    const wrap = document.createElement("div");
    wrap.className = "cx-row cx-row-" + who;
    const p = document.createElement("div");
    p.className = "cx-msg cx-" + who;
    const time = document.createElement("span");
    time.className = "cx-time"; time.textContent = stamp();
    wrap.append(p, time); log.append(wrap); scrollDown();
    return p;
  }
  function addUser(text) { bubble("me").textContent = text; }

  function renderCard(card) {
    const el = document.createElement("div");
    el.className = "cx-card";
    const head = document.createElement("div"); head.className = "cx-card-head";
    const t = document.createElement("strong"); t.textContent = card.title;
    const badge = document.createElement("span");
    badge.className = "cx-badge" + (card.badgeSoon ? " cx-badge-soon" : "");
    badge.textContent = card.badge;
    head.append(t, badge); el.append(head);
    const dl = document.createElement("dl");
    for (const [k, v] of card.rows) {
      const dt = document.createElement("dt"); dt.textContent = k;
      const dd = document.createElement("dd"); dd.textContent = v;
      dl.append(dt, dd);
    }
    el.append(dl);
    if (card.note) {
      const n = document.createElement("p"); n.className = "cx-card-note";
      n.textContent = card.note; el.append(n);
    }
    return el;
  }
  function renderActions(actions) {
    const row = document.createElement("div"); row.className = "cx-actions";
    for (const a of actions) {
      const link = document.createElement("a");
      link.className = "cx-action"; link.textContent = a.label; link.href = a.href;
      if (/^https?:/.test(a.href)) { link.target = "_blank"; link.rel = "noopener"; }
      row.append(link);
    }
    return row;
  }
  function setChips(chips) {
    chipsBox.replaceChildren();
    for (const label of chips || []) {
      const chip = document.createElement("button");
      chip.type = "button"; chip.className = "cx-chip"; chip.textContent = label;
      chip.addEventListener("click", () => ask(label));
      chipsBox.append(chip);
    }
    chipsBox.hidden = !chipsBox.children.length;
  }
  function addBot(reply) {
    const p = bubble("bot");
    const text = document.createElement("p"); text.className = "cx-text";
    text.textContent = reply.text; p.append(text);
    if (reply.card) p.append(renderCard(reply.card));
    if (reply.actions && reply.actions.length) p.append(renderActions(reply.actions));
    if (reply.chips) setChips(reply.chips);
    scrollDown();
  }
  function typing() {
    const p = bubble("bot");
    p.classList.add("cx-typing"); p.setAttribute("aria-hidden", "true");
    p.innerHTML = "<span></span><span></span><span></span>";
    scrollDown();
    return () => p.closest(".cx-row").remove();
  }

  let busy = false;
  function ask(raw) {
    const q = String(raw).trim(); if (!q || busy) return;
    busy = true;
    addUser(q);
    const reply = answer(q);
    if (reducedMotion) { addBot(reply); busy = false; return; }
    const stop = typing();
    setTimeout(() => { stop(); addBot(reply); busy = false; input.focus({ preventScroll: true }); },
      420 + Math.min(q.length * 6, 380));
  }

  function welcome() {
    log.replaceChildren(); state.course = null;
    addBot({ text: "Hello! I'm Ask Codrax. Ask me about any course — fees, duration, who teaches it — or tap a topic below.",
      chips: HOME_CHIPS });
  }
  welcome();

  const setOpen = open => {
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) { scrollDown(); input.focus({ preventScroll: true }); }
  };
  btn.addEventListener("click", () => setOpen(panel.hidden));
  panel.querySelector(".cx-chat-close").addEventListener("click", () => {
    setOpen(false); btn.focus({ preventScroll: true });
  });
  panel.querySelector("[data-act=reset]").addEventListener("click", () => {
    welcome(); input.focus({ preventScroll: true });
  });
  document.addEventListener("keydown", ev => {
    if (ev.key === "Escape" && !panel.hidden) {
      setOpen(false); btn.focus({ preventScroll: true });
    }
  });
  panel.querySelector("form").addEventListener("submit", ev => {
    ev.preventDefault();
    const q = input.value.trim(); if (!q) return;
    input.value = ""; ask(q);
  });
})();
