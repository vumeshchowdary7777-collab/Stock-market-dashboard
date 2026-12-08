import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MarketPulse — Real-Time Stock Market & Portfolio Dashboard",
  description:
    "Institutional FinTech stock market terminal, interactive OHLCV charting, virtual paper-trading desk, and portfolio analytics across Indian (NSE/BSE) and US (NASDAQ/NYSE) equities.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col bg-[#f4f7fb] text-slate-900">
        {children}
      </body>
    </html>
  );
}
