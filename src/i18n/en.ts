// English copy for the page at "/".
// Every visible string and the SEO texts live here; the Czech twin is cs.ts.
// Shell commands ($ whoami, ...) are shared and live in src/components/CvPage.astro.

export const en = {
  // <html lang>, og:locale
  htmlLang: "en",
  ogLocale: "en_US",

  meta: {
    title: "Jiří Šimeček · Product Engineer & Full-Stack Developer",
    description:
      "Product engineer and full-stack developer with 11+ years of experience. I work with TypeScript, React, React Native, NestJS and Go. Mladá Boleslav, Czechia; remote or hybrid.",
    ogImageAlt: "Jiří Šimeček, product engineer and full-stack developer",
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
    sectionSkills: "Skills and education",
    sectionContact: "Contact",
    cvLinkTitle: "Download CV (PDF, English)",
  },

  nav: {
    prompt: "jiri@simecek: ~/cv",
    experience: "experience",
    skills: "skills",
    contact: "contact",
    cv: "cv.pdf ↓",
  },

  hero: {
    tagline: "product engineer · full-stack developer",
    intro:
      "11+ years of building products hands-on, from the first idea to support after release. 3+ years leading teams of about 10 and setting technical direction for 20+ engineers.",
  },

  stats: [
    { value: "11+", label: "years of experience" },
    { value: "20+", label: "delivered projects" },
    { value: "10k+", label: "concurrent users handled" },
    { value: "1M+", label: "events per minute at peak" },
  ],

  career: [
    {
      dates: "2025-11 → now",
      title: "Product Engineer",
      company: "Stapic",
      text: "School platform in full production at 3 schools: 712 parents, 53 teachers. Features end to end, architecture, AI framework for development, review and QA.",
    },
    {
      dates: "2024-12 → 2025-10",
      title: "Staff Engineer",
      company: "Betsys (Entain CEE)",
      text: "Technical direction for 3–4 teams in Prague, Zagreb and Split. Unified the betting platform across markets.",
    },
    {
      dates: "2023-05 → 2024-12",
      title: "Engineering Manager",
      company: "Betsys",
      text: "Retail IT for STS in Poland. Team of about 10, zero attrition, network grown to 2,000 terminals across 200 shops.",
    },
    {
      dates: "2022-03 → 2023-05",
      title: "Retail Team Lead",
      company: "Betsys",
      text: "Merged two teams into one product team of 9. Started the self-service terminal project from zero.",
    },
    {
      dates: "2018-10 → 2022-03",
      title: "Software Engineer",
      company: "Betsys",
      text: "STS.pl and Maxitip.cz. Rewrite from PHP and C++ to Node.js and Go; led the move to React and TypeScript.",
    },
    {
      dates: "2017-02 → 2019-01",
      title: "Software Engineer",
      company: "Appmine",
      text: "About 8 client projects: Invester.cz, Poetizer.com, SeisLok, StatRoute.",
    },
    {
      dates: "2015-05 → 2017-02",
      title: "Web Developer",
      company: "WebActive",
      text: "Custom websites in Java/JSP on the WebJet CMS.",
    },
  ],

  skills: [
    { dir: "every-day/", items: "TypeScript · React · React Native (Expo) · NestJS · Tailwind" },
    { dir: "ai-tools/", items: "Claude Code · AI workflows for development, review and QA" },
    { dir: "know-well/", items: "Go · Python · PHP" },
    { dir: "data-and-cloud/", items: "PostgreSQL · AWS · Kubernetes" },
    { dir: "basics/", items: "Rust · C/C++" },
    { dir: "education/", items: "BSc Web and Software Engineering, FIT CTU in Prague" },
  ],

  contact: {
    footnote:
      "# Mladá Boleslav, Czechia · remote or hybrid · Czech and Slovak (native), English (C1)",
  },

  notFound: {
    title: "404 · Page not found · Jiří Šimeček",
    description: "This page does not exist.",
    message: "No such file or directory.",
    back: "cd ~/cv",
  },
};

export type Strings = typeof en;
