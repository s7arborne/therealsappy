"use client";
import dynamic from "next/dynamic";

/** The editor only works in a browser, and only this page needs its code. */
export const WriterLoader = dynamic(() => import("./Writer").then(m => m.Writer), {
  ssr: false, loading: () => <div className="writer"><p className="admin-note" role="status">Opening the editor…</p></div>,
});
