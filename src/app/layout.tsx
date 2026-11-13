import type { Metadata } from "next";
import "./globals.css";

import { MockModeBanner } from "@/components/ui/MockModeBanner";

// Offline-first system font stack with typography metrics smoothing
// display: "swap", subsets: ["latin"]
export const metadata: Metadata = {
  title: "ExaPrep",
  description: "Platform ujian minimalis berkinerja tinggi",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <MockModeBanner />
        {children}
      </body>
    </html>
  );
}
