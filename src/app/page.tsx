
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
  ArrowRight,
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
    <main className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-x-hidden bg-[#0b1730] p-3 sm:p-5">

      {/* Fundo decorativo */}
      <div className="pointer-events-none absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-blue-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-amber-400/10 blur-3xl" />

      {/* Cartão principal */}
      <div className="relative z-10 grid w-full max-w-6xl min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-white shadow-2xl sm:rounded-3xl md:min-h-[650px] md:grid-cols-2">

        {/* Lado institucional */}
        <section className="relative flex min-w-0 flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#10264a] via-[#193963] to-[#0b1830] px-5 py-7 text-center text-white sm:px-10 md:py-8">

          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(255,255,255,0.07),transparent_55%)]" />

          {/* Logo */}
          <div className="relative z-10 flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-amber-300/30 bg-white p-2 shadow-2xl sm:h-28 sm:w-28 md:h-32 md:w-32">
            <Image
              src="/logo-igreja.webp"
              alt="Logo da Assembleia de Deus Madureira"
              width={683}
              height={376}
              priority
              className="h-full w-full object-contain"
            />
          </div>

          <div className="relative z-10 mt-3 sm:mt-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.35em] text-amber-300 sm:text-xs">
              Bem-vindo
            </p>

            <h1 className="mt-2 text-xl font-extrabold tracking-tight sm:text-3xl md:text-4xl">
              Assembleia de Deus
            </h1>

            <p className="mt-1 text-base font-semibold tracking-[0.25em] text-amber-300 sm:text-xl md:text-2xl">
              Madureira
            </p>

            <div className="mx-auto mt-3 h-1 w-14 rounded-full bg-amber-300 sm:mt-5" />

            <p className="mx-auto mt-3 max-w-xs text-xs leading-5 text-blue-100/80 sm:mt-5 sm:text-sm sm:leading-7">
              Sistema de Gestão de Membros e Congregações.
              Organização, cuidado e administração em um só lugar.
            </p>
          </div>

          <div className="relative z-10 mt-4 flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 sm:mt-6 sm:px-5 sm:py-3">
            <ShieldCheck size={17} className="text-amber-300" />
            <span className="text-[11px] font-medium text-blue-100 sm:text-xs">
              Ambiente seguro e restrito
            </span>
          </div>

          <p className="relative z-10 mt-3 text-[10px] text-blue-100/40">
            Assembleia de Deus Madureira
          </p>
        </section>

        {/* Área de acesso */}
        <section className="flex min-w-0 flex-col justify-center bg-white px-5 py-7 sm:px-8 sm:py-9 md:px-10 lg:px-14">

          <div className="mb-5 sm:mb-6">
            <div className="mb-2 flex items-center gap-2">
              <div className="h-1 w-7 rounded-full bg-amber-400" />
              <p className="text-[10px] font-extrabold uppercase tracking-[0.25em] text-blue-900 sm:text-xs">
                Acesso ao sistema
              </p>
            </div>

            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Bem-vindo!
            </h2>

            <p className="mt-1 text-xs text-slate-500 sm:mt-2 sm:text-sm">
              Selecione seu tipo de acesso para continuar.
            </p>
          </div>

          {/* Tipo de acesso */}
          <div className="mb-4 grid grid-cols-2 gap-2 sm:mb-5 sm:gap-3">

            <button
              type="button"
              onClick={() => trocarAcesso("admin")}
              className={`flex min-w-0 items-center gap-2 rounded-2xl border-2 p-2.5 text-left transition-all duration-200 sm:gap-3 sm:p-4 ${
                tipoAcesso === "admin"
                  ? "border-[#17345d] bg-[#17345d] text-white shadow-lg shadow-blue-950/15"
                  : "border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50/50"
              }`}
            >
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12 ${
                tipoAcesso === "admin"
                  ? "bg-white/10 text-amber-300"
                  : "bg-blue-50 text-blue-900"
              }`}>
                <Settings size={20} />
              </div>

              <div className="min-w-0">
                <span className="block text-[11px] font-bold sm:text-sm">
                  Administração
                </span>
                <span className={`mt-1 hidden text-[10px] sm:block ${
                  tipoAcesso === "admin" ? "text-blue-100/70" : "text-slate-400"
                }`}>
                  Acesso administrativo
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => trocarAcesso("secretaria")}
              className={`flex min-w-0 items-center gap-2 rounded-2xl border-2 p-2.5 text-left transition-all duration-200 sm:gap-3 sm:p-4 ${
                tipoAcesso === "secretaria"
                  ? "border-[#17345d] bg-[#17345d] text-white shadow-lg shadow-blue-950/15"
                  : "border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50/50"
              }`}
            >
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12 ${
                tipoAcesso === "secretaria"
                  ? "bg-white/10 text-amber-300"
                  : "bg-blue-50 text-blue-900"
              }`}>
                <Users size={20} />
              </div>

              <div className="min-w-0">
                <span className="block text-[11px] font-bold sm:text-sm">
                  Secretaria
                </span>
                <span className={`mt-1 hidden text-[10px] sm:block ${
                  tipoAcesso === "secretaria" ? "text-blue-100/70" : "text-slate-400"
                }`}>
                  Acesso da secretaria
                </span>
              </div>
            </button>

          </div>

          {/* Acesso selecionado */}
          <div className="mb-4 flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 sm:mb-5">
            <div>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Tipo de acesso selecionado
              </p>
              <p className="mt-0.5 text-xs font-bold text-[#17345d] sm:text-sm">
                {tipoAcesso === "admin" ? "Administração" : "Secretaria"}
              </p>
            </div>
            <ShieldCheck size={20} className="text-blue-900" />
          </div>

          {/* Formulário */}
          <form onSubmit={entrar} className="space-y-3 sm:space-y-4">

            {/* E-mail */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 sm:text-sm">
                E-mail
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seuemail@exemplo.com"
                  autoComplete="username"
                  className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-800 focus:bg-white focus:ring-4 focus:ring-blue-900/10 sm:py-3.5"
                />
              </div>
            </div>

            {/* Senha */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 sm:text-sm">
                Senha
              </label>

              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type={mostrarSenha ? "text" : "password"}
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Digite sua senha"
                  autoComplete="current-password"
                  className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-800 focus:bg-white focus:ring-4 focus:ring-blue-900/10 sm:py-3.5"
                />

                <button
                  type="button"
                  onClick={() => setMostrarSenha(!mostrarSenha)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-blue-900"
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                >
                  {mostrarSenha ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Recuperação */}
            <div className="flex justify-end pt-0.5">
              <button
                type="button"
                onClick={() => router.push("/recuperar-senha")}
                className="text-xs font-bold text-blue-800 transition hover:text-blue-950 hover:underline sm:text-sm"
              >
                Esqueci minha senha
              </button>
            </div>

            {/* Erro */}
            {erro && (
              <div className="break-words rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 sm:text-sm">
                {erro}
              </div>
            )}

            {/* Entrar */}
            <button
              type="submit"
              disabled={carregando}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#142B50] to-[#1D4778] px-3 py-3.5 text-center text-sm font-bold text-white shadow-lg shadow-blue-950/20 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-950/25 disabled:cursor-not-allowed disabled:opacity-60 sm:py-4"
            >
              {carregando ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Entrando...
                </>
              ) : (
                <>
                  Entrar na {tipoAcesso === "admin" ? "Administração" : "Secretaria"}
                  <ArrowRight size={17} />
                </>
              )}
            </button>

          </form>

          {/* Rodapé */}
          <div className="mt-5 border-t border-slate-100 pt-4 text-center sm:mt-6">
            <div className="flex items-center justify-center gap-2 text-slate-400">
              <ShieldCheck size={14} />
              <p className="text-[10px] sm:text-xs">
                Acesso exclusivo para usuários autorizados
              </p>
            </div>

            <p className="mt-2 text-[10px] text-slate-400">
              Assembleia de Deus Madureira · Sistema de Gestão
            </p>
          </div>

        </section>
      </div>
    </main>
  );
}
