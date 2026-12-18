// Czech copy for the page at "/cs/".
// Edit the wording freely; keep the structure the same as en.ts
// (TypeScript will complain at build time if a key is missing).
// Job titles and technology names stay in English on purpose.
import type { Strings } from "./en";

export const cs: Strings = {
  htmlLang: "cs",
  ogLocale: "cs_CZ",

  meta: {
    title: "Jiří Šimeček · Product Engineer a full-stack vývojář",
    description:
      "Product engineer a full-stack vývojář s více než 11 lety praxe. Pracuji s TypeScriptem, Reactem, React Native, NestJS a Go. Mladá Boleslav; práce na dálku nebo hybridně.",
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
    sectionExperience: "Praxe",
    sectionSkills: "Dovednosti a vzdělání",
    sectionContact: "Kontakt",
    cvLinkTitle: "Stáhnout životopis (PDF, anglicky)",
  },

  nav: {
    prompt: "jiri@simecek: ~/cv",
    experience: "praxe",
    skills: "dovednosti",
    contact: "kontakt",
    cv: "cv.pdf ↓",
  },

  hero: {
    tagline: "product engineer · full-stack developer",
    intro:
      "Přes 11 let stavím produkty od prvního nápadu až po podporu po vydání a sám na nich programuji. Přes 3 roky jsem vedl týmy zhruba 10 lidí a určoval technický směr pro více než 20 vývojářů.",
  },

  stats: [
    { value: "11+", label: "let praxe" },
    { value: "20+", label: "dodaných projektů" },
    { value: "100k+", label: "souběžných uživatelů" },
    { value: "1M+", label: "událostí za minutu ve špičce" },
  ],

  career: [
    {
      dates: "2025-11 → dosud",
      title: "Product Engineer",
      company: "Stapic",
      text: "Školní platforma v plném provozu na 3 školách: 712 rodičů, 53 učitelů. Funkce od návrhu po provoz, architektura, AI framework pro vývoj, review a QA.",
    },
    {
      dates: "2024-12 → 2025-10",
      title: "Staff Engineer",
      company: "Betsys (Entain CEE)",
      text: "Technický směr pro 3–4 týmy v Praze, Záhřebu a Splitu. Sjednocení sázkové platformy napříč trhy.",
    },
    {
      dates: "2023-05 → 2024-12",
      title: "Engineering Manager",
      company: "Betsys",
      text: "Retail IT pro STS v Polsku. Tým zhruba 10 lidí, nikdo neodešel, síť rozšířena na 1 500 terminálů.",
    },
    {
      dates: "2022-03 → 2023-05",
      title: "Retail Team Lead",
      company: "Betsys",
      text: "Sloučení dvou týmů do jednoho produktového týmu o 9 lidech. Projekt samoobslužných terminálů od nuly.",
    },
    {
      dates: "2018-10 → 2022-03",
      title: "Software Engineer",
      company: "Betsys",
      text: "STS.pl a Maxitip.cz. Přepis z PHP a C++ do Node.js a Go; vedení přechodu na React a TypeScript.",
    },
    {
      dates: "2017-02 → 2019-01",
      title: "Software Engineer",
      company: "Appmine",
      text: "Zhruba 8 klientských projektů: Invester.cz, Poetizer.com, SeisLok, StatRoute.",
    },
    {
      dates: "2015-05 → 2017-02",
      title: "Web Developer",
      company: "WebActive",
      text: "Weby na míru v Java/JSP na CMS WebJet.",
    },
  ],

  skills: [
    { dir: "kazdy-den/", items: "TypeScript · React · React Native (Expo) · NestJS · Tailwind" },
    { dir: "ai-nastroje/", items: "Claude Code · AI workflow pro vývoj, review a QA" },
    { dir: "znam-dobre/", items: "Go · Python · PHP" },
    { dir: "data-a-cloud/", items: "PostgreSQL · AWS · Kubernetes" },
    { dir: "zaklady/", items: "Rust · C/C++" },
    { dir: "vzdelani/", items: "Bc. Webové a softwarové inženýrství, FIT ČVUT v Praze" },
  ],

  contact: {
    footnote:
      "# Mladá Boleslav · na dálku nebo hybridně · čeština a slovenština (rodilý mluvčí), angličtina (C1)",
  },

  notFound: {
    title: "404 · Stránka nenalezena · Jiří Šimeček",
    description: "Tato stránka neexistuje.",
    message: "Soubor nebo adresář neexistuje.",
    back: "cd ~/cv",
  },
};
