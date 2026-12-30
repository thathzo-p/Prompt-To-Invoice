"use client";

import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { dashboardStyles } from '@/assets/dummyStyles';
import { useAuth } from "@/context/AuthContext";

import { EyeIcon, FileText, FileTextIcon, Clock, Wallet, Plus, UserRound, ArrowRight } from "lucide-react";
import StatusBadge from '@/components/StatusBadge';

const API_BASE_URL = 'http://localhost:4000';

/* normalize client object */
function normalizeClient(raw) {
  if (!raw) return { name: "", email: "", address: "", phone: "" };
  if (typeof raw === "string")
    return { name: raw, email: "", address: "", phone: "" };
  if (typeof raw === "object") {
    return {
      name: raw.name ?? raw.company ?? raw.client ?? "",
      email: raw.email ?? raw.emailAddress ?? "",
      address: raw.address ?? "",
      phone: raw.phone ?? raw.contact ?? "",
    };
  }
  return { name: "", email: "", address: "", phone: "" };
}

function currencyFmt(amount = 0, currency = "USD") {
  try {
    const n = Number(amount || 0);
    return new Intl.NumberFormat(
      "en-US",
      { style: "currency", currency }
    ).format(n);
  } catch {
    return `${currency} ${amount}`;
  }
}

function capitalize(s) {
  if (!s) return s;
  return String(s).charAt(0).toUpperCase() + String(s).slice(1);
}

