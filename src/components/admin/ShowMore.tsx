"use client";
import { useState } from "react";

/** The first few of a long list, and a button for the next few, instead of a scrolling box. */
export function useShowMore<T>(list: T[], step: number): [T[], React.ReactNode] {
  const [count, setCount] = useState(step);
  const left = list.length - count;
  return [list.slice(0, count), left > 0
    ? <button type="button" className="admin-more" onClick={() => setCount(c => c + step)}>Show {Math.min(step, left)} more <small>of {left}</small></button>
    : null];
}
