
"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function RecuperarSenhaPage() {
  const [email, setEmail] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function enviarLink(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMensagem("");
    setErro("");
    setCarregando(true);

    const supabase = createClient();

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/atualizar-senha`,
    });

    setCarregando(false);

    if (error) {
      setErro(error.message);
      return;
    }

    setMensagem(
      "Se esse e-mail estiver cadastrado, você receberá um link para criar uma nova senha. Confira sua caixa de entrada."
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-950 text-2xl font-bold text-white">
            AD
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            Recuperar senha
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            Assembleia de Deus Madureira
          </p>
        </div>

        <form onSubmit={enviarLink} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Seu e-mail cadastrado
            </label>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Digite seu e-mail"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-blue-800"
            />
          </div>

          {mensagem && (
            <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
              {mensagem}
            </p>
          )}

          {erro && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {erro}
            </p>
          )}

          <button
            type="submit"
            disabled={carregando}
            className="w-full rounded-lg bg-blue-950 px-4 py-3 font-semibold text-white hover:bg-blue-900 disabled:opacity-50"
          >
            {carregando ? "Enviando..." : "Enviar link de recuperação"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="text-sm font-medium text-blue-800 hover:underline"
          >
            Voltar para o login
          </Link>
        </div>
      </div>
    </main>
  );
}
