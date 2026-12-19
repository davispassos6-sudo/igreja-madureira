
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import {
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  KeyRound,
} from "lucide-react";

export default function PrimeiroAcessoPage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmacao, setMostrarConfirmacao] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [verificando, setVerificando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;

    async function verificarUsuario() {
      const { data, error } = await supabase.auth.getUser();

      if (!ativo) return;

      if (error || !data.user) {
        router.replace("/");
        return;
      }

      if (data.user.user_metadata?.primeiro_acesso !== true) {
        router.replace("/dashboard");
        return;
      }

      setVerificando(false);
    }

    void verificarUsuario();

    return () => {
      ativo = false;
    };
  }, [supabase, router]);

  async function alterarSenha(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro("");

    if (senha.length < 8) {
      setErro("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }

    if (senha !== confirmarSenha) {
      setErro("As senhas não são iguais.");
      return;
    }

    setCarregando(true);

    try {
      const { data, error } = await supabase.auth.updateUser({
        password: senha,
        data: {
          primeiro_acesso: false,
        },
      });

      if (error) throw error;

      if (!data.user) {
        throw new Error("Não foi possível atualizar sua senha.");
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (error: unknown) {
      setErro(
        error instanceof Error
          ? error.message
          : "Ocorreu um erro ao alterar a senha."
      );
    } finally {
      setCarregando(false);
    }
  }

  if (verificando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#071426]">
        <Loader2 className="h-9 w-9 animate-spin text-amber-400" />
      </main>
    );
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#071426] px-4 py-10">
      <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />
      <div className="absolute -bottom-40 -right-32 h-96 w-96 rounded-full bg-amber-400/10 blur-3xl" />

      <section className="relative z-10 w-full max-w-md rounded-3xl border border-white/10 bg-white p-7 shadow-2xl sm:p-9">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="mb-5 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-slate-50">
            <Image
              src="/logo-igreja.webp"
              alt="Logo da igreja"
              width={76}
              height={76}
              className="h-full w-full object-contain"
              priority
            />
          </div>

          <div className="mb-3 flex items-center gap-2 rounded-full bg-amber-50 px-4 py-2 text-xs font-bold text-amber-700">
            <ShieldCheck size={15} />
            PRIMEIRO ACESSO
          </div>

          <h1 className="text-2xl font-extrabold text-slate-900">
            Crie sua nova senha
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Por segurança, você precisa alterar a senha provisória antes de
            acessar o sistema.
          </p>
        </div>

        <form onSubmit={alterarSenha} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              Nova senha
            </label>

            <div className="relative">
              <KeyRound
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type={mostrarSenha ? "text" : "password"}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Digite sua nova senha"
                required
                minLength={8}
                className="h-13 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-12 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-4 focus:ring-amber-500/10"
              />

              <button
                type="button"
                onClick={() => setMostrarSenha(!mostrarSenha)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
              >
                {mostrarSenha ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-400">
              Utilize pelo menos 8 caracteres.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              Confirmar nova senha
            </label>

            <div className="relative">
              <LockKeyhole
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type={mostrarConfirmacao ? "text" : "password"}
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                placeholder="Digite novamente sua senha"
                required
                minLength={8}
                className="h-13 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-12 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-4 focus:ring-amber-500/10"
              />

              <button
                type="button"
                onClick={() =>
                  setMostrarConfirmacao(!mostrarConfirmacao)
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label={
                  mostrarConfirmacao ? "Ocultar senha" : "Mostrar senha"
                }
              >
                {mostrarConfirmacao ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          {erro && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {erro}
            </div>
          )}

          <button
            type="submit"
            disabled={carregando}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#0b1d35] px-5 font-bold text-white shadow-lg shadow-slate-900/10 transition hover:bg-[#142d4e] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {carregando ? (
              <>
                <Loader2 size={19} className="animate-spin" />
                Salvando senha...
              </>
            ) : (
              <>
                <CheckCircle2 size={19} />
                Salvar nova senha
              </>
            )}
          </button>
        </form>

        <p className="mt-7 text-center text-xs text-slate-400">
          Assembleia de Deus Madureira · Sistema de Gestão
        </p>
      </section>
    </main>
  );
}
