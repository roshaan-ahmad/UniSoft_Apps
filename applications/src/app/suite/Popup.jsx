"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function Popup({ label, title, defaultOpen = false, closeHref, tone = "su-primary", children }) {
  const [open, setOpen] = useState(defaultOpen);
  const ref = useRef(null);
  const router = useRouter();
  useEffect(() => { if (open && !ref.current.open) ref.current.showModal(); }, [open]);
  const close = () => { setOpen(false); if (closeHref) router.push(closeHref); };
  return <>{label && <button type="button" className={tone} onClick={() => setOpen(true)}>{label}</button>}
    {open && <dialog ref={ref} className="tg-modal" onClose={close}><header><h3>{title}</h3><button type="button" aria-label="Close" onClick={close}>✕</button></header>{children}</dialog>}</>;
}
