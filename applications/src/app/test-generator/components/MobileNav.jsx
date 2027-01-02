"use client";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import "./mobile.css";

// Phone top bar with a slide-in menu, and column labels so tables can become cards
export function MobileNav() {
  const [open, setOpen] = useState(false);
  useEffect(() => { document.body.classList.toggle("nx-menu", open); return () => document.body.classList.remove("nx-menu"); }, [open]);
  useEffect(() => {
    const click = (e) => { if (e.target.closest(".tg-portal-nav a, .tg-portal-nav > button:not(.tg-collapse), .tg-portal-nav form button")) setOpen(false); };
    const key = (e) => { if (e.key === "Escape") setOpen(false); };
    const label = () => document.querySelectorAll(".su-card table").forEach((table) => {
      const heads = [...table.querySelectorAll("thead th")].map((th) => th.textContent.trim());
      table.querySelectorAll("tbody tr").forEach((row) => [...row.children].forEach((cell, i) => { if (cell.dataset.label !== (heads[i] || "")) cell.dataset.label = heads[i] || ""; }));
    });
    label();
    const watch = new MutationObserver(label);
    watch.observe(document.body, { childList: true, subtree: true });
    document.addEventListener("click", click); document.addEventListener("keydown", key);
    return () => { watch.disconnect(); document.removeEventListener("click", click); document.removeEventListener("keydown", key); };
  }, []);
  return <>
    <div className="nx-top"><button type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={22} /> : <Menu size={22} />}</button><b>N.E.X.U.S</b></div>
    {open && <div className="nx-shade" onClick={() => setOpen(false)} />}
  </>;
}
