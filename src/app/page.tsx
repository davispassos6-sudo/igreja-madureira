
"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  ShieldCheck,
  Loader2,
  Users,
  Settings,
} from "lucide-react";

type TipoAcesso = "admin" | "secretaria";

export default function LoginPage() {
  const supabase = createClient();
  const router = useRouter();

  const [tipoAcesso, setTipoAcesso] = useState<TipoAcesso>("admin");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);

  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro("");
    setCarregando(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: senha,
    });

    if (error) {
      setErro("E-mail ou senha incorretos.");
      setCarregando(false);
      return;
    }

    const { data: usuario, error: erroPerfil } = await supabase
      .from("igreja_usuarios")
      .select("papel, ativo")
      .eq("user_id", data.user.id)
      .single();

    if (erroPerfil) {
      console.error("Erro ao consultar usuário:", erroPerfil);
      await supabase.auth.signOut();
      setErro(`Erro ao consultar cadastro: ${erroPerfil.message}`);
      setCarregando(false);
      return;
    }

    if (!usuario || !usuario.ativo) {
      await supabase.auth.signOut();
      setErro("Usuário não encontrado ou inativo.");
      setCarregando(false);
      return;
    }

    if (tipoAcesso === "admin" && usuario.papel !== "admin") {
      await supabase.auth.signOut();
      setErro("Esta conta não possui acesso à Administração. Selecione Secretaria.");
      setCarregando(false);
      return;
    }

    if (tipoAcesso === "secretaria" && usuario.papel !== "secretaria") {
      await supabase.auth.signOut();
      setErro("Esta conta não possui acesso à Secretaria. Selecione Administração.");
      setCarregando(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  function trocarAcesso(tipo: TipoAcesso) {
    setTipoAcesso(tipo);
    setErro("");
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#101D35] px-4 py-10">

      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-20 h-96 w-96 rounded-full bg-amber-400/10 blur-3xl" />

      <div className="relative z-10 grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-2">

        {/* Lado institucional */}
        <section className="relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#142B50] via-[#193963] to-[#0E1B32] px-8 py-12 text-center text-white md:px-12">

          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/10" />
          <div className="absolute -bottom-28 -left-20 h-72 w-72 rounded-full border border-white/10" />

          {/* Logo oficial da igreja */}
          <div className="relative z-10 flex h-36 w-36 items-center justify-center overflow-hidden rounded-3xl border border-amber-300/30 bg-white p-3 shadow-xl">
            <Image
              src="/logo-igreja.webp"
              alt="Logo oficial da Assembleia de Deus Madureira"
              width={683}
              height={376}
              priority
              className="h-full w-full object-contain"
            />
          </div>

          <div className="relative z-10 mt-7">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300">
              Bem-vindo
            </p>

            <h1 className="mt-4 text-3xl font-bold leading-tight md:text-4xl">
              Assembleia de Deus
            </h1>

            <p className="mt-2 text-xl font-medium tracking-widest text-amber-300">
              Madureira
            </p>

            <div className="mx-auto mt-7 h-1 w-16 rounded-full bg-amber-300" />

            <p className="mx-auto mt-7 max-w-xs text-sm leading-7 text-blue-100/80">
              Sistema de Gestão de Membros e Congregações.
              Organização, cuidado e administração em um só lugar.
            </p>
          </div>

          <div className="relative z-10 mt-12 flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-5 py-3">
            <ShieldCheck size={18} className="text-amber-300" />
            <span className="text-xs font-medium text-blue-100">
              Ambiente seguro e restrito
            </span>
          </div>
        </section>

        {/* Área de login */}
        <section className="flex flex-col justify-center bg-white px-7 py-12 sm:px-12 md:px-14">

          <div className="mb-7">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-800">
              Acesso ao sistema
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              Bem-vindo!
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              Selecione o tipo de acesso para continuar.
            </p>
          </div>

          {/* Seleção do acesso */}
          <div className="mb-7 grid grid-cols-2 gap-3">

            <button
              type="button"
              onClick={() => trocarAcesso("admin")}
              className={`flex flex-col items-center gap-3 rounded-xl border-2 p-4 text-center transition ${
                tipoAcesso === "admin"
                  ? "border-[#142B50] bg-[#142B50] text-white shadow-lg"
                  : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"
              }`}
            >
              <div className={`rounded-xl p-3 ${
                tipoAcesso === "admin"
                  ? "bg-white/10 text-amber-300"
                  : "bg-blue-50 text-blue-900"
              }`}>
                <Settings size={25} />
              </div>

              <span className="text-sm font-bold">
                Administração
              </span>
            </button>

            <button
              type="button"
              onClick={() => trocarAcesso("secretaria")}
              className={`flex flex-col items-center gap-3 rounded-xl border-2 p-4 text-center transition ${
                tipoAcesso === "secretaria"
                  ? "border-[#142B50] bg-[#142B50] text-white shadow-lg"
                  : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"
              }`}
            >
              <div className={`rounded-xl p-3 ${
                tipoAcesso === "secretaria"
                  ? "bg-white/10 text-amber-300"
                  : "bg-blue-50 text-blue-900"
              }`}>
                <Users size={25} />
              </div>

              <span className="text-sm font-bold">
                Secretaria
              </span>
            </button>

          </div>

          <div className="mb-6 rounded-xl bg-slate-50 px-4 py-3">
            <p className="text-xs text-slate-500">
              Acesso selecionado:
            </p>
            <p className="mt-1 text-sm font-bold text-[#142B50]">
              {tipoAcesso === "admin"
                ? "Administração"
                : "Secretaria"}
            </p>
          </div>

          <form onSubmit={entrar} className="space-y-6">

            {/* E-mail */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                E-mail
              </label>

              <div className="relative">
                <Mail
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seuemail@exemplo.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-800 focus:bg-white focus:ring-4 focus:ring-blue-900/10"
                />
              </div>
            </div>

            {/* Senha */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Senha
              </label>

              <div className="relative">
                <LockKeyhole
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type={mostrarSenha ? "text" : "password"}
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Digite sua senha"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-800 focus:bg-white focus:ring-4 focus:ring-blue-900/10"
                />

                <button
                  type="button"
                  onClick={() => setMostrarSenha(!mostrarSenha)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-blue-900"
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                >
                  {mostrarSenha ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {/* Recuperar senha */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => router.push("/recuperar-senha")}
                className="text-sm font-semibold text-blue-800 transition hover:text-blue-950 hover:underline"
              >
                Esqueci minha senha
              </button>
            </div>

            {/* Erro */}
            {erro && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {erro}
              </div>
            )}

            {/* Entrar */}
            <button
              type="submit"
              disabled={carregando}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#142B50] to-[#1D4778] py-4 text-sm font-bold text-white shadow-lg shadow-blue-950/20 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-950/25 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {carregando ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Entrando...
                </>
              ) : (
                `Entrar na ${tipoAcesso === "admin" ? "Administração" : "Secretaria"}`
              )}
            </button>

          </form>

          <div className="mt-10 border-t border-slate-100 pt-6 text-center">
            <div className="flex items-center justify-center gap-2 text-slate-400">
              <ShieldCheck size={15} />
              <p className="text-xs">
                Acesso exclusivo para usuários autorizados
              </p>
            </div>

            <p className="mt-4 text-[11px] text-slate-400">
              Assembleia de Deus Madureira · Sistema de Gestão
            </p>
          </div>

        </section>
      </div>
    </main>
  );
}
