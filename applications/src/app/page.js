
"use client";

import { useState } from "react";
import Image from "next/image";
import styles from "./page.module.css";

const applications = [
  {
    id: "01",
    name: "E-Sheet Generator",
    category: "EDUCATION TECHNOLOGY",
    description:
      "Transform examination management with professionally designed answer sheets, custom institute branding, flexible marks allocation and high-quality PDF generation.",
    status: "Live Product",
    icon: "ES",
    features: ["Custom Templates", "PDF Generation", "Institute Branding"],
    href: "https://apps.unisoftpvt.com/esheets",
    preview: "/esheet.png",
    live: true,
    featured: true,
  },
  {
    id: "02",
    name: "Coming Next",
    category: "PRODUCTIVITY",
    description:
      "Powerful digital tools designed to simplify everyday tasks, eliminate repetitive work and improve productivity.",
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
    category: "BUSINESS SOLUTIONS",
    description:
      "Discover intelligent business solutions built to streamline operations, improve efficiency and support business growth.",
    status: "Coming Soon",
    icon: "03",
    features: ["Business Tools", "Automation"],
    href: null,
    preview: null,
    live: false,
  },
];

function ArrowIcon({ diagonal = false }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {diagonal ? (
        <path
          d="M7 17 17 7M7 7h10v10"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M5 12h14m-6-6 6 6-6 6"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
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
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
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

function BrandLogo() {
  return (
    <a href="/" className={styles.brand} aria-label="UniSoft Applications home">
      <Image
        src="/newLogo.jpeg"
        alt="UniSoft logo"
        width={54}
        height={54}
        priority
        className={styles.logoImage}
      />

      <span className={styles.brandText}>
        <strong>UNISOFT</strong>
        <small>APPLICATIONS</small>
      </span>
    </a>
  );
}

function ThemeToggle({ theme, setTheme }) {
  const dark = theme === "dark";

  return (
    <button
      type="button"
      className={styles.themeToggle}
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={`Switch to ${dark ? "light" : "dark"} mode`}
      title={`Switch to ${dark ? "light" : "dark"} mode`}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

function HeroVisual() {
  return (
    <div className={styles.heroVisual}>
      <div className={styles.visualGlow} />

      <div className={styles.visualTop}>
        <div className={styles.visualBrand}>
          <span className={styles.visualBrandIcon}>U</span>
          <div>
            <strong>UniSoft Workspace</strong>
            <small>PRODUCT ECOSYSTEM</small>
          </div>
        </div>

        <span className={styles.visualOnline}>
          <i />
          ONLINE
        </span>
      </div>

      <div className={styles.visualBody}>
        <div className={styles.visualWelcome}>
          <small>YOUR DIGITAL WORKSPACE</small>
          <h3>Everything, connected.</h3>
          <p>Tools that make work feel effortless.</p>
        </div>

        <div className={styles.visualProduct}>
          <div className={styles.productIcon}>ES</div>
          <div className={styles.productInfo}>
            <strong>E-Sheet Generator</strong>
            <small>Examination Management</small>
          </div>
          <span className={styles.productArrow}>
            <ArrowIcon diagonal />
          </span>
        </div>

        <div className={styles.visualProduct}>
          <div className={`${styles.productIcon} ${styles.productIconTwo}`}> 02
</div>
          <div className={styles.productInfo}>
            <strong>Productivity Tools</strong>
            <small>Coming to Workspace</small>
          </div>
          <span className={styles.productPending}>SOON</span>
        </div>

        <div className={styles.visualProduct}>
          <div className={`${styles.productIcon} ${styles.productIconThree}`}>03</div>
          <div className={styles.productInfo}>
            <strong>Business Solutions</strong>
            <small>Coming to Workspace</small>
          </div>
          <span className={styles.productPending}>SOON</span>
        </div>
      </div>

      <div className={styles.visualBottom}>
        <span>BUILT FOR REAL-WORLD WORK</span>
        <span className={styles.visualBottomMark}>UNISOFT®</span>
      </div>

      <div className={styles.floatingNote}>
        <span className={styles.floatingCheck}>✓</span>
        <div>
          <strong>Made to work smarter.</strong>
          <small>One ecosystem. More possibilities.</small>
        </div>
      </div>
    </div>
  );
}

function AppCard({ app }) {
  const hasPreview = Boolean(app.preview);

  return (
    <article
      className={`${styles.appCard} ${
        app.featured ? styles.featuredCard : ""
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
            <small>PRODUCT PREVIEW</small>
            <div className={styles.placeholderLines}>
              <i />
              <i />
              <i />
            </div>
          </div>
        )}

        <div className={styles.previewTop}>
          <span className={styles.previewBrand}>UNISOFT / {app.id}</span>

          <span
            className={`${styles.status} ${
              app.live ? styles.liveStatus : styles.pendingStatus
            }`}
          >
            <i />
            {app.status}
          </span>
        </div>

        {hasPreview && (
          <div className={styles.previewCaption}>
            <span>UNISOFT APPLICATIONS</span>
            <strong>E-Sheet Generator</strong>
            <small>Professional Examination Solutions</small>
          </div>
        )}

        {!hasPreview && (
          <div className={styles.previewComing}>
            <span>MORE INNOVATION</span>
            <strong>Coming soon.</strong>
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
        <span className={styles.appNumber}>PRODUCT / {app.id}</span>

        {app.live && app.href ? (
          <a
            href={app.href}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.cardLink}
          >
            Explore Product
            <ArrowIcon diagonal />
          </a>
        ) : (
          <span className={styles.comingLabel}>
            In the works <span>↗</span>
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
            <a href="#applications">Our Applications</a>
            <a href="#about">About UniSoft</a>
            <a
              href="https://unisoftpvt.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              Company Website <ArrowIcon diagonal />
            </a>
          </nav>

          <div className={styles.headerActions}>
            <ThemeToggle theme={theme} setTheme={setTheme} />

            <a href="#applications" className={styles.headerButton}>
              Explore Products
              <ArrowIcon />
            </a>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroContent}>
            <div className={styles.eyebrow}>
              <span className={styles.liveDot} />
              THE UNISOFT DIGITAL ECOSYSTEM
            </div>

            <h1>
              Technology that
              <br />
              <span>moves you forward.</span>
            </h1>

            <p className={styles.heroDescription}>
              Discover thoughtfully engineered applications that turn
              everyday challenges into smarter digital experiences.
              Built for people, businesses and the way the world works.
            </p>

            <div className={styles.heroActions}>
              <a href="#applications" className={styles.primaryButton}>
                Discover Our Products
                <ArrowIcon />
              </a>

              <a
                href="https://unisoftpvt.com"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.secondaryButton}
              >
                About UniSoft
                <ArrowIcon diagonal />
              </a>
            </div>

            <div className={styles.heroTrust}>
              <span className={styles.trustLine} />
              <span>BUILT WITH PURPOSE.</span>
              <span>DESIGNED FOR IMPACT.</span>
            </div>
          </div>

          <HeroVisual />
        </div>

        <div className={styles.heroFooter}>
          <span>01 — DIGITAL PRODUCTS</span>
          <span>INNOVATION MEETS PRACTICALITY</span>
          <span>SCROLL TO EXPLORE ↓</span>
        </div>
      </section>

      {/* APPLICATIONS */}
      <section className={styles.applications} id="applications">
        <div className={styles.sectionHeading}>
          <div>
            <span className={styles.sectionEyebrow}>
              <span /> THE PRODUCT COLLECTION
            </span>

            <h2>
              Built to make
              <br />
              <span>things happen.</span>
            </h2>
          </div>

          <div className={styles.sectionDescription}>
            <p>
              More than just software. Purpose-built digital products
              designed to solve actual problems and deliver meaningful
              experiences.
            </p>
            <span>EXPLORE THE UNISOFT ECOSYSTEM ↘</span>
          </div>
        </div>

        <div className={styles.appGrid}>
          {applications.map((app) => (
            <AppCard key={app.id} app={app} />
          ))}
        </div>

        <div className={styles.collectionFooter}>
          <span>SHOWCASING OUR DIGITAL PRODUCTS</span>
          <span>MORE PRODUCTS. MORE POSSIBILITIES.</span>
        </div>
      </section>

      {/* ABOUT / CTA */}
      <section className={styles.aboutSection} id="about">
        <div className={styles.aboutInner}>
          <div className={styles.aboutLabel}>
            <span className={styles.liveDot} />
            THE UNISOFT APPROACH
          </div>

          <div className={styles.aboutContent}>
            <h2>
              Real problems.
              <br />
              <span>Thoughtful technology.</span>
            </h2>

            <p>
              At UniSoft, we believe technology should make life easier,
              businesses smarter and everyday work more productive.
              Our applications reflect that belief.
            </p>

            <a
              href="https://unisoftpvt.com"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.aboutLink}
            >
              Discover UniSoft
              <ArrowIcon diagonal />
            </a>
          </div>

          <div className={styles.aboutDecoration}>U.</div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className={styles.footer}>
        <div className={styles.footerMain}>
          <div className={styles.footerBrand}>
            <BrandLogo />
            <p>
              Creating practical digital experiences
              <br />
              for a smarter tomorrow.
            </p>
          </div>

          <div className={styles.footerColumn}>
            <span>EXPLORE</span>
            <a href="#applications">Applications</a>
            <a href="#about">About Us</a>
          </div>

          <div className={styles.footerColumn}>
            <span>UNISOFT</span>
            <a
              href="https://unisoftpvt.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              Official Website <ArrowIcon diagonal />
            </a>
            <a href="#applications">Our Products</a>
          </div>

          <div className={styles.footerCTA}>
            <span>THE FUTURE IS PRACTICAL.</span>
            <a href="#applications">
              Explore the ecosystem <ArrowIcon />
            </a>
          </div>
        </div>

        <div className={styles.footerBottom}>
          <span>
            © {new Date().getFullYear()} UniSoft. All rights reserved.
          </span>
          <span>DESIGNED WITH PURPOSE. ENGINEERED WITH CARE.</span>
          <a href="https://unisoftpvt.com">unisoftpvt.com ↗</a>
        </div>
      </footer>
    </main>
  );
}
