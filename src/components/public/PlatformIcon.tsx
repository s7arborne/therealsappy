/** Line icons for social platforms, which lucide-react no longer ships. */
export function PlatformIcon({ platform }: { platform: string }) {
  const s = { width: 18, height: 18, stroke: "currentColor", strokeWidth: 1.7, fill: "none" as const, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (platform) {
    case "email": return <svg viewBox="0 0 24 24" {...s}><path d="M4 6h16v12H4z"/><path d="M4 7l8 6 8-6"/></svg>;
    case "twitter": return <svg viewBox="0 0 24 24" {...s}><path d="M4 3h4l5 7 5-7h2l-6 8 7 10h-4l-5-7-6 7H3l7-8z" fill="currentColor" stroke="none"/></svg>;
    case "instagram": return <svg viewBox="0 0 24 24" {...s}><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r=".8" fill="currentColor"/></svg>;
    case "linkedin": return <svg viewBox="0 0 24 24" {...s}><rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 10v6M8 7v.01M12 16v-3.5a2 2 0 0 1 4 0V16"/></svg>;
    case "github": return <svg viewBox="0 0 24 24" {...s}><path d="M9 19c-4 1.5-4-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6 0C6.1 3.3 5 3.6 5 3.6a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 3.5 10c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/></svg>;
    case "letterboxd": return <svg viewBox="0 0 24 24" {...s}><circle cx="7" cy="12" r="3.2"/><circle cx="12" cy="12" r="3.2"/><circle cx="17" cy="12" r="3.2"/></svg>;
    case "steam": return <svg viewBox="0 0 24 24" {...s}><circle cx="12" cy="12" r="9"/><circle cx="15" cy="9.5" r="2.6"/><circle cx="9" cy="15.5" r="1.8"/><path d="M3.4 13.2l4 1.7M10.5 14.4l2.6-2.9"/></svg>;
    case "spotify": return <svg viewBox="0 0 24 24" {...s}><circle cx="12" cy="12" r="9"/><path d="M7.5 9.6c3.2-.9 6.600-.6 9.300 1M8 12.700c2.700-.7 5.400-.4 7.700.9M8.500 15.600c2.100-.5 4.200-.3 6 .8"/></svg>;
    case "twitch": return <svg viewBox="0 0 24 24" {...s}><path d="M5 3.500h15v10l-4 4h-4l-3 3v-3H5z"/><path d="M11 8v4M15.500 8v4"/></svg>;
    default: return <svg viewBox="0 0 24 24" {...s}><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>;
  }
}
