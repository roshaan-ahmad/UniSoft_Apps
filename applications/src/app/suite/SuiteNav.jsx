"use client";
import Link from "next/link";
import { LayoutDashboard, GraduationCap, FileText, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { ThemePicker, useStored } from "../test-generator/components/PaperTools";
import { logout } from "./actions";

const LINKS = [["/suite/dashboard", "Dashboard", LayoutDashboard], ["/suite/students", "Students", GraduationCap], ["/test-generator", "Test Generator", FileText]];

export function SuiteNav({ active }) {
  const [state, save] = useStored("tg-nav");
  const min = state[0] === "min";
  return <nav className={`tg-portal-nav ${min ? "tg-nav-min" : ""}`} aria-label="Main">
    <b className="tg-logo"><img src="/logo.jpeg" alt="" /><span className="tg-nav-text">School Suite</span></b>
    <button type="button" className="tg-collapse" aria-label={min ? "Expand menu" : "Collapse menu"} onClick={() => save([min ? "" : "min"])}>{min ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button>
    {LINKS.map(([href, label, Icon]) => <Link key={href} href={href} title={label} aria-current={active === label ? "page" : undefined}><Icon size={18} /><span className="tg-nav-text">{label}</span></Link>)}
    <span className="tg-me" />
    <ThemePicker />
    <form action={logout}><button title="Log out"><LogOut size={18} /><span className="tg-nav-text">Log out</span></button></form>
  </nav>;
}
