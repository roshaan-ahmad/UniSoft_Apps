"use client";
import Link from "next/link";
import {
  LayoutDashboard,
  GraduationCap,
  FileText,
  CalendarCheck,
  Wallet,
  UsersRound,
  Receipt,
  TrendingUp,
  Megaphone,
  CalendarDays,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import {
  ThemePicker,
  useStored,
} from "../test-generator/components/PaperTools";
import { logout } from "./actions";

const ALL = ["superadmin", "admin", "accountant", "teacher"],
  MONEY = ["superadmin", "admin", "accountant"];
const LINKS = [
  ["/suite/dashboard", "Dashboard", LayoutDashboard, ALL],
  ["/suite/students", "Students", GraduationCap, ALL],
  ["/suite/attendance", "Attendance", CalendarCheck, ALL],
  ["/suite/fees", "Fees", Wallet, MONEY],
  ["/suite/records/staff", "Staff", UsersRound, MONEY],
  ["/suite/records/expenses", "Expenses", Receipt, MONEY],
  ["/suite/records/income", "Income", TrendingUp, MONEY],
  ["/suite/records/notices", "Notices", Megaphone, ALL],
  ["/suite/records/events", "Events", CalendarDays, ALL],
  ["/suite/billing", "Billing", Wallet, ["admin"]],
  ["/suite/admin", "Schools", UsersRound, ["superadmin"]],
  ["/test-generator", "Test Generator", FileText, ALL],
  ["/suite/manage", "Manage", UsersRound, ["admin"]],
  ["/suite/profile", "Profile", UsersRound, ["superadmin", "admin", "accountant", "teacher"]],
  ["/suite/approvals", "Approvals", CalendarCheck, ["superadmin", "admin"]],
];

export function SuiteNav({ active, role }) {
  const [state, save] = useStored("tg-nav");
  const min = state[0] === "min";
  return (
    <nav
      className={`tg-portal-nav ${min ? "tg-nav-min" : ""}`}
      aria-label="Main"
    >
      <b className="tg-logo">
        <img src="/logo.jpeg" alt="" />
        <span className="tg-nav-text">
          <header
              className="tg-brand-title nav-nexus"
              style={{ color: "#dbe4f5" }}
            >
              <h2 aria-label="NEXUS" style={{ color: "#dbe4f5" }}>
                N<i>.</i>E<i>.</i>X<i>.</i>U<i>.</i>S
              </h2>
              <p style={{ color: "#dbe4f5" }}>
                <b id="symbols">N</b>etwork for &nbsp; 
                <b id="symbols">E</b>ducation, 
                e<b id="symbols">X</b>ams &amp; &nbsp;
                <b id="symbols">U</b>nified,  &nbsp;
                <b id="symbols">S</b>ervices
              </p>
            </header>
        </span>
      </b>
      <button
        type="button"
        className="tg-collapse"
        aria-label={min ? "Expand menu" : "Collapse menu"}
        onClick={() => save([min ? "" : "min"])}
      >
        {min ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        <span className="tg-nav-text">Collapse</span>
      </button>
      {LINKS.filter((l) => !role || l[3].includes(role)).map(
        ([href, label, Icon]) => (
          <Link
            key={href}
            href={href}
            title={label}
            aria-current={active === label ? "page" : undefined}
          >
            <Icon size={18} />
            <span className="tg-nav-text">{label}</span>
          </Link>
        ),
      )}
      <span className="tg-me" />
      <ThemePicker />
      <form action={logout}>
        <button title="Log out">
          <LogOut size={18} />
          <span className="tg-nav-text">Log out</span>
        </button>
      </form>
    </nav>
  );
}
