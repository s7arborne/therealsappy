import type { Metadata } from "next";
import localFont from "next/font/local";
import { ThemeProvider } from "next-themes";
import { siteUrl } from "@/lib/site";
import "./globals.css";

// The fonts live in the repo, so a build never has to wait for Google Fonts.
const hanken = localFont({
  src: "../assets/fonts/HankenGrotesk-latin.woff2",
  variable: "--font-hanken",
  weight: "400 700",
  display: "swap",
});

// Accented letters such as ł and ő. Only fetched when a page has one.
const hankenExt = localFont({
  src: "../assets/fonts/HankenGrotesk-latin-ext.woff2",
  variable: "--font-hanken-ext",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+100-2BA, U+2BD-2C5, U+2C7-2CC, U+2CE-2D7, U+2DD-2FF, U+304, U+308, U+329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF" }],
});

const caveat = localFont({
  src: "../assets/fonts/Caveat-latin.woff2",
  variable: "--font-caveat",
  weight: "600",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Sappy", template: "%s · s7arborne" },
  description: "Kept you waiting huh?",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${hanken.variable} ${hankenExt.variable} ${caveat.variable}`}
        style={{ fontFamily: "var(--font-hanken-ext), var(--font-hanken, var(--sans))" }}
      >
        <ThemeProvider
          attribute="data-theme"
          defaultTheme="system"
          enableSystem
          themes={["light", "dark"]}
          disableTransitionOnChange={false}
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
