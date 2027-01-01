"use client";
import { CalendarDays, Clock, Copy, Eye, Pin, Share2, Trash2, Trophy, UserRound } from "lucide-react";
import { SubjectIcon } from "./PaperTools";
import "./paper-card.css";

export function PaperCard({ paper, isStudent, confirming, onView, onEdit, onShare, onKeep, onDelete }) {
  const c = paper.config;
  const days = Math.max(1, Math.ceil(7 - (Date.now() - (paper.savedAt || Date.now())) / 864e5));
  return <article className="pc">
    <div className="pc-top">
      <span className="pc-icon"><SubjectIcon subject={c.subject} size={22} /></span>
      <div><strong>{c.subject}</strong><small>{c.schoolName}</small></div>
      {!isStudent && <span className={`pc-tag ${paper.published ? "green" : ""}`}>{paper.published ? "Shared" : "Private"}</span>}
    </div>
    <div className="pc-body">
      <h3>{c.title}{c.version ? ` (Set ${c.version})` : ""}</h3>
      <div className="pc-tags">
        <span className="pc-tag brand">Class {c.className}</span>
        <span className="pc-tag"><Trophy size={13} />{c.totalMarks} marks</span>
        <span className="pc-tag"><Clock size={13} />{c.duration} min</span>
      </div>
      <div className="pc-tags">
        <span className="pc-tag"><UserRound size={13} />{paper.ownerName || "Unknown"}</span>
        <span className="pc-tag"><CalendarDays size={13} />{paper.savedOn}</span>
        <span className={`pc-tag ${paper.keep ? "green" : days <= 2 ? "red" : "amber"}`}>{paper.keep ? "Term exam, kept" : `Deletes in ${days} day${days === 1 ? "" : "s"}`}</span>
      </div>
    </div>
    <div className="pc-actions">
      <button type="button" className="pc-view" onClick={onView}><Eye size={16} />View paper</button>
      {!isStudent && <>
        <button type="button" onClick={onEdit}><Copy size={16} />Edit copy</button>
        <button type="button" aria-pressed={Boolean(paper.published)} onClick={onShare}><Share2 size={16} />{paper.published ? "Unshare" : "Share"}</button>
        <button type="button" aria-pressed={Boolean(paper.keep)} onClick={onKeep}><Pin size={16} />{paper.keep ? "Unkeep" : "Keep"}</button>
        <button type="button" className="pc-delete" onClick={onDelete}><Trash2 size={16} />{confirming ? "Confirm?" : "Delete"}</button>
      </>}
    </div>
  </article>;
}
