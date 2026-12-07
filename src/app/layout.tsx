import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BriefReady — Zero-Assumption Scope Guard",
  description:
    "Turn vague project requests into clear, editable briefs with confirmed requirements, missing details, and client-ready questions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body className="min-h-full flex flex-col font-sans bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
