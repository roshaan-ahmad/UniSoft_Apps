
"use client";

import { useState } from "react";
import Image from "next/image";
import styles from "./page.module.css";

const applications = [
  {
    id: "01",
    name: "E-Sheet Generator",
    category: "Education Technology",
    description:
      "Create professional examination answer sheets with customizable templates, institute branding, marks allocation and PDF generation.",
    status: "Available Now",
    icon: "ES",
    features: [
      "Custom Templates",
      "PDF Generation",
      "Institute Branding",
    ],
    href: "https://apps.unisoftpvt.com/esheets",
    preview: "/esheet.png",
    live: true,
  },
  {
    id: "02",
    name: "Coming Next",
    category: "Productivity",
    description:
      "A new application is in development to make everyday workflows simpler and more efficient.",
    status: "In Development",
    icon: "02",
    features: ["Smart Workflows", "Digital Tools"],
    href: null,
    preview: null,
    live: false,
  },
  {
    id: "03",
    name: "Coming Next",
    category: "Business Solutions",
    description:
      "Explore upcoming digital solutions designed to support modern business operations.",
    status: "Coming Soon",
    icon: "03",
    features: ["Business Tools", "Automation"],
    href: null,
    preview: null,
    live: false,
  },
];

function BrandLogo() {
  return (
    <a href="/" className={styles.brand} aria-label="UniSoft home">
      <Image
        src="/newLogo.jpeg"
        alt="UniSoft"
        width={58}
        height={58}
        priority
        className={styles.logoImage}
      />

      <span className={styles.brandText}>
        <strong>APPLICATIONS</strong>
        <small>BY UNISOFT</small>
      </span>
    </a>
  );
}

function ArrowIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5 12h14m-6-6 6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
      <path
        d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ThemeToggle({ theme, setTheme }) {
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      className={styles.themeToggle}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      title={`Switch to ${isDark ? "light" : "dark"} mode`}
    >
      {isDark ? <SunIcon /> : <MoonIcon />}
      <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
    </button>
  );
}

function AppCard({ app }) {
  const hasPreview =
    typeof app.preview === "string" && app.preview.trim().length > 0;

  return (
    <article
      className={`${styles.appCard} ${
        app.live ? styles.featuredCard : ""
      }`}
    >
      <div
  className={`${styles.previewArea} ${
    hasPreview ? styles.esheetPreview : styles.placeholderArea
  }`}
  style={
    hasPreview
      ? { backgroundImage: `url("${app.preview}")` }
      : undefined
  }
>
  {!hasPreview && (
    <div className={styles.placeholderPreview}>
      <span>{app.icon}</span>
      <small>PREVIEW COMING SOON</small>
    </div>
  )}

  <span
    className={`${styles.status} ${
      app.live ? styles.liveStatus : styles.pendingStatus
    }`}
  >
    <span className={styles.statusDot} />
    {app.status}
  </span>

  {hasPreview && (
    <div className={styles.previewCaption}>
      <span>UNISOFT</span>
      <strong>E-Sheet Generator</strong>
      <small>Professional Examination Solutions</small>
    </div>
  )}
</div>

      <div className={styles.cardContent}>
        <span className={styles.category}>{app.category}</span>

        <h3>{app.name}</h3>

        <p>{app.description}</p>

        <div className={styles.featureList}>
          {app.features.map((feature) => (
            <span key={feature}>{feature}</span>
          ))}
        </div>
      </div>

      <div className={styles.cardBottom}>
        <span className={styles.appNumber}>APP / {app.id}</span>

        {app.live && app.href ? (
          <a
            href={app.href}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.comingLabel}
          >
            Open Application
            <ArrowIcon />
          </a>
        ) : (
          <span className={styles.comingLabel}>
            Coming Soon
          </span>
        )}
      </div>
    </article>
  );
}

export default function Home() {
  const [theme, setTheme] = useState("dark");

  return (
    <main className={styles.page} data-theme={theme}>
      {/* HEADER */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <BrandLogo />

          <nav className={styles.navigation}>
            <a href="#applications">Applications</a>
            <a
              href="https://unisoftpvt.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              Company Website
            </a>
          </nav>

          <div className={styles.headerActions}>
            <ThemeToggle theme={theme} setTheme={setTheme} />

            <a
              className={styles.headerButton}
              href="#applications"
            >
              Explore Apps
              <ArrowIcon />
            </a>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <div className={styles.eyebrow}>
            <span className={styles.liveDot} />
            UNISOFT APPLICATIONS
          </div>

          <h1>
            Digital solutions.
            <br />
            <span>Made practical.</span>
          </h1>

          <p className={styles.heroDescription}>
            Explore UniSoft applications built to solve real-world
            challenges. Practical digital tools, thoughtful features
            and reliable experiences — all in one place.
          </p>

          <div className={styles.heroActions}>
            <a href="#applications" className={styles.primaryButton}>
              Explore Applications
              <ArrowIcon />
            </a>
          </div>
        </div>
      </section>

      {/* APPLICATIONS */}
      <section className={styles.applications} id="applications">
        <div className={styles.sectionHeading}>
          <div>
            <span className={styles.sectionEyebrow}>
              OUR DIGITAL PRODUCTS
            </span>

            <h2>Explore our applications.</h2>
          </div>

          <p>
            Discover tools designed to make work simpler,
            smarter and more efficient.
          </p>
        </div>

        <div className={styles.appGrid}>
          {applications.map((app) => (
            <AppCard key={app.id} app={app} />
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer className={styles.footer}>
        <BrandLogo />

        <span>
          © {new Date().getFullYear()} UniSoft. All rights reserved.
        </span>

        <a
          href="https://unisoftpvt.com"
          target="_blank"
          rel="noopener noreferrer"
        >
          unisoftpvt.com
          <ArrowIcon />
        </a>
      </footer>
    </main>
  );
}
