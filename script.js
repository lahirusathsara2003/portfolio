const filterButtons = document.querySelectorAll(".filter-button");
const projectCards = document.querySelectorAll(".project-card");
const themeToggle = document.querySelector(".theme-toggle");
const copyButton = document.querySelector(".copy-button");
const copyFeedback = document.querySelector(".copy-feedback");
const composeEmailButton = document.querySelector("#compose-email");
const contactForm = document.querySelector("#contact-form");
const contactFeedback = document.querySelector("#contact-feedback");
const yearLabel = document.querySelector("#year");

yearLabel.textContent = new Date().getFullYear();

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;

    filterButtons.forEach((item) => {
      const selected = item === button;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });

    projectCards.forEach((card) => {
      card.hidden = filter !== "all" && card.dataset.category !== filter;
    });
  });
});

const savedTheme = localStorage.getItem("portfolio-theme");
if (savedTheme === "light") {
  document.body.classList.add("light-theme");
}

function updateThemeLabel() {
  const isLight = document.body.classList.contains("light-theme");
  themeToggle.setAttribute("aria-label", `Switch to ${isLight ? "dark" : "light"} theme`);
  themeToggle.querySelector(".theme-text").textContent = isLight ? "LIGHT MODE" : "DARK MODE";
  themeToggle.querySelector(".theme-icon").textContent = isLight ? "☾" : "☼";
}

updateThemeLabel();
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("light-theme");
  localStorage.setItem(
    "portfolio-theme",
    document.body.classList.contains("light-theme") ? "light" : "dark",
  );
  updateThemeLabel();
});

copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(copyButton.dataset.email);
    copyFeedback.textContent = "Email address copied to clipboard.";
  } catch (error) {
    copyFeedback.textContent = "Copy unavailable — please use the email link.";
    console.error("Could not copy the email address.", error);
  }
});

composeEmailButton.addEventListener("click", () => {
  const isOpening = contactForm.hidden;
  contactForm.hidden = !isOpening;
  composeEmailButton.setAttribute("aria-expanded", String(isOpening));
  composeEmailButton.querySelector(".compose-label").textContent = isOpening ? "Hide form" : "Email me";

  if (isOpening) {
    contactForm.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "nearest",
    });
    document.querySelector("#sender-name").focus({ preventScroll: true });
  }
});

contactForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const submitButton = contactForm.querySelector('button[type="submit"]');
  const formData = new FormData(contactForm);
  const payload = {
    name: formData.get("name"),
    email: formData.get("email"),
    message: formData.get("message"),
    website: formData.get("website"),
  };

  submitButton.disabled = true;
  contactFeedback.textContent = "Sending your message…";

  try {
    if (window.location.protocol === "file:") {
      contactFeedback.textContent =
        "This page was opened directly from a file. Run npm start in the portfolio folder, then open http://localhost:3000.";
      return;
    }

    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const contentType = response.headers.get("content-type");
    if (!contentType || !contentType.includes("application/json")) {
      throw new Error("The email server returned an unexpected response.");
    }
    const result = await response.json();

    if (!response.ok) {
      contactFeedback.textContent = result.error || "Your message could not be sent. Please try again.";
      return;
    }

    contactFeedback.textContent = result.message;
    contactForm.reset();
  } catch (error) {
    console.error("Could not send the contact message.", error);
    contactFeedback.textContent =
      "Could not reach the email server. Run npm start and check your SMTP settings in .env.";
  } finally {
    submitButton.disabled = false;
  }
});

const navLinks = document.querySelectorAll(".nav-link");
const sections = document.querySelectorAll("main section[id]");

if ("IntersectionObserver" in window) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion) {
    const revealSelectors = [
      ".hero-copy > *",
      ".hero-visual",
      ".strip-inner > *",
      ".section-heading > *",
      ".project-card",
      ".about-copy > *",
      ".detail-block",
      ".contact-section > :not(.contact-orbit)",
      ".footer > *",
    ];
    const revealTargets = document.querySelectorAll(revealSelectors.join(","));
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );

    revealTargets.forEach((element, index) => {
      element.classList.add("reveal-on-scroll");
      element.style.setProperty("--reveal-delay", `${Math.min(index % 6, 4) * 70}ms`);
      revealObserver.observe(element);
    });
  }

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          const active = link.getAttribute("href") === `#${entry.target.id}`;
          link.classList.toggle("active", active);
        });
      });
    },
    { rootMargin: "-30% 0px -60% 0px" },
  );

  sections.forEach((section) => sectionObserver.observe(section));
}
