"use client";
import { useEffect, useState } from "react";

// null means: show sample data
export function useBank(className, subject) {
  const key = `${className}|${subject}`;
  const [result, setResult] = useState({ key: "", data: null });
  useEffect(() => {
    let live = true;
    fetch(`/api/suite/bank?class=${className}&subject=${encodeURIComponent(subject)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null)).catch(() => null)
      .then((data) => { if (live) setResult({ key, data }); });
    return () => { live = false; };
  }, [key]);
  return result.key === key ? result.data : null;
}
