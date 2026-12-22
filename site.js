/* Codrax Academy site interactions: theme toggle, mobile menu, enquiry form. */
(() => {
  "use strict";
  const root = document.documentElement;
  const toggle = document.getElementById("theme-toggle");
  if (toggle) toggle.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("codrax-theme", next); } catch (e) {}
  });
  const menuBtn = document.querySelector(".menu-button");
  const nav = document.getElementById("navigation");
  if (menuBtn && nav) menuBtn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
  });

  const form = document.getElementById("enquiry-form");
  if (!form) return;
  const params = new URLSearchParams(location.search);
  const courseSel = form.querySelector('[name="course"]');
  if (params.get("course") && courseSel) courseSel.value = params.get("course");
  const intent = params.get("intent") || "demo";
  let route = "email";
  form.querySelectorAll("[data-route]").forEach(btn =>
    btn.addEventListener("click", () => { route = btn.dataset.route; }));
  form.addEventListener("submit", ev => {
    ev.preventDefault();
    const d = new FormData(form);
    const name = String(d.get("name") || "").trim();
    const phone = String(d.get("phone") || "").trim();
    const status = document.getElementById("form-status");
    if (!name || !phone) { status.textContent = "Please add your name and phone number so we can reply."; return; }
    const courseName = courseSel && courseSel.value
      ? courseSel.options[courseSel.selectedIndex].text : "Help me choose";
    const lines = [
      intent === "waitlist" ? "Hello Codrax Academy, please add me to the waitlist."
                            : "Hello Codrax Academy, I would like to request a free demo.",
      "Name: " + name, "Phone: " + phone,
      "Email: " + (String(d.get("email") || "").trim() || "-"),
      "Course interest: " + courseName,
      "Message: " + (String(d.get("message") || "").trim() || "-")
    ];
    const body = lines.join("\n");
    if (route === "whatsapp") {
      window.open("https://wa.me/917075405512?text=" + encodeURIComponent(body), "_blank", "noopener");
      status.textContent = "WhatsApp opened with your enquiry ready — press send there to submit it.";
    } else {
      location.href = "mailto:codraxacademy@gmail.com?subject=" +
        encodeURIComponent("Codrax Academy enquiry — " + courseName) +
        "&body=" + encodeURIComponent(body);
      status.textContent = "Your email app opened with a draft — press send there to submit it. No email app? Message us on WhatsApp instead.";
    }
  });
})();

/* Scroll-reveal animations (content stays visible if this never runs). */
(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const targets = document.querySelectorAll(
    "main .section, main .card, main details.faq, main .package, main .cta-band");
  if (reduced || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  targets.forEach(el => { el.classList.add("reveal"); io.observe(el); });
  /* Safety: reveal everything after 4s no matter what. */
  setTimeout(() => targets.forEach(el => el.classList.add("in")), 4000);
})();