function formatDate(dateInput) {
  if (!dateInput) return "—";
  const d = dateInput instanceof Date ? dateInput : new Date(String(dateInput));
  if (Number.isNaN(d.getTime())) return "—";
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

const Dashboard = () => {
  const router = useRouter();
  const { getToken, isSignedIn } = useAuth();

  const obtainToken = useCallback(async () => {
    if (typeof getToken !== "function") return null;
    try {
      let token = await getToken({ template: "default" }).catch(() => null);
      if (!token) {
        token = await getToken({ forceRefresh: true }).catch(() => null);
      }
      return token;
    } catch {
      return null;
    }
  }, [getToken]);

  const [storedInvoices, setStoredInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [businessProfile, setBusinessProfile] = useState(null);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const token = await obtainToken();
      const headers = { Accept: "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`${API_BASE_URL}/api/invoices`, { method: "GET", headers });

      const json = await res.json().catch(() => null);

      if (res.status === 401) {
        setError("Unauthorized. Please sign in.");
        setStoredInvoices([]);
        return;
      }

      if (!res.ok) {
        throw new Error(json?.message || `Failed (${res.status})`);
      }

      const raw = json?.data || [];

      const mapped = (Array.isArray(raw) ? raw : []).map((inv) => {
        const amountVal = Number(inv?.total ?? inv?.amount ?? 0);
        const currency = (inv?.currency || "USD").toUpperCase();

        return {
          ...inv,
          id: inv?.invoiceNumber || inv?._id || String(inv?._id || ""),
          client: normalizeClient(inv?.client),
          amount: amountVal,
          currency,
          status:
            typeof inv?.status === "string"
              ? capitalize(inv.status)
              : inv?.status || "Draft",
        };
      });

      setStoredInvoices(mapped);
    } catch (err) {
      console.error("Failed to fetch invoices:", err);
      setError(err?.message || "Failed to load invoices");
      setStoredInvoices([]);
    } finally {
      setLoading(false);
    }
  }, [obtainToken]);

  const fetchBusinessProfile = useCallback(async () => {
    try {
      const token = await obtainToken();
      if (!token) return;

      const res = await fetch(`${API_BASE_URL}/api/businessProfile/me`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (!res.ok) return;

      const json = await res.json().catch(() => null);
      if (json?.data) setBusinessProfile(json.data);
    } catch (err) {
      console.warn("Failed to fetch business profile:", err);
    }
  }, [obtainToken]);

  useEffect(() => {
    fetchInvoices();
    fetchBusinessProfile();

    function onStorage(e) {
      if (e.key === "invoices_v1") fetchInvoices();
    }

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [fetchInvoices, fetchBusinessProfile, isSignedIn]);

  const kpis = useMemo(() => {
    const totalInvoices = storedInvoices.length;
    const paidInvoices = storedInvoices.filter(inv => inv.status === "Paid");
    const totalPaid = paidInvoices.reduce((sum, inv) => sum + (inv.amount || 0), 0);
    const totalUnpaid = storedInvoices
      .filter(inv => inv.status !== "Paid")
      .reduce((sum, inv) => sum + (inv.amount || 0), 0);
    const paidCount = paidInvoices.length;
    const paidPercentage = totalInvoices > 0 ? (paidCount / totalInvoices) * 100 : 0;

    return { totalInvoices, totalPaid, totalUnpaid, paidCount, paidPercentage };
  }, [storedInvoices]);

  const recent = useMemo(() => [...storedInvoices].slice(0, 5), [storedInvoices]);

  function getClientName(inv) {
    return inv?.client?.name || "Unknown";
  }

  function getClientInitial(inv) {
    const name = getClientName(inv);
    return name ? name.charAt(0).toUpperCase() : "?";
  }

  function openInvoice(inv) {
    if (!inv?.id) return;
    router.push(`/app/invoices/${inv.id}`);
  }

  return (
    <div className="space-y-5 font-sans tabular-nums">
      <div className="text-left">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Dashboard Overview</h1>
        <p className="mt-1 text-sm text-slate-500">
          Track your invoicing performance and business insights
        </p>
      </div>

      {loading ? (
        <div className="p-6">Loading...</div>
      ) : error ? (
        <div className="p-6">
          <div className="text-red-600 mb-3">Error: {error}</div>
          <div className="flex gap-2">
            <button onClick={fetchInvoices} className="px-3 py-1 bg-blue-600 text-white rounded">Retry</button>
            {String(error).toLowerCase().includes("unauthorized") && (
              <button onClick={() => router.push("/login")} className="px-3 py-1 bg-gray-700 text-white rounded">Sign in</button>
            )}
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-3">
        {[
          ["Total Invoices", kpis.totalInvoices, FileText, "bg-indigo-50 text-indigo-600"],
          ["Total Paid", currencyFmt(kpis.totalPaid), Wallet, "bg-emerald-50 text-emerald-600"],
          ["Total Unpaid", currencyFmt(kpis.totalUnpaid), Clock, "bg-amber-50 text-amber-600"],
        ].map(([title, value, Icon, color]) => (
          <section key={title} className="flex min-w-0 items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className={"shrink-0 rounded-xl p-3 " + color}><Icon size={22}/></div>
            <div className="min-w-0">
              <h2 className="text-sm font-medium text-slate-500">{title}</h2>
              <div className="mt-1 break-words text-xl font-bold tracking-tight xl:text-2xl">{value}</div>
            </div>
          </section>
        ))}
      </div>

      <div className="grid min-w-0 gap-5">
        <div className="order-last grid gap-5 md:grid-cols-2">
          <section className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 p-5 text-white shadow-sm">
            <h3 className="mb-2 text-lg font-semibold">Quick Stats</h3>
            {[
              ["Paid Rate", kpis.paidPercentage.toFixed(1) + "%"],
              ["Avg. Invoice", currencyFmt(kpis.totalInvoices ? (kpis.totalPaid + kpis.totalUnpaid) / kpis.totalInvoices : 0)],
              ["Collection Eff.", kpis.paidPercentage.toFixed(1) + "%"],
            ].map(([label, value]) => <div key={label} className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-t border-white/15 text-sm">
              <span className="text-blue-50">{label}</span><strong>{value}</strong>
            </div>)}
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-2 text-lg font-semibold">Quick Actions</h3>
            {[
              ["Create Invoice", "/app/create-invoice", Plus],
              ["View All Invoices", "/app/invoices", FileText],
              ["Business Profile", "/app/business", UserRound],
            ].map(([label, path, Icon]) => <button key={path} onClick={() => router.push(path)}
              className="flex min-h-11 w-full items-center gap-3 border-t border-slate-100 text-sm font-medium text-slate-700 hover:text-blue-600">
              <Icon size={17} className="text-blue-600"/>{label}<ArrowRight size={16} className="ml-auto text-slate-400"/>
            </button>)}
          </section>
        </div>
        <div className="min-w-0">
          <div className={dashboardStyles.cardContainerOverflow}>
            <div className={dashboardStyles.tableHeader}>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className={dashboardStyles.tableTitle}>Recent Invoices</h3>
                  <p className={dashboardStyles.tableSubtitle}>Latest 5 invoices from your account</p>
                </div>
                <button onClick={() => router.push("/app/invoices")} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-blue-600">
                  View all
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 12h14m-7-7l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>

            <div className={dashboardStyles.tableContainer}>
              <table className="w-full text-sm max-md:block max-md:[&_tbody]:block max-md:[&_thead]:hidden max-md:[&_tr]:grid max-md:[&_tr]:grid-cols-2 max-md:[&_tr]:items-center max-md:[&_tr]:p-4 max-md:[&_td]:p-1 max-md:[&_td:nth-child(even)]:text-right max-md:[&_td:last-child]:col-span-2 max-md:[&_td]:break-words md:[&_td]:whitespace-nowrap">
                <thead>
                  <tr className={dashboardStyles.tableHead}>
                    <th className={dashboardStyles.tableHeaderCell}>Client & ID</th>
                    <th className={dashboardStyles.tableHeaderCell}>Amount</th>
                    <th className={dashboardStyles.tableHeaderCell}>Status</th>
                    <th className={dashboardStyles.tableHeaderCell}>Due Date</th>
                    <th className={dashboardStyles.tableHeaderCellRight}>Actions</th>
                  </tr>
                </thead>
                <tbody className={dashboardStyles.tableBody}>
                  {recent.map((inv) => {
                    const clientName = getClientName(inv);
                    const clientInitial = getClientInitial(inv);

                    return (
                      <tr key={inv.id} className={dashboardStyles.tableRow} onClick={() => openInvoice(inv)}>
                        <td className={dashboardStyles.tableCell}>
                          <div className='flex items-center gap-3 [&>div:last-child]:min-w-0 max-md:[&>div:first-child]:hidden'>
                            <div className={dashboardStyles.clientAvatar}>{clientInitial}</div>
                            <div>
                              <div className={dashboardStyles.clientInfo + " max-w-48 truncate"}>{clientName}</div>
                              <div className={dashboardStyles.clientSubInfo + " max-w-48 truncate"}>{inv.id}</div>
                            </div>
                          </div>
                        </td>
                        <td className={dashboardStyles.tableCell}>
                          <div className={dashboardStyles.amountCell}>{currencyFmt(inv.amount, inv.currency)}</div>
                        </td>
                        <td className={dashboardStyles.tableCell}>
                          <StatusBadge status={inv.status} size="default" showIcon={true} />
                        </td>
                        <td className={dashboardStyles.tableCell}>
                          <div className={dashboardStyles.dateCell}>{inv.dueDate ? formatDate(inv.dueDate) : "-"}</div>
                        </td>
                        <td className={dashboardStyles.tableCell}>
                          <div className='text-right'>
                            <button onClick={(e) => { e.stopPropagation(); openInvoice(inv); }} className={dashboardStyles.actionButton}>
                              <EyeIcon className='w-4 h-4 group-hover/btn:scale-110 transition-transform' />
                               View
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {/* if no invoices */}
                  {recent.length === 0 && !loading &&(
                    <tr>
                      <td colSpan={5} className={dashboardStyles.emptyState}>
                          <div className={dashboardStyles.emptyStateText}>
                         <FileTextIcon
                         className={dashboardStyles.emptyStateIcon}
                         />
                         <div className={dashboardStyles.emptyStateMessage}>
                          No invoice yet
                         </div>
                         <button onClick={()=> router.push("/app/create-invoice")}
                          className={dashboardStyles.emptyStateAction}>
                            Create your first Invoice
                         </button>
                          </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
