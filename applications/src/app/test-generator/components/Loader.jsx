"use client";
import { useEffect, useState } from "react";
import "./nexus-extra.css";
import { MobileNav } from "./MobileNav";

// Shows the spinning logo while a server action, page data or database API is in progress
export function Loader() {
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const original = window.fetch;
    let pending = 0, timer;
    window.fetch = async (input, init) => {
      const headers = new Headers(init?.headers || input?.headers);
      const url = String(input?.url || input);
      const tracked = !headers.get("next-router-prefetch") && (headers.get("next-action") || headers.get("rsc") || url.includes("/api/suite/"));
      if (!tracked) return original(input, init);
      if (pending++ === 0) timer = setTimeout(() => setBusy(true), 200);
      try { return await original(input, init); }
      finally { if (--pending === 0) { clearTimeout(timer); setBusy(false); } }
    };
    return () => { window.fetch = original; clearTimeout(timer); };
  }, []);
  return <>
    <MobileNav />
    <div className="nx-powered"><span>Powered By</span><strong>UniSoft.Pvt</strong></div>
    {busy && <Spinner />}
  </>;
}

export function Spinner() {
  return <div className="nx-loading" role="status"><span><img src="/logo.jpeg" alt="" /></span><b>Loading…</b></div>;
}
