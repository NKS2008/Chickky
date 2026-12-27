import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chickky | Family Poultry Expenses",
  description: "Private family poultry farm expense tracker",
  manifest: "/manifest.json",
  themeColor: "#fff4c7"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
