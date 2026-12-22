// Czech copy for the page at "/" (the default language).
// Edit the wording freely; keep the structure the same as en.ts
// (TypeScript will complain at build time if a key is missing).
// Job titles, technology names and common tech terms (concurrent users, events per minute, release)
// stay in English on purpose. Write natural Czech, not a 1:1 translation of en.ts.
import type { Strings } from "./en";

export const cs: Strings = {
  htmlLang: "cs",
  ogLocale: "cs_CZ",

  meta: {
    title: "Jiří Šimeček · Staff / Product Engineer a full-stack vývojář",
    description:
      "Staff / product engineer a full-stack vývojář s více než 11 lety praxe. Nejčastěji TypeScript, React, React Native, NestJS a Go. Mladá Boleslav, remote nebo hybrid.",
    ogImageAlt: "Jiří Šimeček, staff / product engineer a full-stack vývojář",
  },

  person: {
    jobTitle: "Product Engineer",
    description: "Staff / product engineer a full-stack vývojář s více než 11 lety praxe.",
  },

  a11y: {
    skipLink: "Přeskočit na obsah",
    mainNav: "Sekce",
    langNav: "Jazyk",
    portraitAlt: "Portrét Jiřího Šimečka",
    sectionAbout: "O mně",
    sectionStats: "Kariéra v číslech",
    sectionExperience: "Zkušenosti",
    sectionSkills: "Dovednosti",
    sectionEducation: "Vzdělání",
    sectionContact: "Kontakt",
    cvLinkTitle: "Stáhnout životopis (PDF, anglicky)",
  },

  nav: {
    promptHost: "jiri@simecek:",
    promptPath: "~/cv",
    experience: "zkušenosti",
    skills: "dovednosti",
    contact: "kontakt",
    cv: "cv.pdf ↓",
  },

  hero: {
    tagline: "staff / product engineer · full-stack developer",
    intro:
      "Přes 11 let vyvíjím digitální produkty, od prvního nápadu až po podporu po releasu. Po více než 3 letech ve vedení týmů jsem se vrátil blíž ke kódu, do start-upu, který nabízí alternativu k dominantnímu školnímu softwaru.",
  },

  stats: [
    { value: "2 000", label: "samoobslužných terminálů, od nuly ve více než 200 pobočkách" },
    { value: "20+", label: "vývojářů, kterým jsem udával technický směr" },
    { value: "10x", label: "méně paměti po přepisu do Node.js a Go" },
    { value: "100 %", label: "týmu se mnou zůstalo po celou dobu, co jsem ho vedl" },
  ],

  career: [
    {
      dates: "2025-11 → dosud",
      title: "Product Engineer",
      company: "Stapic",
      text: "Školní platforma, kterou naplno používají 3 školy, 712 rodičů a 53 učitelů. Nové funkce dotahuji od návrhu až do produkce, k tomu řeším architekturu a AI framework pro vývoj, review a QA.",
    },
    {
      dates: "2018-10 → 2025-10",
      company: "Betsys (Entain CEE)",
      span: "7 let",
      roles: [
        {
          dates: "2024-12 → 2025-10",
          title: "Staff Engineer",
          text: "Udával jsem technický směr 3–4 týmům v Praze, Záhřebu a Splitu. Společně jsme sjednotili sázkovou platformu pro Polsko a Chorvatsko a nahradili jí dva oddělené systémy.",
        },
        {
          dates: "2023-05 → 2024-12",
          title: "Engineering Manager",
          text: "Vedl jsem retail IT pro polskou STS: zhruba desetičlenný tým s nulovou fluktuací. Síť jsme rozšířili na 2 000 terminálů ve více než 200 pobočkách po celém Polsku.",
        },
        {
          dates: "2022-03 → 2023-05",
          title: "Retail Team Lead",
          text: "Ze dvou týmů jsem vytvořil jeden devítičlenný produktový tým a od nuly rozjel projekt samoobslužných terminálů.",
        },
        {
          dates: "2018-10 → 2022-03",
          title: "Software Engineer",
          text: "Vývoj STS.pl a Maxitip.cz. Z PHP a C++ jsme přešli na Node.js a Go, přechod na React a TypeScript jsem vedl.",
        },
      ],
    },
    {
      dates: "2017-02 → 2019-01",
      title: "Software Engineer",
      company: "Appmine",
      text: "Při studiu na částečný úvazek. Kolem 8 projektů pro klienty, mimo jiné Invester.cz, Poetizer.com, SeisLok a StatRoute.",
    },
    {
      dates: "2015-05 → 2017-02",
      title: "Web Developer",
      company: "WebActive",
      text: "Weby na míru v Javě a JSP, postavené na CMS WebJet.",
    },
  ],

  skills: [
    { dir: "denne/", items: "TypeScript · Node.js · React · React Native (Expo) · NestJS · Tailwind" },
    { dir: "ai-nastroje/", items: "Claude Code · AI workflow pro vývoj, review a QA" },
    { dir: "ovladam/", items: "Go · Python · PHP" },
    { dir: "data-a-messaging/", items: "PostgreSQL · MySQL · MongoDB · Redis · Elasticsearch · Kafka · RabbitMQ · NATS" },
    { dir: "cloud-a-devops/", items: "AWS · Kubernetes · Docker · Linux · Terraform · Ansible · GitLab CI · GitHub Actions" },
    { dir: "monitoring/", items: "Grafana · Prometheus · ELK · Sentry · PostHog" },
    { dir: "testovani/", items: "Cypress · Playwright" },
    { dir: "vedeni/", items: "Nábor · mentoring · 1:1 a rozvojové plány · architektura" },
    { dir: "zaklady/", items: "Rust · C/C++" },
  ],

  education: [
    { dates: "2015 → 2018", title: "Bc. Webové a softwarové inženýrství", school: "FIT ČVUT v Praze" },
  ],

  contact: {
    footnote:
      "# Mladá Boleslav · remote nebo hybrid · čeština a slovenština (rodné jazyky), angličtina (C1)",
  },

  // Shown in Czech on the English page to visitors who probably read Czech.
  localeSuggest: {
    label: "Jazyk stránky",
    text: "Tato stránka je i v češtině.",
    switch: "Přepnout do češtiny",
    switchShort: "Přepnout",
    stay: "Zůstat v angličtině",
    stayShort: "Zůstat",
  },

  consent: {
    barLabel: "Souhlas s cookies",
    barText:
      "Návštěvnost měřím anonymně, bez cookies. Se souhlasem si web navíc zapamatuje váš prohlížeč a nahraje průběh návštěvy, což mi pomáhá ho dál vylepšovat.",
    reject: "Odmítnout",
    accept: "Přijmout",
    settings: "Nastavení",
    settingsTitle: "Nastavení cookies",
    settingsIntro: "Svou volbu můžete kdykoli změnit odkazem „nastavení cookies“ dole na stránce.",
    necessaryTitle: "Nezbytné",
    necessaryState: "Vždy zapnuté",
    necessaryText:
      "Vaše volba jazyka (cookie lang, jen když jazyk sami přepnete) a toto nastavení (v úložišti prohlížeče). Nic dalšího.",
    analyticsTitle: "Analytické",
    analyticsToggle: "Povolit analytické cookies",
    analyticsText:
      "Bez souhlasu PostHog (EU cloud) anonymně měří, které stránky si prohlížíte, kliknutí, posouvání a rychlost načítání. Do prohlížeče nic neukládá a jiný den vás nepozná. Se souhlasem uloží náhodný identifikátor do cookie (platí 1 rok) a do úložiště prohlížeče, takže pozná opakovanou návštěvu, a nahraje záznam návštěvy.",
    // {name} a {email} se doplní z PROFILE (src/i18n/index.ts)
    privacyTitle: "Vaše údaje",
    privacyText:
      "Správcem údajů je provozovatel stránky, {name}. PostHog (EU cloud) je pro něj zpracovává jen proto, aby viděl, jak se stránka používá. Souhlas můžete kdykoli odvolat odkazem „nastavení cookies“ dole na stránce. S dotazy a žádostmi týkajícími se vašich údajů, například o přístup k nim nebo jejich výmaz, se obracejte na {email}.",
    save: "Uložit",
    acceptAll: "Přijmout vše",
    rejectAll: "Odmítnout vše",
    close: "Zavřít",
    footerLink: "nastavení cookies",
  },

  notFound: {
    title: "404 · Stránka nenalezena · Jiří Šimeček",
    description: "Tato stránka neexistuje.",
    message: "Soubor nebo adresář neexistuje.",
    back: "cd ~/cv",
  },
};
