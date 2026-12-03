"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PlusIcon } from "@/components/icons";

const NAV = [
  { href: "/", label: "Panel" },
  { href: "/incidencias", label: "Incidencias" },
  { href: "/arquitectura", label: "Arquitectura" },
];

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40">
      <div className="h-1.5 bg-ink hazard text-safety" aria-hidden />
      <div className="border-b border-line bg-paper/95 backdrop-blur-sm">
        <div className="shell flex h-16 items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-6">
            <Link href="/" className="group flex shrink-0 items-center gap-2.5">
              <span className="relative grid h-9 w-9 place-items-center overflow-hidden bg-ink text-paper">
                <span className="absolute inset-x-0 top-0 h-1 bg-safety" aria-hidden />
                <span className="text-[13px] font-black tracking-tight">OA</span>
              </span>
              <span className="leading-none">
                <span className="block text-[17px] font-extrabold uppercase leading-none tracking-tight">
                  ObraAlert <span className="text-safety">AI</span>
                </span>
                <span className="mt-1 block font-mono text-[9px] uppercase tracking-[0.2em] text-steel">
                  Incidencias de obra
                </span>
              </span>
            </Link>

            <nav className="hidden items-center gap-1 md:flex" aria-label="Navegación principal">
              {NAV.map((item) => {
                const active =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`border-b-2 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                      active
                        ? "border-safety text-ink"
                        : "border-transparent text-steel hover:border-line hover:text-ink"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden items-center gap-1.5 border border-line px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-steel lg:inline-flex">
              <span className="h-1.5 w-1.5 bg-low" aria-hidden />
              Datos de prueba
            </span>
            <Link href="/incidencias/nueva" className="btn btn-primary">
              <PlusIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reportar incidencia</span>
              <span className="sm:hidden">Reportar</span>
            </Link>
          </div>
        </div>

        <nav
          className="shell flex items-center gap-1 overflow-x-auto border-t border-line/70 pb-2 pt-2 md:hidden"
          aria-label="Navegación móvil"
        >
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] ${
                  active ? "border-ink bg-ink text-paper" : "border-line text-steel"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
