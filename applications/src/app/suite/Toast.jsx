"use client";
import { useEffect, useState } from "react";

export function Toast({ message, error }) {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete("ok"); url.searchParams.delete("error");
    window.history.replaceState(null, "", url);
    const timer = setTimeout(() => setShow(false), 3000);
    return () => clearTimeout(timer);
  }, []);
  return show ? <div className={`su-toast ${error ? "bad" : ""}`} role={error ? "alert" : "status"}>{message}</div> : null;
}
