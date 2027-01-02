"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell as Icon } from "lucide-react";

export function Bell({ items }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    const close = (e) => { if (e.key === "Escape" || (e.type === "pointerdown" && !box.current.contains(e.target))) setOpen(false); };
    document.addEventListener("pointerdown", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, []);
  return <div className="nx-bell" ref={box}>
    <button type="button" aria-label={`Notifications (${items.length})`} aria-expanded={open} onClick={() => setOpen(!open)}><Icon size={20} />{items.length > 0 && <b>{items.length > 99 ? "99+" : items.length}</b>}</button>
    {open && <div className="nx-drop"><header>Notifications</header>
      {items.length ? items.map((n, i) => <Link key={i} href={n.href} onClick={() => setOpen(false)}><i className={n.tone} /><span><strong>{n.title}</strong><small>{n.text}</small></span></Link>) : <p>You are all caught up.</p>}</div>}
  </div>;
}
