import type { Metadata } from "next";
import { Providers } from "@/components/Providers";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { RoleGate } from "@/components/RoleGate";
import "./globals.css";

export const metadata: Metadata = {
  title: "ProjectVoting DApp — 2025",
  description: "Децентрализованное голосование за лучшие студенческие проекты",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" data-theme="dark" suppressHydrationWarning>
      <body>
        <Providers>
          <div className="flex flex-col min-h-screen bg-base-300">
            <Header />
            <main className="flex-1 container mx-auto max-w-3xl px-4 py-8">
              <RoleGate>
                {children}
              </RoleGate>
            </main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
}
