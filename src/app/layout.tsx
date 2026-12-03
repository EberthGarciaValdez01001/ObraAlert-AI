import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: {
    default: "ObraAlert AI · Incidencias de obra con IA",
    template: "%s · ObraAlert AI",
  },
  description:
    "Reporta, analiza y prioriza incidencias de construcción con agentes de IA y reglas verificables. Detectamos. Priorizamos. Actuamos.",
  applicationName: "ObraAlert AI",
};

export const viewport: Viewport = {
  themeColor: "#15171A",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-scroll-behavior="smooth">
      <body className="flex min-h-screen flex-col antialiased">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
