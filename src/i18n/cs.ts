// Czech copy for the page at "/cs/".
// Edit the wording freely; keep the structure the same as en.ts
// (TypeScript will complain at build time if a key is missing).
// Job titles, technology names and common tech terms (concurrent users, events per minute, release)
// stay in English on purpose. Write natural Czech, not a 1:1 translation of en.ts.
import type { Strings } from "./en";

export const cs: Strings = {
  htmlLang: "cs",
  ogLocale: "cs_CZ",

  meta: {
    title: "Jiří Šimeček · Product Engineer a full-stack vývojář",
    description:
      "Product engineer a full-stack vývojář s více než 11 lety praxe. Nejčastěji TypeScript, React, React Native, NestJS a Go. Mladá Boleslav, remote nebo hybrid.",
    ogImageAlt: "Jiří Šimeček, product engineer a full-stack vývojář",
  },

  person: {
    jobTitle: "Product Engineer",
    description: "Product engineer a full-stack vývojář s více než 11 lety praxe.",
  },

  a11y: {
    skipLink: "Přeskočit na obsah",
    mainNav: "Sekce",
    langNav: "Jazyk",
    portraitAlt: "Portrét Jiřího Šimečka",
    sectionAbout: "O mně",
    sectionStats: "Kariéra v číslech",
    sectionExperience: "Zkušenosti",
    sectionSkills: "Dovednosti a vzdělání",
    sectionContact: "Kontakt",
    cvLinkTitle: "Stáhnout životopis (PDF, anglicky)",
  },

  nav: {
    prompt: "jiri@simecek: ~/cv",
    experience: "zkušenosti",
    skills: "dovednosti",
    contact: "kontakt",
    cv: "cv.pdf ↓",
  },

  hero: {
    tagline: "product engineer · full-stack developer",
    intro:
      "Přes 11 let vyvíjím digitální produkty a jsem u nich od prvního nápadu až po podporu po releasu. Více než 3 roky jsem vedl zhruba desetičlenné týmy a udával technický směr více než 20 vývojářům.",
  },

  stats: [
    { value: "11+", label: "let praxe" },
    { value: "20+", label: "dodaných projektů" },
    { value: "10k+", label: "concurrent users" },
    { value: "1M+", label: "events per minute at peak" },
  ],

  career: [
    {
      dates: "2025-11 → dosud",
      title: "Product Engineer",
      company: "Stapic",
      text: "Školní platforma, kterou naplno používají 3 školy, 712 rodičů a 53 učitelů. Nové funkce dotahuji od návrhu až do produkce, k tomu řeším architekturu a AI framework pro vývoj, review a QA.",
    },
    {
      dates: "2024-12 → 2025-10",
      title: "Staff Engineer",
      company: "Betsys (Entain CEE)",
      text: "Udával jsem technický směr 3–4 týmům v Praze, Záhřebu a Splitu. Společně jsme sjednotili sázkovou platformu napříč trhy.",
    },
    {
      dates: "2023-05 → 2024-12",
      title: "Engineering Manager",
      company: "Betsys",
      text: "Vedl jsem retail IT pro polskou STS: zhruba desetičlenný tým s nulovou fluktuací. Síť jsme rozšířili na 2 000 terminálů ve 200 pobočkách po celém Polsku.",
    },
    {
      dates: "2022-03 → 2023-05",
      title: "Retail Team Lead",
      company: "Betsys",
      text: "Ze dvou týmů jsem vytvořil jeden devítičlenný produktový tým a od nuly rozjel projekt samoobslužných terminálů.",
    },
    {
      dates: "2018-10 → 2022-03",
      title: "Software Engineer",
      company: "Betsys",
      text: "Vývoj STS.pl a Maxitip.cz. Z PHP a C++ jsme přešli na Node.js a Go, přechod na React a TypeScript jsem vedl.",
    },
    {
      dates: "2017-02 → 2019-01",
      title: "Software Engineer",
      company: "Appmine",
      text: "Kolem 8 projektů pro klienty, mimo jiné Invester.cz, Poetizer.com, SeisLok a StatRoute.",
    },
    {
      dates: "2015-05 → 2017-02",
      title: "Web Developer",
      company: "WebActive",
      text: "Weby na míru v Javě a JSP, postavené na CMS WebJet.",
    },
  ],

  skills: [
    { dir: "denne/", items: "TypeScript · React · React Native (Expo) · NestJS · Tailwind" },
    { dir: "ai-nastroje/", items: "Claude Code · AI workflow pro vývoj, review a QA" },
    { dir: "ovladam/", items: "Go · Python · PHP" },
    { dir: "data-a-cloud/", items: "PostgreSQL · AWS · Kubernetes" },
    { dir: "zaklady/", items: "Rust · C/C++" },
    { dir: "vzdelani/", items: "Bc. Webové a softwarové inženýrství, FIT ČVUT v Praze" },
  ],

  contact: {
    footnote:
      "# Mladá Boleslav · remote nebo hybrid · čeština a slovenština (rodné jazyky), angličtina (C1)",
  },

  notFound: {
    title: "404 · Stránka nenalezena · Jiří Šimeček",
    description: "Tato stránka neexistuje.",
    message: "Soubor nebo adresář neexistuje.",
    back: "cd ~/cv",
  },
};
