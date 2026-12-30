"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { House, FileText, CirclePlus, UserRound, Menu, X, ChevronsLeft, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const links = [
  ["/app/dashboard", "Dashboard", House],
  ["/app/invoices", "Invoices", FileText],
  ["/app/create-invoice", "Create Invoice", CirclePlus],
  ["/app/business", "Business Profile", UserRound],
];

export default function AppShell({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { signOut, user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem("sidebar_collapsed") === "true"; }
    catch { return false; }
  });
  const displayName = user?.name?.trim() || user?.email?.split("@")[0] || "User";
  const names = displayName.split(/\s+/);
  const initials = (names[0][0] + (names.length > 1 ? names.at(-1)[0] : "")).toUpperCase();
  const creating = ["/app/create-invoice", "/app/invoices/new"].includes(pathname);
  const active = creating ? "/app/create-invoice" : pathname === "/app" ? "/app/dashboard" : pathname;

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const resize = () => { if (window.innerWidth >= 1024) setMobileOpen(false); };
    const escape = e => { if (e.key === "Escape") setMobileOpen(false); };
    window.addEventListener("resize", resize);
    window.addEventListener("keydown", escape);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", escape);
    };
  }, [mobileOpen]);

  function toggle() {
    setCollapsed(!collapsed);
    try { localStorage.setItem("sidebar_collapsed", String(!collapsed)); } catch {}
  }

  function navigation(compact, mobile) {
    const labelMotion = compact
      ? "opacity-0 -translate-x-2 motion-safe:transition-[opacity,transform] motion-safe:duration-100"
      : "opacity-100 translate-x-0 motion-safe:transition-[opacity,transform] motion-safe:duration-200 motion-safe:delay-75";
    return <>
      <div className={`flex h-[76px] shrink-0 items-center overflow-hidden gap-3 border-b border-slate-100 ${mobile ? "justify-center" : "pl-4"}`}>
        <div className="flex min-w-0 items-center">
          <img src="/logo.png" alt={compact ? "PromptToInvoice" : ""} className={`shrink-0 object-contain motion-safe:transition-transform motion-safe:duration-300 ${mobile ? "h-9 w-9" : "h-12 w-12"} ${compact || mobile ? "scale-100" : "scale-75"}`}/>
          <span aria-hidden={compact} className={`shrink-0 whitespace-nowrap bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-xl font-bold tracking-tight text-transparent ${labelMotion}`}>PromptToInvoice</span>
        </div>
        {mobile && <button aria-label="Close menu" className="rounded-lg border p-1" onClick={() => setMobileOpen(false)}><X size={20}/></button>}
      </div>
      <nav className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-5">
        {links.map(([href, label, Icon]) => {
          const selected = active === href || active.startsWith(href + "/");
          return <Link key={href} href={href} title={label} aria-label={label}
            aria-current={selected ? "page" : undefined} onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 overflow-hidden whitespace-nowrap rounded-xl px-4 py-3.5 text-sm font-medium ${selected ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-50"}`}>
            <Icon className="shrink-0" size={20}/><span className={labelMotion}>{label}</span>
          </Link>;
        })}
      </nav>
      <div className="shrink-0 border-t border-slate-200 p-3">
        <button aria-label="Logout" title="Logout" onClick={async () => {
          setMobileOpen(false);
          await signOut();
          router.replace("/");
        }} className="flex w-full items-center gap-3 overflow-hidden whitespace-nowrap rounded-xl px-4 py-3 text-sm font-medium text-rose-600 hover:bg-rose-50">
          <LogOut className="shrink-0" size={20}/><span className={labelMotion}>Logout</span>
        </button>
      </div>
    </>;
  }

  return <div className="flex min-h-screen bg-slate-50 font-sans text-slate-900">
    <aside id="desktop-sidebar" className={`no-print sticky top-0 hidden h-dvh shrink-0 flex-col self-start border-r border-slate-200 bg-white lg:flex motion-safe:transition-[width] motion-safe:duration-300 motion-safe:ease-in-out ${collapsed ? "w-20" : "w-64"}`}>
      {navigation(collapsed, false)}
    </aside>
    {mobileOpen && <div className="fixed inset-0 z-50 lg:hidden">
      <button aria-label="Dismiss menu" className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)}/>
      <aside className="relative flex h-dvh w-80 max-w-[90vw] flex-col bg-white shadow-xl">{navigation(false, true)}</aside>
    </div>}
    <div className="min-w-0 flex-1" inert={mobileOpen}>
      <header className="no-print sticky top-0 z-30 flex h-[76px] items-center gap-3 border-b border-slate-200 bg-white px-4 sm:gap-5 sm:px-6 lg:px-8">
        <button aria-label="Open menu" onClick={() => setMobileOpen(true)} className="rounded-lg border p-2 lg:hidden"><Menu size={18}/></button>
        <button aria-controls="desktop-sidebar" aria-expanded={!collapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={toggle} className="hidden rounded-lg border p-2 hover:bg-slate-50 lg:block">
          <ChevronsLeft size={18} className={`motion-safe:transition-transform motion-safe:duration-300 ${collapsed ? "rotate-180" : ""}`}/>
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-bold sm:text-lg">Welcome back, <span className="text-blue-600">{names[0]}</span></h2>
          <p className="hidden text-sm text-slate-500 sm:block">Ready to create invoice</p>
        </div>
        {!creating && <Link href="/app/create-invoice" aria-label="Create Invoice" className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 p-2.5 text-sm font-semibold text-white shadow-sm sm:px-5 sm:py-3">
          <CirclePlus size={18}/><span className="hidden sm:inline">Create Invoice</span>
        </Link>}
        <Link href="/app/business" aria-label="Open business profile" title="Business Profile" className="flex items-center gap-3 sm:border-l sm:pl-5">
          <div className="hidden max-w-44 text-right md:block">
            <div className="truncate text-sm font-semibold">{displayName}</div>
            <div className="truncate text-xs text-slate-500">{user?.email}</div>
          </div>
          <span className="relative grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 font-bold text-white">
            {initials}<span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-400"/>
          </span>
        </Link>
      </header>
      <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  </div>;
}
