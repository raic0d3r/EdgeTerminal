import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EdgeTerminal — market analysis",
  description:
    "cTrader market analysis terminal with a weighted signal engine, admin controls and per-user feature access.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Apply the saved light or dark theme before the first paint. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('et-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;}catch(e){}`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
