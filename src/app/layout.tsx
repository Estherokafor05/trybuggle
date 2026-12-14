import { LIVE_ORIGIN } from "@/lib/site-hosts";
import type { Metadata } from "next";
import { Bricolage_Grotesque, IBM_Plex_Mono, Inter } from "next/font/google";
import { AnalyticsConsent } from "@/components/AnalyticsConsent";
import { KeepSignedIn } from "@/components/KeepSignedIn";
import { ClearDeviceOnSignOut } from "@/components/ClearDeviceOnSignOut";
import { themeScript } from "@/components/theme/theme";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-bricolage",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(LIVE_ORIGIN),
  title: "Buggle Learn",
  description:
    "Clear, practical AI education for curious beginners, students, and people across every kind of work. No technical background required.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${inter.variable} ${plexMono.variable}`}
      // The theme script below may set data-theme before React starts.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        {children}
        <AnalyticsConsent />
        <KeepSignedIn />
        <ClearDeviceOnSignOut />
      </body>
    </html>
  );
}
