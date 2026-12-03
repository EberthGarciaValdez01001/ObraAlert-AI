"use client";

import Link from "next/link";
import { AlertTriangle } from "@/components/icons";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="shell flex min-h-[60vh] flex-col items-start justify-center py-16">
      <p className="label text-critical">Fallo en obra</p>
      <h1 className="mt-4 text-4xl font-black uppercase leading-[0.95] tracking-[-0.02em] sm:text-6xl">
        Algo se detuvo<span className="text-safety">.</span>
      </h1>
      <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-ink-soft">
        No se pudo completar esta pantalla. Tus datos siguen guardados. Reintenta la operación o
        vuelve al panel.
      </p>
      {error.digest ? (
        <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-steel">
          Referencia: {error.digest}
        </p>
      ) : null}
      <div className="mt-7 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="btn btn-primary">
          Reintentar
        </button>
        <Link href="/" className="btn btn-ghost">
          Ir al panel
        </Link>
      </div>
      <AlertTriangle className="mt-12 h-10 w-10 text-line" />
    </section>
  );
}
