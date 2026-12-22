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
  const discount = c => (c && c.price != null && c.regularPrice)
    ? { save: c.regularPrice - c.price, pct: Math.round((c.regularPrice - c.price) / c.regularPrice * 100) } : null;
  const feeText = c => { const d = discount(c);
    return c.price == null ? "to be announced"
      : money(c.price) + (d ? ` (regular fee ${money(c.regularPrice)} — you save ${money(d.save)}, ${d.pct}% off in the launch offer)` : ""); };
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
    demoo: "demo", syllbus: "syllabus", teachr: "teacher", instrutor: "instructor",
    recommed: "recommend", recomend: "recommend", reccomend: "recommend",
    suggets: "suggest", sujest: "suggest", freshers: "fresher", studnet: "student",
    carrer: "career", intervie: "interview", backned: "backend", develper: "developer"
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
  const state = { course: null, greeted: false, stage: null, goal: null, experience: null, background: null };

  /* ---------- reply builders (text + optional card/actions/chips) ---------- */
  const HOME_CHIPS = ["Recommend a course", "Courses & fees", "Free demo", "Refund policy", "Certificate", "Talk to us"];
  const GOAL_CHIPS = ["Backend job", "Data career", "Web basics", "Interview prep", "AI & Agents", "Not sure yet"];
  const EXP_CHIPS = ["Complete beginner", "Know basics", "Already coding"];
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
        ...(discount(c) ? [["Regular fee", money(c.regularPrice) + " — applies after launch offer ends"],
          ["You save", `${money(discount(c).save)} · ${discount(c).pct}% OFF`]] : []),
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
        c.status === "soon"
          ? { label: "Join waitlist", href: wa(`Hi Codrax Academy, please add me to the waitlist for ${c.name}.`) }
          : demoAction(c),
        { label: "Fees & refund policy", href: "terms.html#refunds" }
      ],
      chips: courseChips(c)
    };
  }
  function feesAnswer() {
    const lines = courses.map(c =>
      `• ${c.name} — ${c.price == null ? "fee to be announced" : money(c.price) + (discount(c) ? ` (regular ${money(c.regularPrice)}, ${discount(c).pct}% off)` : "")}` +
      (c.status === "soon" ? " (coming soon)" : "")).join("\n");
    return {
      text: "Launch offer fees, inclusive of taxes (regular fee applies after the launch offer ends):\n" + lines +
        (pkg ? `\n• ${pkg.name} — ${money(pkg.price)} (regular total ${money(pkg.regularPrice)}, saves ${money(pkg.savingsVsRegular)})` : "") +
        "\nAsk about any course by name for details.",
      actions: [{ label: "View all courses", href: "courses.html" },
        { label: "Refund policy", href: "terms.html#refunds" }],
      chips: ["Java fee", "Python course", "Complete package", "Free demo", "EMI / installments"]
    };
  }

  /* ---------- course recommendation flow ---------- */
  function detectGoal(q) {
    if (has(q, "interview", "interviews", "coding test", "placement prep", "placement preparation", "aptitude"))
      return "interview";
    if (has(q, "data job", "data career", "data analyst", "data science", "data engineer", "analytics", "analyst job"))
      return "data";
    if (has(q, "backend", "back end", "java developer", "software developer", "software job", "developer job", "spring boot job"))
      return "backend";
    if (has(q, "web basics", "web development", "website", "websites", "frontend", "front end", "web developer", "web job"))
      return "web";
    if (has(q, "ai agents", "ai career", "machine learning", "artificial intelligence", "genai", "gen ai"))
      return "ai";
    if (q === "backend job") return "backend";
    if (q === "data career") return "data";
    if (q === "web basics") return "web";
    if (q === "interview prep") return "interview";
    return null;
  }
  function detectExperience(q) {
    if (has(q, "complete beginner", "no coding", "never coded", "never code", "zero coding", "no programming",
        "dont know coding", "do not know coding", "no experience", "new to coding", "non cs", "non it",
        "no technical background", "starting from zero", "from scratch", "no coding background",
        "non cs background", "no background in coding", "never programmed"))
      return "beginner";
    if (has(q, "know basics", "basic programming", "some coding", "little coding", "know c", "learned c",
        "know python", "know java", "basics of coding", "coding basics"))
      return "basics";
    if (has(q, "already coding", "experienced", "working professional", "working in it", "software engineer",
        "developer already", "years of experience", "year of experience"))
      return "experienced";
    if (q === "complete beginner") return "beginner";
    if (q === "know basics") return "basics";
    if (q === "already coding") return "experienced";
    return null;
  }
  function detectBackground(q) {
    const branch = has(q, "ece", "electronics", "eee", "electrical") ? "ECE"
      : has(q, "mechanical", "mech") ? "mechanical"
      : has(q, "civil") ? "civil"
      : has(q, "non cs", "non it", "non computer", "commerce", "arts background", "bsc", "bcom") ? "non-CS"
      : null;
    const year = has(q, "final year", "4th year", "fourth year") ? "final-year"
      : has(q, "3rd year", "third year") ? "3rd-year"
      : has(q, "2nd year", "second year") ? "2nd-year"
      : has(q, "1st year", "first year") ? "1st-year" : null;
    if (branch && has(q, "fresher")) return branch + " fresher";
    if (branch && year) return year + " " + branch + " student";
    if (branch) return branch + (branch === "non-CS" ? " learner" : " student");
    if (year) return year + " student";
    if (has(q, "fresher")) return "fresher";
    if (has(q, "working professional", "working", "job holder", "career switch", "switch career", "gap year")) return "working professional";
    if (has(q, "student", "college", "school", "graduate", "degree")) return "student";
    if (has(q, "beginner", "beginners")) return "beginner";
    return null;
  }
  const isBackgroundStatement = q =>
    !!detectBackground(q) &&
    (has(q, "i am", "i m", "im", "my background", "background", "branch", "from", "student", "fresher",
        "final year", "3rd year", "third year", "2nd year", "second year", "1st year", "first year",
        "ece", "eee", "mechanical", "civil", "non cs", "non it", "working professional", "career switch") ||
     q.split(" ").length <= 4);
  function backgroundAnswer(q) {
    const bg = detectBackground(q);
    if (!bg) return null;
    // remember and combine with what we already know (e.g. fresher + ECE)
    if (state.background && state.background !== bg &&
        !bg.includes(state.background) && !state.background.includes(bg))
      state.background = bg + " (" + state.background + ")";
    else state.background = bg;
    const exp = detectExperience(q);
    if (exp) state.experience = exp;
    const goal = detectGoal(q);
    if (goal) return recommend(goal, exp);
    state.stage = "goal";
    const branchy = /ECE|mechanical|civil|non-CS/.test(bg);
    const java = byId("java");
    return {
      text: branchy
        ? `That helps — many ${bg}s move into software, and you do not need a CS degree to start. A concrete path: Java Backend Development if your goal is a software job (Java, SQL, Spring Boot and Git & GitHub included, beginners welcome), HTML & CSS first if you have zero coding confidence, or Python & Data Foundations if data interests you (coming soon — waitlist). What is your main goal?`
        : `That helps. As a ${bg}, the right first course depends on your goal — backend job, data career, web basics or interview prep. What is your main goal?`,
      card: branchy && java ? courseCard(java) : undefined,
      actions: branchy && java
        ? [{ label: "View Java Backend", href: java.href }, demoAction(java)]
        : undefined,
      chips: GOAL_CHIPS
    };
  }
  const isRecommendIntent = q =>
    has(q, "recommend", "recommends", "recommendation", "suggest", "suggestion",
      "which course", "best course", "right course", "course for me", "should i take",
      "should i join", "should i learn", "what should i learn", "where to start",
      "where do i start", "how to start", "start coding", "learn coding", "become a developer",
      "become developer", "career guidance", "guide me", "confused", "not sure yet") ||
    (has(q, "fresher", "student", "final year", "beginner", "career", "job") &&
     has(q, "course", "learn", "join", "start", "best", "help", "want", "goal", "prepare", "coding", "developer", "data", "backend", "web")) ||
    has(q, "i am a fresher", "i am fresher", "i am a student", "i am student", "final year ece");

  function askGoal(prefix) {
    state.stage = "goal";
    return { text: (prefix ? prefix + "\n" : "") +
        "What is your main goal? Tap one — I will recommend the right course for it:",
      chips: GOAL_CHIPS };
  }
  function askExperience(goal) {
    state.stage = "experience"; state.goal = goal;
    return { text: "Got it. And how much coding do you know right now?",
      chips: EXP_CHIPS };
  }
  function recommend(goal, experience) {
    state.stage = null; state.goal = goal; state.experience = experience || state.experience;
    const bg = state.background ? `As a ${state.background}, ` : "";
    const exp = experience || state.experience;
    if (goal === "data") {
      const c = byId("python-data");
      return courseAnswer(c, `${bg}for a data career my recommendation is ${c.name}: Python and Excel first, then cleaning real datasets and EDA, ending in an end-to-end data project. That is the foundation data roles ask for.\nHonest status: this course is coming soon (fee to be announced) and taught by our co-founder, Shaik Shamiulla — join the waitlist and we will share dates first. No payment is taken until dates are confirmed.`);
    }
    if (goal === "web") {
      const c = byId("html-css");
      return courseAnswer(c, `${bg}start with ${c.name} — in ${c.duration.toLowerCase()} you will build responsive web pages with semantic HTML, Flexbox and Grid. It is beginner-friendly and enquiries are open. After it, Git & GitHub and then Java Backend are the natural next steps.`);
    }
    if (goal === "ai") {
      const c = byId("ai-agents");
      return courseAnswer(c, `${bg}the matching course is ${c.name} (${c.duration.toLowerCase()}) — prompts, RAG, agents and automation, beginners welcome.\nHonest status: it is coming soon and faculty is yet to be announced, so join the waitlist; no payment is taken until a named teacher and dates are confirmed. If your goal is a first job, a programming foundation (Java or Python) usually comes first.`);
    }
    if (goal === "interview") {
      if (exp === "beginner") {
        const c = byId("java");
        return courseAnswer(c, `${bg}for interview prep, do not start with DSA directly — it needs basic programming first. Start with ${c.name} (${c.duration.toLowerCase()}, beginners welcome, enquiries open) to build programming and backend skills, then take Data Structures & Algorithms for coding rounds. That order works far better than jumping straight into DSA.`);
      }
      const c = byId("dsa");
      return courseAnswer(c, `${bg}for interview and coding-round prep, my recommendation is ${c.name} (${c.duration.toLowerCase()}, enquiries open): problem analysis, hashing, recursion, trees, heaps and graphs, with assignments after each class. It assumes basic programming — if that is shaky, Java Backend first is the safer start.`);
    }
    // backend / general developer job
    const c = byId("java");
    if (exp === "beginner")
      return courseAnswer(c, `${bg}my recommendation is ${c.name}: Java from scratch, SQL, Spring Boot and Git & GitHub in ${c.duration.toLowerCase()}, beginners welcome, enquiries open, ending in a backend project you can explain. That is the most direct path to backend developer roles.\nIf you have zero coding confidence, a gentler first step is HTML & CSS (1 month) — but if you can practise regularly, Java Backend directly is fine. Want to try a free demo class first?`);
    return courseAnswer(c, `${bg}my recommendation is ${c.name} (${c.duration.toLowerCase()}, enquiries open): Java, SQL, Spring Boot and Git & GitHub, ending in a backend project. ${exp === "experienced" ? "With coding experience already, you can move fast through the foundations and focus on the backend project." : "With basics already, you will build on them quickly."} Add DSA after it for interview rounds.`);
  }
  function handleRecommendation(q) {
    // clarifying-chip answers win over background detection
    if (state.stage === "experience" && detectExperience(q))
      return recommend(state.goal || "backend", detectExperience(q));
    if (state.stage === "goal" && (detectGoal(q) || has(q, "not sure", "confused")))
      { /* fall through to goal handling below */ }
    else if (isBackgroundStatement(q) && !has(q, "fee", "fees", "price", "refund", "certificate", "demo", "duration"))
      return backgroundAnswer(q);
    // background/identity statements never dead-end ("i am a ece student")
    // answers to our own clarifying chips
    if (state.stage === "goal") {
      if (has(q, "not sure", "confused", "no idea", "anything"))
        return askGoal("No problem — most students start by picking a direction. Backend and data are the two most common first-job paths:");
      const goal = detectGoal(q) || (has(q, "ai") ? "ai" : null);
      if (goal) {
        if ((goal === "backend" || goal === "interview") && !state.experience)
          return askExperience(goal);
        return recommend(goal, state.experience);
      }
    }
    if (state.stage === "experience") {
      const exp = detectExperience(q);
      if (exp) return recommend(state.goal || "backend", exp);
    }
    if (!isRecommendIntent(q)) return null;
    const goal = detectGoal(q);
    const exp = detectExperience(q);
    const bg = detectBackground(q);
    if (bg) state.background = bg;
    if (exp) state.experience = exp;
    if (has(q, "not sure", "confused") && !goal)
      return askGoal(bg ? `No problem — being a ${bg} and unsure is normal.` : "No problem — let us narrow it down.");
    if (!goal)
      return askGoal(bg ? `Happy to help${bg ? ` — as a ${bg}, the right first course depends on your goal.` : "."}` : "Happy to help you pick.");
    if ((goal === "backend" || goal === "interview") && !state.experience && !exp)
      return askExperience(goal);
    return recommend(goal, exp);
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

    // course recommendation / clarifying-chip flow
    const rec = handleRecommendation(q);
    if (rec) return rec;

    if (wantsPackage && pkg) {
      state.course = null;
      return {
        text: pkg.description,
        card: { title: pkg.name, badge: "Enquiries open", rows: [
            ["Launch fee", money(pkg.price) + " (incl. taxes)"],
            ["Regular total", money(pkg.regularPrice) + ` — you save ${money(pkg.savingsVsRegular)} (58% OFF)`],
            ["Bought separately", money(pkg.individualOfferTotal) + ` at launch fees — package saves another ${money(pkg.savings)}`],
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
      return { text: "You receive a Certificate of Completion from Codrax Academy when you finish the course and its capstone project. It carries your name, course, duration, completion date and a unique certificate ID. Its value comes from the skills and capstone project behind it — employers can ask you to explain that work.\nTo be clear: it is a skill certificate — not a degree or diploma — and we do not claim UGC/AICTE approval.",
        actions: [{ label: "Certificate policy", href: "terms.html#certificate" }],
        chips: ["Courses & fees", "Free demo", "Refund policy", "Talk to us"] };

    if (has(q, "how long", "how many months", "when will i get", "time to get") &&
        has(q, "job", "placed", "placement", "hired", "work"))
      return { text: "Honest answer: there is no fixed timeline and we do not guarantee jobs. The course itself runs about 1–2.5 months depending on the path; after that, job readiness depends on your practice, project quality and interview preparation. Students who practise daily, finish the capstone and prepare DSA/interview questions give themselves the best chance. Tell me your goal and I will suggest a path:",
        chips: GOAL_CHIPS };
    if (has(q, "guarantee", "guaranteed") && has(q, "job", "placement", "salary", "hiring"))
      return { text: "No — we do not guarantee jobs, placement or salary. Anyone promising that should be questioned. What you leave with is practical skill, assignments, and a capstone project you can explain and show.",
        chips: ["Recommend a course", "Courses & fees", "Free demo", "Certificate"] };
    if (has(q, "placement", "job", "jobs", "hiring", "salary"))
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

    if (has(q, "language", "medium", "english", "telugu", "hindi", "spoken in"))
      return { text: "The teaching language is confirmed for each batch before enrolment opens — we will not take payment before you know the language, dates and IST timings. Join the enquiry list or WhatsApp us and ask for the next batch's language directly.",
        actions: [{ label: "Join enquiry list", href: "contact.html" }, ...talkActions],
        chips: ["Batch timings", "Courses & fees", "Free demo"] };

    if (has(q, "timings", "timing", "schedule", "when", "batch", "start", "starts", "days", "time"))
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

    if (has(q, "study plan", "how to prepare", "preparation plan", "roadmap", "how should i study", "daily practice", "how to study"))
      return { text: ctx
          ? `A sensible plan for ${ctx.name}: attend the 3 live classes each week, finish the assignment after every class, use the weekend doubt session for anything stuck, and keep 1–2 hours of self-practice on other days. Build the capstone properly — explaining your own project is interview preparation by itself.`
          : "A sensible plan: pick one direction first (backend, data, web or interview prep), attend 3 live classes a week, finish every assignment, use weekend doubt sessions, and practise 1–2 hours on other days. One course done properly beats three courses half-done. Want me to recommend a starting course?",
        card: ctx ? courseCard(ctx) : undefined,
        actions: ctx ? [{ label: "View course", href: ctx.href }, demoAction(ctx)] : talkActions,
        chips: ctx ? courseChips(ctx) : GOAL_CHIPS };

    if (has(q, "assignment", "assignments", "project", "projects", "capstone", "portfolio"))
      return { text: "Every course has assignments after each class and ends in a capstone project you build yourself. That project — plus being able to explain your choices — is what you show in interviews. Project examples on the site are illustrative ideas, not past student results; we will share real student work only after our first batches complete.",
        chips: ["Recommend a course", "Courses & fees", "Free demo", "Certificate"] };

    if (has(q, "python or java", "java or python", "python vs java", "java vs python", "which language first", "first language"))
      return { text: "Both are good first languages; it depends on your goal. For backend developer jobs, our Java Backend path (Java + SQL + Spring Boot) is the direct route and enquiries are open. For data careers, Python & Data Foundations fits better — it is coming soon, so join the waitlist. Tell me your goal and I will recommend one:",
        chips: GOAL_CHIPS };

    if (has(q, "is coding hard", "coding hard", "java hard", "difficult", "scared", "afraid", "confidence", "can i learn", "maths", "math"))
      return { text: "Coding feels hard at the start for almost everyone — that is normal, not a sign you cannot do it. Our beginner courses start from basics, with assignments after each class and weekend doubt support, so you are never stuck alone. You do not need advanced maths for Java Backend, HTML & CSS or Python & Data Foundations. A free demo class is the easiest way to check your comfort:",
        actions: [demoAction(ctx)],
        chips: ["Recommend a course", "Free demo", "Courses & fees"] };

    if (has(q, "eligibility", "who can join", "age limit", "degree required", "qualification", "can i join", "alongside", "part time", "career switch", "switch career", "gap year", "housewife", "homemaker"))
      return { text: "There is no strict eligibility bar for the beginner courses — students, freshers, final-year learners, working professionals and career switchers can all join. You need a laptop/desktop, internet, and regular practice time. Classes are live online 3 times a week; recordings and weekend doubt sessions help if you are studying alongside college or a job. Tell me your background and goal, and I will recommend a course:",
        chips: GOAL_CHIPS };

    if (has(q, "after the course", "after course", "next step", "what next", "then what"))
      return { text: ctx
          ? `After ${ctx.name}, the usual next steps are: polish your capstone project, prepare interview questions around it, and add the next skill in your path (for example DSA after Java Backend, or Git & GitHub after HTML & CSS). We do not guarantee placement, but a project you can explain is strong interview material.`
          : "After a course: polish your capstone, prepare interview questions around your project, and add the next skill in your path. Tell me which course you are considering and I will map the steps after it.",
        chips: ctx ? courseChips(ctx) : GOAL_CHIPS };

    if (has(q, "who are you", "your name", "are you ai", "are you a bot", "chatbot"))
      return { text: "I am Ask Codrax, the Codrax Academy course assistant. I answer from the academy's published course, fee and policy information — chat is not saved, and for anything personal a human is one WhatsApp message away.",
        actions: talkActions, chips: HOME_CHIPS };

    if (has(q, "weather", "cricket", "movie", "song", "joke", "news", "score", "recipe", "horoscope"))
      return { text: "That is outside what I know — I am built for Codrax Academy courses, fees, demos and policies. Happy to help with those: want a course recommendation, or the fee list?",
        actions: talkActions, chips: HOME_CHIPS };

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
          `${course.name} launch fee is ${feeText(course)}, inclusive of taxes.`);
      else if (ctx && q.split(" ").length <= 4 && !has(q, "courses")) return courseAnswer(ctx,
          `${ctx.name} launch fee is ${feeText(ctx)}, inclusive of taxes.`);
      else return feesAnswer();

    if (has(q, "courses", "course list", "all courses", "what courses", "catalogue", "catalog", "options") && !course)
      return feesAnswer();

    if (course) return courseAnswer(course);

    return { text: "I didn't quite get that, but I can still help. Try asking in simple words — for example \"I am a fresher, recommend a course\", \"Java fee?\", \"refund policy\" or \"free demo\". Or tap a topic below, or talk to a human on WhatsApp:",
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
      <input id="cx-q" placeholder="e.g. I am a fresher, recommend a course" autocomplete="off" enterkeyhint="send">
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
    log.replaceChildren(); state.course = null; state.stage = null; state.goal = null; state.experience = null; state.background = null;
    addBot({ text: "Hello! I'm Ask Codrax. Tell me about yourself — for example \"I am a fresher, recommend a course\" — or ask about fees, duration, demos or refunds.",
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
