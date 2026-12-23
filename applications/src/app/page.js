"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Plus_Jakarta_Sans } from "next/font/google";
import s from "./page.module.css";

const font = Plus_Jakarta_Sans({ subsets: ["latin"] });
const SITE = "https://unisoftpvt.com";
const CONTACT = `${SITE}/contact`;
const DEMO_URL = ""; // add your demo link to show "Watch demo"
const SOCIALS = [["LinkedIn", ""], ["YouTube", ""], ["GitHub", ""], ["Instagram", ""]]; // add URLs

const Arrow = () => (
  <svg className={s.arrow} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h14m-6-6 6 6-6 6" />
  </svg>
);

function Brand() {
  return (
    <Link href="/" className={s.brand} aria-label="UniSoft home">
      <Image src="/newLogo.jpeg" alt="" width={44} height={44} className={s.logo} priority />
      <span><strong>UniSoft</strong><small>Beyond Technology</small></span>
    </Link>
  );
}

function Laptop() {
  const line = "M0 92C20 80 25 55 45 68S75 40 95 55s30-30 52-12 35-48 58-28 25 2 35-8";
  return (
    <div className={s.stage} aria-hidden="true">
      <div className={s.ring}><i /></div>
      <div className={s.laptop}>
        <div className={s.screen}>
          <aside><b>U</b><i /><i /><i /><i /></aside>
          <div>
            <span className={s.growth}>↗ +128%</span>
            <svg viewBox="0 0 240 110" preserveAspectRatio="none">
              <path className={s.area} d={`${line}V110H0Z`} />
              <path className={s.line} d={line} pathLength="1" />
            </svg>
          </div>
        </div>
        <div className={s.base} />
      </div>
      <span className={`${s.tile} ${s.code}`}>&lt;/&gt;</span>
      <span className={`${s.tile} ${s.bars}`}><i /><i /><i /></span>
      <span className={`${s.tile} ${s.layers}`}><i /><i /></span>
    </div>
  );
}

const Sheets = () => (
  <div className={s.sheets}>
    {["", "", "A+"].map((grade, i) => (
      <div key={i}><b>{grade}</b><i /><i /><i /><i /><i /></div>
    ))}
  </div>
);

const Gear = () => (
  <div className={s.gearArt}>
    <svg className={s.gear} viewBox="0 0 100 100">
      {[0, 45, 90, 135].map((a) => (
        <rect key={a} x="41" y="4" width="18" height="92" rx="6" transform={`rotate(${a} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="33" />
      <circle className={s.hole} cx="50" cy="50" r="14" />
    </svg>
  </div>
);

const Case = () => (
  <div className={s.case}><i /><b>↗</b></div>
);

const APPS = [
  { name: "E-Sheet Generator", badge: "★ Popular", tone: "blue", Art: Sheets, href: "/esheets",
    text: "Create professional examination papers with flexible marks, multiple formats and your institute’s branding.",
    features: ["Custom templates", "PDF generation", "Institute branding"] },
  { name: "Coming Next", badge: "In development", tone: "violet", Art: Gear, cta: "Stay tuned",
    text: "Practical digital tools designed to simplify everyday tasks." },
  { name: "Coming Next", badge: "Coming soon", tone: "green", Art: Case, cta: "Learn more",
    text: "Business solutions to help your team organize work and grow." },
];

function Card({ app: { name, badge, tone, Art, href, text, features, cta } }) {
  const body = (
    <>
      <div className={s.art} aria-hidden="true"><Art /></div>
      <span className={`${s.badge} ${s[tone]}`}>{badge}</span>
      <div className={s.cardBody}>
        <h3>{name}{href && <span className={s.go}><Arrow /></span>}</h3>
        <p>{text}</p>
        {features && <ul>{features.map((f) => <li key={f}>{f}</li>)}</ul>}
        {cta && <a className={s.soft} href={CONTACT}>{cta} <Arrow /></a>}
      </div>
    </>
  );
  return href
    ? <Link href={href} className={`${s.card} ${s.featured}`}>{body}</Link>
    : <article className={s.card}>{body}</article>;
}

export default function AppsPage() {
  const [dark, setDark] = useState(false);

  return (
    <main className={`${font.className} ${s.page}`} data-theme={dark ? "dark" : "light"}>
      <header className={s.header}>
        <div className={`${s.wrap} ${s.bar}`}>
          <Brand />
          <nav aria-label="Main">
            <a href="#applications" className={s.active}>Our Applications</a>
            <a href="#about">About UniSoft</a>
            <a href={SITE}>Company Website <Arrow /></a>
          </nav>
          <button type="button" className={s.toggle} onClick={() => setDark(!dark)} aria-label="Dark theme" aria-pressed={dark}>
            <span>☀</span><span>☾</span>
          </button>
          <a href="#applications" className={s.button}>Explore Products <Arrow /></a>
        </div>
      </header>

      <section className={`${s.wrap} ${s.hero}`}>
        <div className={s.copy}>
          <h1>Smart Digital Tools for a <em>Smarter Tomorrow</em></h1>
          <p>Powerful, easy-to-use applications designed to save time, boost productivity and grow your business.</p>
          <div className={s.actions}>
            <a href="#applications" className={s.button}>Explore Our Apps <Arrow /></a>
            {DEMO_URL && <a href={DEMO_URL} className={s.soft}>▶ Watch demo</a>}
          </div>
        </div>
        <Laptop />
      </section>

      <section className={`${s.wrap} ${s.apps}`} id="applications">
        <h2>Built to make <em>things</em> happen.</h2>
        <p className={s.lead}>Innovative solutions for education, business and beyond.</p>
        <div className={s.grid}>{APPS.map((app, i) => <Card key={i} app={app} />)}</div>
      </section>

      <section className={`${s.wrap} ${s.cta}`} id="about">
        <h2>Ready to build something amazing?</h2>
        <p>Get in touch with us for custom solutions and tailored applications.</p>
        <a href={CONTACT} className={s.button}>Contact Us <Arrow /></a>
        <svg className={s.plane} viewBox="0 0 220 140" aria-hidden="true">
          <path className={s.trail} d="M5 130c60 5 85-25 55-38s-30 30 15 22 55-30 75-52" />
          <path className={s.paper} d="M130 45 215 5l-30 80-22-25z" />
        </svg>
      </section>

      <footer className={s.footer}>
        <div className={`${s.wrap} ${s.columns}`}>
          <div>
            <Brand />
            <p>Turning ideas into powerful digital solutions.</p>
            <div className={s.socials}>
              {SOCIALS.filter(([, url]) => url).map(([n, url]) => <a key={n} href={url}>{n}</a>)}
            </div>
          </div>
          <div><strong>Explore</strong><a href="#applications">Applications</a><a href="#about">About Us</a><a href={CONTACT}>Contact</a></div>
          <div><strong>UniSoft</strong><a href={SITE}>Our Products</a><a href={SITE}>Our Services</a><a href={SITE}>Our Team</a></div>
          <div><strong>The Future is Practical.</strong><a href="#applications">Explore the ecosystem <Arrow /></a></div>
        </div>
        <div className={`${s.wrap} ${s.legal}`}>
          <span>© {new Date().getFullYear()} UniSoft Pvt. Ltd. All rights reserved.</span>
          <a href={SITE}>unisoftpvt.com <Arrow /></a>
        </div>
      </footer>
    </main>
  );
}