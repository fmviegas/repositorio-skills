import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

/** A página inicial, aberta a todos. Troque o texto pelo que o sistema faz. */
export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 py-16 font-sans">
      <h1 className="text-4xl font-semibold tracking-tight break-words">
        __APP_NAME__
      </h1>
      <p className="mt-4 text-lg text-muted-foreground">
        Entre na sua conta para começar.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/login" className={buttonClass()}>
          Entrar
        </Link>
        <Link
          href="/cadastro"
          className={buttonClass({ variant: "secondary" })}
        >
          Criar conta
        </Link>
      </div>
    </main>
  );
}
