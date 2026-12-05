import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { LocationProvider } from "@/components/LocationProvider";
import { PlanNavLink } from "@/components/PlanNavLink";
import { PlanProvider } from "@/components/PlanProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Harar Jugol Guide and tour",
    template: "%s | Harar Jugol Guide and tour",
  },
  description:
    "Explore heritage sites, historic gates, mosques, museums, and visitor facilities across the walled city of Harar Jugol.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#f7f9f6] text-[#14221a]">
        <LocationProvider>
          <PlanProvider>
            <header className="no-print border-b border-[#d7e2da] bg-white">
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
                <Link
                  href="/"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md px-1 text-base font-bold tracking-tight text-[#14532d] sm:text-lg"
                >
                  <span
                    aria-hidden="true"
                    className="inline-block h-3 w-3 shrink-0 rounded-full bg-[#d97706]"
                  />
                  <span>Harar Jugol Guide and tour</span>
                </Link>

                <nav aria-label="Main navigation">
                  <ul className="flex flex-wrap items-center gap-1 sm:gap-2">
                    <li>
                      <Link
                        href="/"
                        className="inline-flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea] hover:text-[#14532d]"
                      >
                        Home
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/attractions"
                        className="inline-flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea] hover:text-[#14532d]"
                      >
                        Attractions
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/nearby"
                        className="inline-flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea] hover:text-[#14532d]"
                      >
                        Nearby
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/map"
                        className="inline-flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-[#14221a] hover:bg-[#e6f2ea] hover:text-[#14532d]"
                      >
                        Map
                      </Link>
                    </li>
                    <li>
                      <PlanNavLink />
                    </li>
                  </ul>
                </nav>
              </div>
            </header>

            <main className="flex-1">{children}</main>

            <footer className="no-print border-t border-[#d7e2da] bg-white">
              <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-[#42554a]">
                <p className="font-medium text-[#14221a]">
                  Harar Jugol Guide and tour
                </p>
                <p className="mt-1">
                  Fees and opening hours may change. Please respect the rules of
                  religious and heritage sites.
                </p>
              </div>
            </footer>
          </PlanProvider>
        </LocationProvider>
      </body>
    </html>
  );
}
