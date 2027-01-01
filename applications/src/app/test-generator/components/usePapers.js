"use client";
import { useEffect, useState } from "react";
import { useStored } from "./PaperTools";
import { SUBJECTS } from "../question-patterns";

// Database login on a verified school: MongoDB. Everyone else: sample papers in this browser.
export function usePapers() {
  const [local, saveLocal] = useStored("tg-papers");
  const [remote, setRemote] = useState(undefined);
  const load = () => fetch("/api/suite/papers", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null).then(setRemote);
  useEffect(() => { load(); window.addEventListener("papers-changed", load); return () => window.removeEventListener("papers-changed", load); }, []);
  if (remote === undefined) return [local, () => false, null];
  if (!remote) return [local, saveLocal, null];
  const user = { ...remote.user, subjects: remote.user.subjects.length ? remote.user.subjects : SUBJECTS };

  function save(next) {
    const before = new Map(remote.papers.map((p) => [p.id, p]));
    const ids = new Set(next.map((p) => p.id));
    const removed = remote.papers.filter((p) => !ids.has(p.id));
    const changed = next.filter((p) => (before.has(p.id) ? JSON.stringify(before.get(p.id)) !== JSON.stringify(p) : p.ownerId === user.id));
    // A delete removes exactly one paper and changes nothing else; refuse anything bigger
    if (removed.length && (removed.length > 1 || next.length !== remote.papers.length - 1)) return false;
    setRemote({ ...remote, papers: next.filter((p) => before.has(p.id) || p.ownerId === user.id) });
    Promise.all([
      ...changed.map((p) => fetch("/api/suite/papers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) })),
      ...removed.map((p) => fetch(`/api/suite/papers?id=${p.id}`, { method: "DELETE" })),
    ]).then((all) => { if (all.some((r) => !r.ok)) window.alert("The database did not accept the change. Check your plan."); window.dispatchEvent(new Event("papers-changed")); });
    return true;
  }
  return [remote.papers, save, user];
}
