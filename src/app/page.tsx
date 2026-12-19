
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
    <main className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-x-hidden bg-[#0b1730] p-2 sm:p-5">

      {/* Fundo */}
      <div className="pointer-events-none absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-blue-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-amber-400/10 blur-3xl" />

      {/* Cartão principal */}
      <div className="relative z-10 grid w-full max-w-6xl min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-white shadow-2xl sm:rounded-3xl md:min-h-[650px] md:grid-cols-2">

        {/* Identidade institucional */}
        <section className="relative flex min-w-0 flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#10264a] via-[#193963] to-[#0b1830] px-3 py-3 text-center text-white sm:px-10 sm:py-7 md:py-8">

          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full border border-white/10" />

          {/* Logo */}
          <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-amber-300/30 bg-white p-1.5 shadow-xl sm:h-24 sm:w-24 sm:rounded-2xl sm:p-2 md:h-32 md:w-32">
            <Image
              src="/logo-igreja.webp"
              alt="Logo da Assembleia de Deus Madureira"
              width={683}
              height={376}
              priority
              className="h-full w-full object-contain"
            />
          </div>

          <div className="relative z-10 mt-1 sm:mt-5">
            <p className="hidden text-xs font-bold uppercase tracking-[0.35em] text-amber-300 sm:block">
              Bem-vindo
            </p>

            <h1 className="text-base font-extrabold tracking-tight sm:mt-2 sm:text-3xl md:text-4xl">
              Assembleia de Deus
            </h1>

            <p className="text-xs font-semibold tracking-[0.25em] text-amber-300 sm:mt-1 sm:text-xl md:text-2xl">
              Madureira
            </p>

            <div className="mx-auto mt-1.5 hidden h-1 w-14 rounded-full bg-amber-300 sm:mt-5 sm:block" />

            <p className="mx-auto mt-3 hidden max-w-xs text-sm leading-7 text-blue-100/80 sm:block">
              Sistema de Gestão de Membros e Congregações.
              Organização, cuidado e administração em um só lugar.
            </p>
          </div>

          <div className="relative z-10 mt-2 hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 px-5 py-3 sm:flex">
            <ShieldCheck size={17} className="text-amber-300" />
            <span className="text-xs font-medium text-blue-100">
              Ambiente seguro e restrito
            </span>
          </div>

          <p className="relative z-10 mt-2 hidden text-[10px] text-blue-100/40 sm:block">
            Assembleia de Deus Madureira
          </p>
        </section>

        {/* Formulário de acesso */}
        <section className="flex min-w-0 flex-col justify-center bg-white px-4 py-3 sm:px-8 sm:py-7 md:px-10 lg:px-14">

          <div className="mb-3 sm:mb-6">
            <div className="mb-1 flex items-center gap-2 sm:mb-2">
              <div className="h-1 w-7 rounded-full bg-amber-400" />
              <p className="text-[9px] font-extrabold uppercase tracking-[0.25em] text-blue-900 sm:text-xs">
                Acesso ao sistema
              </p>
            </div>

            <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Bem-vindo!
            </h2>

            <p className="mt-0.5 text-[11px] text-slate-500 sm:mt-2 sm:text-sm">
              Selecione seu tipo de acesso para continuar.
            </p>
          </div>

          {/* Seleção de acesso */}
          <div className="mb-3 grid grid-cols-2 gap-2 sm:mb-5 sm:gap-3">

            <button
              type="button"
              onClick={() => trocarAcesso("admin")}
              className={`flex min-w-0 items-center gap-2 rounded-xl border-2 p-2 text-left transition-all sm:gap-3 sm:rounded-2xl sm:p-4 ${
                tipoAcesso === "admin"
                  ? "border-[#17345d] bg-[#17345d] text-white shadow-lg"
                  : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"
              }`}
            >
              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-12 sm:w-12 sm:rounded-xl ${
                tipoAcesso === "admin"
                  ? "bg-white/10 text-amber-300"
                  : "bg-blue-50 text-blue-900"
              }`}>
                <Settings size={18} />
              </div>

              <div className="min-w-0">
                <span className="block text-[10px] font-bold sm:text-sm">
                  Administração
                </span>
                <span className={`hidden text-[10px] sm:mt-1 sm:block ${
                  tipoAcesso === "admin" ? "text-blue-100/70" : "text-slate-400"
                }`}>
                  Acesso administrativo
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => trocarAcesso("secretaria")}
              className={`flex min-w-0 items-center gap-2 rounded-xl border-2 p-2 text-left transition-all sm:gap-3 sm:rounded-2xl sm:p-4 ${
                tipoAcesso === "secretaria"
                  ? "border-[#17345d] bg-[#17345d] text-white shadow-lg"
                  : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"
              }`}
            >
              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-12 sm:w-12 sm:rounded-xl ${
                tipoAcesso === "secretaria"
                  ? "bg-white/10 text-amber-300"
                  : "bg-blue-50 text-blue-900"
              }`}>
                <Users size={18} />
              </div>

              <div className="min-w-0">
                <span className="block text-[10px] font-bold sm:text-sm">
                  Secretaria
                </span>
                <span className={`hidden text-[10px] sm:mt-1 sm:block ${
                  tipoAcesso === "secretaria" ? "text-blue-100/70" : "text-slate-400"
                }`}>
                  Acesso da secretaria
                </span>
              </div>
            </button>

          </div>

          {/* Acesso selecionado */}
          <div className="mb-3 flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 sm:mb-5 sm:rounded-xl sm:px-4 sm:py-3">
            <div>
              <p className="text-[9px] text-slate-400 sm:text-xs">
                Tipo de acesso selecionado
              </p>
              <p className="text-xs font-bold text-[#17345d] sm:mt-0.5 sm:text-sm">
                {tipoAcesso === "admin" ? "Administração" : "Secretaria"}
              </p>
            </div>
            <ShieldCheck size={18} className="text-blue-900" />
          </div>

          {/* Formulário */}
          <form onSubmit={entrar} className="space-y-2.5 sm:space-y-4">

            {/* E-mail */}
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-700 sm:mb-1.5 sm:text-sm">
                E-mail
              </label>

              <div className="relative">
                <Mail
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 sm:left-4"
                />

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seuemail@exemplo.com"
                  autoComplete="username"
                  className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-800 focus:bg-white focus:ring-4 focus:ring-blue-900/10 sm:rounded-xl sm:py-3.5 sm:pl-11 sm:pr-4 sm:text-sm"
                />
              </div>
            </div>

            {/* Senha */}
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-700 sm:mb-1.5 sm:text-sm">
                Senha
              </label>

              <div className="relative">
                <LockKeyhole
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 sm:left-4"
                />

                <input
                  type={mostrarSenha ? "text" : "password"}
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Digite sua senha"
                  autoComplete="current-password"
                  className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-800 focus:bg-white focus:ring-4 focus:ring-blue-900/10 sm:rounded-xl sm:py-3.5 sm:pl-11 sm:pr-12 sm:text-sm"
                />

                <button
                  type="button"
                  onClick={() => setMostrarSenha(!mostrarSenha)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-blue-900 sm:right-4"
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                >
                  {mostrarSenha ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {/* Recuperar senha */}
            <div className="flex justify-end pt-0.5">
              <button
                type="button"
                onClick={() => router.push("/recuperar-senha")}
                className="text-[11px] font-bold text-blue-800 transition hover:text-blue-950 hover:underline sm:text-sm"
              >
                Esqueci minha senha
              </button>
            </div>

            {/* Mensagem de erro */}
            {erro && (
              <div className="break-words rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 sm:rounded-xl sm:p-3 sm:text-sm">
                {erro}
              </div>
            )}

            {/* Botão entrar */}
            <button
              type="submit"
              disabled={carregando}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#142B50] to-[#1D4778] px-3 py-3 text-center text-xs font-bold text-white shadow-lg shadow-blue-950/20 transition duration-300 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60 sm:rounded-xl sm:py-4 sm:text-sm"
            >
              {carregando ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Entrando...
                </>
              ) : (
                <>
                  Entrar na {tipoAcesso === "admin" ? "Administração" : "Secretaria"}
                  <ArrowRight size={16} />
                </>
              )}
            </button>

          </form>

          {/* Rodapé */}
          <div className="mt-3 border-t border-slate-100 pt-2 text-center sm:mt-6 sm:pt-4">
            <div className="flex items-center justify-center gap-2 text-slate-400">
              <ShieldCheck size={13} />
              <p className="text-[9px] sm:text-xs">
                Acesso exclusivo para usuários autorizados
              </p>
            </div>

            <p className="mt-1 text-[9px] text-slate-400">
              Assembleia de Deus Madureira · Sistema de Gestão
            </p>
          </div>

        </section>
      </div>
    </main>
  );
}
