"use client";
import { useState } from "react";

export function CopyButton({ value }) {
  const [done, setDone] = useState(false);
  return <button type="button" className="su-btn" onClick={() => navigator.clipboard.writeText(value.replace(/[ -]/g, "")).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); })}>{done ? "Copied ✓" : "Copy"}</button>;
}
