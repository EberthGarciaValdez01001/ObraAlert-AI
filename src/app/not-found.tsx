import Link from "next/link";
import { ArrowRight, Compass } from "@/components/icons";

export default function NotFound() {
  return (
    <section className="shell flex min-h-[60vh] flex-col items-start justify-center py-16">
      <p className="label">Error 404 · Fuera de plano</p>
      <h1 className="mt-4 text-5xl font-black uppercase leading-[0.95] tracking-[-0.02em] sm:text-7xl">
        Esta página
        <br />
        no está en obra<span className="text-safety">.</span>
      </h1>
      <p className="mt-5 max-w-md text-[15px] leading-relaxed text-ink-soft">
        El enlace no existe o la incidencia fue eliminada. Vuelve al panel para ver la cola de
        atención.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link href="/" className="btn btn-primary">
          Ir al panel
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <Link href="/incidencias" className="btn btn-ghost">
          Ver incidencias
        </Link>
      </div>
      <Compass className="mt-12 h-10 w-10 text-line" />
    </section>
  );
}
