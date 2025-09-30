// app/layout.tsx
import "./globals.css";
import type { Metadata } from "next";
import { ReactNode } from "react";
import ThemeToggle from "@/components/ThemeToggle";

export const metadata: Metadata = {
  title: "Scenic Seat Finder",
  description: "Interactive 3D Globe with city and sun visualization",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="h-screen w-screen overflow-hidden" style={{ background: "var(--background)", color: "var(--foreground)" }}>
        {/* Flex container ensures center placement + theme toggle slot */}
        <main className="relative flex items-center justify-center h-full w-full">
          {/* Theme toggle in top-right corner */}
          <div className="absolute top-4 right-10 z-50">
            <ThemeToggle />
          </div>
          {children}
        </main>
      </body>
    </html>
  );
}
