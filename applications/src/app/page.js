"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Manrope, Sora } from "next/font/google";
import s from "./page.module.css";

const body = Manrope({ subsets: ["latin"] });
const display = Sora({ subsets: ["latin"], variable: "--display" });
const SITE = "https://unisoftpvt.com";
const CONTACT = `${SITE}/contact`;
const FULL_VIDEO = "/unisoft-highlights.mp4";
const SOCIALS = [
  ["LinkedIn", "https://www.linkedin.com/in/roshaan-ahmad-35056b41b/"],
  ["Facebook", "https://www.facebook.com/profile.php?id=61568003026936"],
  ["Instagram", "https://www.instagram.com/unisoftpvt"],
  ["GitHub", "https://github.com/unisoftpvt"],
];

const Arrow = () => (
  <svg className={s.arrow} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h14m-6-6 6 6-6 6" />
  </svg>
);

function Brand() {
  return (
    <Link href="/" className={s.brand} aria-label="UniSoft home">
      <Image src="/newLogo.jpeg" alt="" width={44} height={44} className={s.logo} priority />
      <span><strong>Apps</strong><small>By UniSoft Pvt. Ltd.</small></span>
    </Link>
  );
}

function Laptop() {
  const video = useRef(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      video.current?.play().catch(() => {});
    }
  }, []);

  const toggle = () => {
    const v = video.current;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  return (
    <div className={s.stage}>
      <div className={s.ring} aria-hidden="true"><i /></div>
      <div className={s.laptop}>
        <div className={s.screen}>
          <video
            ref={video}
            src="/unisoft-highlights.mp4"
            poster="/unisoft-poster.jpg"
            muted
            loop
            playsInline
            preload="metadata"
            aria-label="UniSoft highlights: what we build for businesses"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
          />
          <button type="button" className={s.play} onClick={toggle} aria-label={playing ? "Pause highlights" : "Play highlights"}>
            {playing ? "❚❚" : "▶"}
          </button>
        </div>
        <div className={s.base} />
      </div>
      <span className={s.logoTile}><Image src="/newLogo.jpeg" alt="UniSoft logo" width={58} height={58} /></span>
      <span className={s.growth}><b>100+</b> projects delivered</span>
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
  { name: "Coming Next", badge: "In development", tone: "violet", Art: Gear, cta: "Stay tuned", href:"/test-generator",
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
    <main className={`${body.className} ${display.variable} ${s.page}`} data-theme={dark ? "dark" : "light"}>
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
          <h1>Beyond Technology <em>into Possibilities</em></h1>
          <p>Trusted by 30+ clients, with 100+ projects delivered. We design, build and support software your business can rely on.</p>
          <div className={s.actions}>
            <a href="#applications" className={s.button}>Explore Our Apps <Arrow /></a>
            <a href={FULL_VIDEO} target="_blank" rel="noreferrer" className={s.soft}>▶ Watch full video</a>
            <a href={FULL_VIDEO} download="unisoft-highlights.mp4" className={s.download}>↓ Download video (24 MB)</a>
          </div>
        </div>
        <Laptop />
      </section>

      <section className={`${s.wrap} ${s.apps}`} id="applications">
        <h2>Ideas, built into apps.</h2>
        <p className={s.lead}>Start with E-Sheet Generator. More tools are on the way.</p>
        <div className={s.grid}>{APPS.map((app, i) => <Card key={i} app={app} />)}</div>
      </section>

      <section className={`${s.wrap} ${s.cta}`} id="about">
        <h2>What could we build for you?</h2>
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
            <p>Beyond technology into possibilities.</p>
            <div className={s.socials}>
              {SOCIALS.filter(([, url]) => url).map(([n, url]) => <a key={n} href={url}>{n}</a>)}
            </div>
          </div>
          <div><strong>Explore</strong><a href="#applications">Applications</a><a href="#about">About Us</a><a href={CONTACT}>Contact</a></div>
          <div><strong>UniSoft</strong><a href={`${SITE}/portfolio`}>Our Portfolio</a><a href={`${SITE}/services`}>Our Services</a><a href={`${SITE}/teams`}>Our Team</a></div>
          <div><strong>Beyond Technology.</strong><a href="#applications">Explore the ecosystem <Arrow /></a></div>
        </div>
        <div className={`${s.wrap} ${s.legal}`}>
          <span>© {new Date().getFullYear()} UniSoft Pvt. Ltd. All rights reserved.</span>
          <a href={SITE}>unisoftpvt.com <Arrow /></a>
        </div>
      </footer>
    </main>
  );
}