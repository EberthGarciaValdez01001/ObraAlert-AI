import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-ink bg-ink text-paper">
      <div className="shell grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <p className="text-xl font-extrabold uppercase tracking-tight">
            ObraAlert <span className="text-safety">AI</span>
          </p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-paper/50">
            Detectamos. Priorizamos. Actuamos.
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-paper/70">
            Gestión de incidencias de obra con agentes de IA y reglas verificables. La IA sugiere;
            el profesional de obra decide.
          </p>
        </div>

        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-paper/40">
            Navegación
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/incidencias" className="text-paper/80 hover:text-safety-light">
                Incidencias
              </Link>
            </li>
            <li>
              <Link href="/incidencias/nueva" className="text-paper/80 hover:text-safety-light">
                Reportar incidencia
              </Link>
            </li>
            <li>
              <Link href="/arquitectura" className="text-paper/80 hover:text-safety-light">
                Arquitectura y agentes
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-paper/40">
            ConstruThon 2026
          </p>
          <p className="mt-3 text-sm leading-relaxed text-paper/70">
            MVP construido para el reto de AECODE. Datos de prueba, sin información confidencial.
          </p>
          <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-paper/40">
            No usar en obra real sin validación profesional.
          </p>
        </div>
      </div>

      <div className="border-t border-paper/15">
        <div className="shell flex flex-col gap-2 py-4 font-mono text-[10px] uppercase tracking-[0.14em] text-paper/40 sm:flex-row sm:items-center sm:justify-between">
          <span>ObraAlert AI · MVP de demostración</span>
          <span>Lima, Perú · {new Date().getFullYear()}</span>
        </div>
      </div>
    </footer>
  );
}
