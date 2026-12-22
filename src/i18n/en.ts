// English copy for the page at "/en/".
// Every visible string and the SEO texts live here; the Czech twin is cs.ts.
// Shell commands ($ whoami, ...) are shared and live in src/components/CvPage.astro.

export const en = {
  // <html lang>, og:locale
  htmlLang: "en",
  ogLocale: "en_US",

  meta: {
    title: "Jiří Šimeček · Staff / Product Engineer & Full-Stack Developer",
    description:
      "Staff / product engineer and full-stack developer with 11+ years of experience. I work with TypeScript, React, React Native, NestJS and Go. Mladá Boleslav, Czechia; remote or hybrid.",
    ogImageAlt: "Jiří Šimeček, staff / product engineer and full-stack developer",
  },

  // JSON-LD Person schema
  person: {
    jobTitle: "Product Engineer",
    description: "Product engineer and full-stack developer with 11+ years of experience.",
  },

  a11y: {
    skipLink: "Skip to content",
    mainNav: "Sections",
    langNav: "Language",
    portraitAlt: "Portrait of Jiří Šimeček",
    // screen-reader names for the sections (visually they show only the shell command)
    sectionAbout: "About",
    sectionStats: "Career in numbers",
    sectionExperience: "Experience",
    sectionSkills: "Skills",
    sectionEducation: "Education",
    sectionContact: "Contact",
    cvLinkTitle: "Download CV (PDF, English)",
  },

  nav: {
    // shell prompt in the title bar; phones show only the path
    promptHost: "jiri@simecek:",
    promptPath: "~/cv",
    experience: "experience",
    skills: "skills",
    contact: "contact",
    cv: "cv.pdf ↓",
  },

  hero: {
    // " · " separates the roles, " / " the alternatives; lines break only there
    tagline: "staff / product engineer · full-stack developer",
    intro:
      "11+ years of building products, from the first idea to support after release. After 3+ years in leadership, I went back to more hands-on work at a start-up challenging the dominant school software in Czechia.",
  },

  // The same four as the "Highlights" boxes in the CV (cv/cv.json)
  stats: [
    { value: "2,000", label: "self-service terminals, built from zero" },
    { value: "20+", label: "engineers given technical direction across three offices" },
    { value: "10x", label: "less memory after the rewrite to Node.js and Go" },
    { value: "100%", label: "team retention as engineering manager" },
  ],

  career: [
    {
      dates: "2025-11 → now",
      title: "Product Engineer",
      company: "Stapic",
      text: "School platform in full production at 3 schools: 712 parents, 53 teachers. Features end to end, architecture, AI framework for development, review and QA.",
    },
    // One company, several roles: shown as a group with the path through the roles
    // (built from the titles, oldest first) above them.
    {
      dates: "2018-10 → 2025-10",
      company: "Betsys (Entain CEE)",
      span: "7 years",
      roles: [
        {
          dates: "2024-12 → 2025-10",
          title: "Staff Engineer",
          text: "Technical direction for 3–4 teams in Prague, Zagreb and Split. Unified the betting platform for Poland and Croatia, replacing two separate systems.",
        },
        {
          dates: "2023-05 → 2024-12",
          title: "Engineering Manager",
          text: "Retail IT for STS in Poland. Team of about 10, zero attrition, network grown to 2,000 terminals in over 200 shops.",
        },
        {
          dates: "2022-03 → 2023-05",
          title: "Retail Team Lead",
          text: "Merged two teams into one product team of 9. Started the self-service terminal project from zero.",
        },
        {
          dates: "2018-10 → 2022-03",
          title: "Software Engineer",
          text: "STS.pl and Maxitip.cz. Rewrite from PHP and C++ to Node.js and Go; led the move to React and TypeScript.",
        },
      ],
    },
    {
      dates: "2017-02 → 2019-01",
      title: "Software Engineer",
      company: "Appmine",
      text: "Part-time during my studies. About 8 client projects: Invester.cz, Poetizer.com, SeisLok, StatRoute.",
    },
    {
      dates: "2015-05 → 2017-02",
      title: "Web Developer",
      company: "WebActive",
      text: "Custom websites in Java/JSP on the WebJet CMS.",
    },
  ],

  skills: [
    { dir: "every-day/", items: "TypeScript · Node.js · React · React Native (Expo) · NestJS · Tailwind" },
    { dir: "ai-tools/", items: "Claude Code · AI workflows for development, review and QA" },
    { dir: "know-well/", items: "Go · Python · PHP" },
    { dir: "data-and-messaging/", items: "PostgreSQL · MySQL · MongoDB · Redis · Elasticsearch · Kafka · RabbitMQ · NATS" },
    { dir: "cloud-and-devops/", items: "AWS · Kubernetes · Docker · Linux · Terraform · Ansible · GitLab CI · GitHub Actions" },
    { dir: "monitoring/", items: "Grafana · Prometheus · ELK · Sentry · PostHog" },
    { dir: "testing/", items: "Cypress · Playwright" },
    { dir: "leadership/", items: "Hiring · mentoring · 1:1s and development plans · architecture" },
    { dir: "basics/", items: "Rust · C/C++" },
  ],

  education: [
    { dates: "2015 → 2018", title: "BSc Web and Software Engineering", school: "FIT, Czech Technical University in Prague" },
  ],

  contact: {
    footnote:
      "# Mladá Boleslav, Czechia · remote or hybrid · Czech and Slovak (native), English (C1)",
  },

  // Offer to switch to THIS language, shown in this language on the page in the
  // other one (src/scripts/locale-suggest.ts). `stay` keeps the other language.
  localeSuggest: {
    label: "Language",
    text: "This page is also in English.",
    switch: "Switch to English",
    // shown instead on very narrow screens (< 360 px); the full text stays for screen readers
    switchShort: "English",
    stay: "Stay in Czech",
    stayShort: "Stay",
  },

  // Cookie bar and settings dialog (src/components/Consent.astro, src/scripts/consent.ts).
  // Shown only when analytics is configured (PUBLIC_POSTHOG_KEY).
  consent: {
    barLabel: "Cookie consent",
    barText:
      "I measure visits anonymously, without cookies. With your consent, the site also remembers your browser and records your visit, which helps me improve the website further.",
    reject: "Reject",
    accept: "Accept",
    settings: "Settings",
    settingsTitle: "Cookie settings",
    settingsIntro: "You can change your choice at any time with “cookie settings” at the bottom of the page.",
    necessaryTitle: "Necessary",
    necessaryState: "Always on",
    necessaryText:
      "Your language choice (the lang cookie, only after you pick a language) and this setting (in the browser's local storage). Nothing else.",
    analyticsTitle: "Analytics",
    analyticsToggle: "Allow analytics cookies",
    analyticsText:
      "Without your consent, PostHog (EU cloud) measures anonymously which pages are viewed, clicks, scrolling and loading speed. It stores nothing in your browser and cannot recognise you on another day. With your consent, it stores a random identifier in a cookie (valid for 1 year) and in local storage, so it recognises repeat visits, and records a replay of the visit.",
    // {name} and {email} are filled in from PROFILE (src/i18n/index.ts)
    privacyTitle: "Your data",
    privacyText:
      "The controller of the data is {name}, the owner of this site. PostHog (EU cloud) processes it on his behalf, only so that he can see how the page is used. You can withdraw your consent at any time with “cookie settings” at the bottom of the page. Questions and requests about your data, such as access or deletion, go to {email}.",
    save: "Save",
    acceptAll: "Accept all",
    rejectAll: "Reject all",
    close: "Close",
    footerLink: "cookie settings",
  },

  notFound: {
    title: "404 · Page not found · Jiří Šimeček",
    description: "This page does not exist.",
    message: "No such file or directory.",
    back: "cd ~/cv",
  },
};

export type Strings = typeof en;
