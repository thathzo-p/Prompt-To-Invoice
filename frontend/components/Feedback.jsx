"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { CheckCircle2, AlertCircle, AlertTriangle, X, Trash2, Sparkles } from "lucide-react";

const Feedback = createContext(null);
export const useFeedback = () => useContext(Feedback);
const tones = {
  success: [CheckCircle2, "bg-emerald-50 text-emerald-600", "bg-emerald-500"],
  error: [AlertCircle, "bg-rose-50 text-rose-600", "bg-rose-500"],
  warning: [AlertTriangle, "bg-amber-50 text-amber-700", "bg-amber-500"],
};

function Notice({ notice, dismiss }) {
  const [Icon, tone, bar] = tones[notice.kind];
  const panel = useRef(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!paused && notice.kind === "success") {
      const timer = setTimeout(dismiss, 4800);
      return () => clearTimeout(timer);
    }
  }, [notice, paused, dismiss]);
  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      panel.current.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "translateY(0)" }], {duration: 200, easing: "ease-out"});
  }, [notice]);
  return (
    <div ref={panel} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      className="no-print fixed bottom-5 left-4 right-4 z-[90] flex items-center gap-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 pl-5 font-sans shadow-[0_12px_44px_rgba(15,23,42,0.16)] sm:bottom-7 sm:left-auto sm:right-7 sm:w-96">
      <span className={"absolute inset-y-0 left-0 w-1 " + bar}/>
      <span className={"grid h-11 w-11 shrink-0 place-items-center rounded-xl " + tone}><Icon size={23}/></span>
      <div className="min-w-0 flex-1" role={notice.kind === "success" ? "status" : "alert"}>
        <p className="text-sm font-semibold text-slate-900">{notice.title}</p>
        <p className="mt-1 break-words text-[13px] leading-5 text-slate-600">{notice.message}</p>
      </div>
      <button aria-label="Dismiss notification" onClick={dismiss} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={17}/></button>
    </div>
  );
}

function Confirmation({ request, finish }) {
  const dialog = useRef(null);
  const Icon = request.danger ? Trash2 : Sparkles;
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog ref={dialog} aria-labelledby="confirm-title" aria-describedby="confirm-description"
      onCancel={event => { event.preventDefault(); finish(false); }}
      onClick={event => { if (event.target === event.currentTarget) finish(false); }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-white p-0 font-sans shadow-2xl backdrop:bg-slate-950/35 backdrop:backdrop-blur-sm">
      <div className="p-6">
        <div className={"mb-4 inline-flex rounded-2xl p-3 " + (request.danger ? "bg-rose-50 text-rose-600" : "bg-indigo-50 text-indigo-600")}><Icon size={24}/></div>
        <h2 id="confirm-title" className="text-xl font-bold text-slate-900">{request.title}</h2>
        <p id="confirm-description" className="mt-2 break-words text-sm leading-6 text-slate-600">{request.message}</p>
        <div className="mt-6 flex justify-end gap-3 text-sm font-semibold">
          <button onClick={() => finish(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-slate-700 hover:bg-slate-50">Cancel</button>
          <button onClick={() => finish(true)} className={"rounded-xl px-4 py-2.5 text-white shadow-sm " + (request.danger ? "bg-rose-600 hover:bg-rose-700" : "bg-indigo-600 hover:bg-indigo-700")}>{request.action}</button>
        </div>
      </div>
    </dialog>
  );
}

export default function FeedbackProvider({ children }) {
  const [notice, setNotice] = useState(null);
  const [request, setRequest] = useState(null);
  function notify(title, message, kind = "success") {
    setNotice({ title, message, kind });
  }
  function ask(options) {
    return new Promise(resolve => setRequest({ ...options, resolve }));
  }
  function finish(approved) {
    setRequest(null);
    request.resolve(approved);
  }
  return <Feedback.Provider value={{ notify, ask }}>
    {children}
    {notice && <Notice notice={notice} dismiss={() => setNotice(null)}/>}
    {request && <Confirmation request={request} finish={finish}/>}
  </Feedback.Provider>;
}
