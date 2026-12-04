import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
export const metadata: Metadata = {
  title: "Закупки — SellCenter",
  description:
    "Планирование закупок, комплектация партий и расчёт себестоимости в SellCenter.",
};
export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#101112",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru" className={`${GeistSans.variable} bg-background font-sans`}>
      <body>{children}</body>
    </html>
  );
}
