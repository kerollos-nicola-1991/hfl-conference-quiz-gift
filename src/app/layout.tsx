import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Health For Life Pharmaceutical | Qena Pediatrics Quiz & Raffle",
  description:
    "Interactive medical product quiz and raffle draw for doctors at the Qena Pediatrics Conference — Health For Life Pharmaceutical.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${jakarta.className} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
