import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/anybody/wdth.css";
import "@fontsource-variable/mona-sans/wdth.css";
import "@fontsource-variable/bricolage-grotesque/wght.css";
import "./globals.css";
import "./cursor.css";

export const metadata: Metadata = {
  title: "Faizan Khan, full-stack developer and UI/UX designer",
  description: "Faizan Khan turns messy data into clear interfaces.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {children}
        <noscript>
          <style>{`[data-loader]{display:none!important}.nav{transform:none!important}.name{opacity:1!important}.name-word>span{position:static!important;font-size:12vw}`}</style>
        </noscript>
      </body>
    </html>
  );
}
