import { Globe, Building2, Smartphone, Bot, Workflow, Cloud } from "lucide-react";
import "./login-brand.css";

const ICONS = [Globe, Building2, Smartphone, Bot, Workflow, Cloud];

export function LoginBrand() {
  return <section className="tg-hero">
    <p className="tg-hero-motto">Beyond Technology<b>Into Possibilities!</b></p>
    <div className="tg-stage">
      {ICONS.map((Icon, i) => <span key={i} className={`tg-orb tg-orb-${i + 1}`} aria-hidden="true"><Icon size={22} /></span>)}
      <img src="/logo.jpeg" alt="UniSoft logo" />
      <h1>Unified Platform For<br /><small>All Your Business Needs..!</small></h1>
    </div>
    <div>
      <p>Manage your entire school or academy from one secure dashboard. Generate test papers, track students and staff, collect fees and publish results with less paperwork.</p>
    </div>
  </section>;
}