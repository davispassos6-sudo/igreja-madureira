
"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  ShieldCheck,
  Loader2,
  Users,
  Settings,
  ArrowUpRight,
  Sparkles,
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

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: senha,
      });

      if (error || !data.user) {
        setErro("E-mail ou senha incorretos.");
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
        return;
      }

      if (!usuario || !usuario.ativo) {
        await supabase.auth.signOut();
        setErro("Usuário não encontrado ou inativo.");
        return;
      }

      if (tipoAcesso === "admin" && usuario.papel !== "admin") {
        await supabase.auth.signOut();
        setErro(
          "Esta conta não possui acesso à Administração. Selecione Secretaria."
        );
        return;
      }

      if (tipoAcesso === "secretaria" && usuario.papel !== "secretaria") {
        await supabase.auth.signOut();
        setErro(
          "Esta conta não possui acesso à Secretaria. Selecione Administração."
        );
        return;
      }

      // Verifica se é o primeiro acesso do secretário.
      const primeiroAcesso =
        data.user.user_metadata?.primeiro_acesso === true;

      if (primeiroAcesso) {
        router.replace("/primeiro-acesso");
        router.refresh();
        return;
      }

      // Demais usuários seguem normalmente para o painel.
      router.replace("/dashboard");
      router.refresh();
    } catch (error: unknown) {
      console.error("Erro no login:", error);
      setErro("Ocorreu um erro ao entrar. Tente novamente.");
    } finally {
      setCarregando(false);
    }
  }

  function trocarAcesso(tipo: TipoAcesso) {
    setTipoAcesso(tipo);
    setErro("");
  }

  return (
    <main className="relative flex min-h-[100svh] w-full items-center justify-center overflow-x-hidden bg-[#071426] px-4 py-6 sm:px-8">
      <div className="pointer-events-none absolute -left-48 -top-48 h-[550px] w-[550px] rounded-full bg-blue-500/15 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-48 -right-40 h-[550px] w-[550px] rounded-full bg-amber-400/10 blur-[110px]" />
      <div className="pointer-events-none absolute right-[20%] top-[10%] h-48 w-48 rounded-full border border-white/[0.05]" />
      <div className="pointer-events-none absolute right-[22%] top-[13%] h-36 w-36 rounded-full border border-white/[0.05]" />

      <div className="relative z-10 grid w-full max-w-[1080px] overflow-hidden rounded-[28px] border border-white/10 bg-[#f8f9fc] shadow-[0_35px_100px_rgba(0,0,0,0.4)] lg:grid-cols-[1fr_0.9fr]">
        <section className="relative flex min-w-0 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#102d52] via-[#0c2342] to-[#071426] p-6 text-white sm:p-9 lg:min-h-[650px] lg:p-12">
          <div className="pointer-events-none absolute -right-28 -top-28 h-80 w-80 rounded-full border border-amber-300/10" />
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-amber-300/10" />
          <div className="pointer-events-none absolute -bottom-36 -left-32 h-96 w-96 rounded-full bg-blue-400/[0.06] blur-3xl" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1.5 shadow-lg">
              <Image
                src="/logo-igreja.webp"
                alt="Logo da Assembleia de Deus Madureira"
                width={683}
                height={376}
                priority
                className="h-full w-full object-contain"
              />
            </div>

            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.25em] text-amber-300">
                Assembleia de Deus
              </p>
              <p className="mt-0.5 text-lg font-black tracking-[0.15em]">
                MADUREIRA
              </p>
            </div>
          </div>

          <div className="relative z-10 my-8 lg:my-0">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-300/[0.07] px-3 py-2">
              <Sparkles size={13} className="text-amber-300" />
              <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-amber-200">
                Portal institucional
              </span>
            </div>

            <h1 className="max-w-lg text-3xl font-black leading-[1.12] tracking-tight sm:text-4xl lg:text-[48px]">
              Uma gestão
              <br />
              <span className="text-amber-300">mais próxima,</span>
              <br />
              organizada e eficiente.
            </h1>

            <p className="mt-5 max-w-sm text-xs leading-6 text-blue-100/65 sm:text-sm sm:leading-7">
              A tecnologia a serviço da organização, do cuidado com os membros e do desenvolvimento das nossas congregações.
            </p>

            <div className="mt-7 flex items-center gap-3">
              <div className="h-[2px] w-10 bg-amber-300" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-blue-100/50">
                Sistema de gestão
              </span>
            </div>
          </div>

          <div className="relative z-10 hidden items-center justify-between border-t border-white/10 pt-5 sm:flex">
            <p className="text-[10px] text-blue-100/45">
              Organização • Comunhão • Cuidado
            </p>
            <ShieldCheck size={18} className="text-amber-300/70" />
          </div>
        </section>

        <section className="flex min-w-0 flex-col justify-center bg-[#f8f9fc] px-5 py-7 sm:px-10 sm:py-10 lg:px-12">
          <div className="mb-6">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#b18a3c]">
              Seja bem-vindo
            </p>

            <h2 className="mt-2 text-3xl font-black tracking-tight text-[#102541]">
              Acesse sua conta
            </h2>

            <p className="mt-2 text-xs leading-5 text-slate-500 sm:text-sm">
              Informe suas credenciais para entrar no ambiente de gestão.
            </p>
          </div>

          <div className="mb-6">
            <label className="mb-3 block text-[11px] font-bold text-slate-700">
              Escolha seu tipo de acesso
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => trocarAcesso("admin")}
                className={`group flex flex-col items-start gap-3 rounded-2xl border p-3.5 text-left transition-all duration-200 sm:p-4 ${
                  tipoAcesso === "admin"
                    ? "border-[#17365e] bg-[#17365e] text-white shadow-lg shadow-blue-950/15"
                    : "border-slate-200 bg-white text-slate-600 hover:border-[#b18a3c] hover:shadow-md"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <Settings
                    size={20}
                    className={
                      tipoAcesso === "admin"
                        ? "text-amber-300"
                        : "text-[#17365e]"
                    }
                  />
                  {tipoAcesso === "admin" && (
                    <span className="h-2 w-2 rounded-full bg-amber-300" />
                  )}
                </div>

                <div>
                  <p className="text-xs font-extrabold">Administração</p>
                  <p
                    className={`mt-1 text-[9px] ${
                      tipoAcesso === "admin"
                        ? "text-blue-100/65"
                        : "text-slate-400"
                    }`}
                  >
                    Gestão administrativa
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => trocarAcesso("secretaria")}
                className={`group flex flex-col items-start gap-3 rounded-2xl border p-3.5 text-left transition-all duration-200 sm:p-4 ${
                  tipoAcesso === "secretaria"
                    ? "border-[#17365e] bg-[#17365e] text-white shadow-lg shadow-blue-950/15"
                    : "border-slate-200 bg-white text-slate-600 hover:border-[#b18a3c] hover:shadow-md"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <Users
                    size={20}
                    className={
                      tipoAcesso === "secretaria"
                        ? "text-amber-300"
                        : "text-[#17365e]"
                    }
                  />
                  {tipoAcesso === "secretaria" && (
                    <span className="h-2 w-2 rounded-full bg-amber-300" />
                  )}
                </div>

                <div>
                  <p className="text-xs font-extrabold">Secretaria</p>
                  <p
                    className={`mt-1 text-[9px] ${
                      tipoAcesso === "secretaria"
                        ? "text-blue-100/65"
                        : "text-slate-400"
                    }`}
                  >
                    Gestão da congregação
                  </p>
                </div>
              </button>
            </div>
          </div>

          <form onSubmit={entrar} className="space-y-4">
            <div>
              <label className="mb-2 block text-[11px] font-bold text-slate-700">
                E-mail
              </label>

              <div className="relative">
                <Mail
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Digite seu e-mail"
                  autoComplete="username"
                  className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#17365e] focus:ring-4 focus:ring-blue-900/[0.07]"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-[11px] font-bold text-slate-700">
                Senha
              </label>

              <div className="relative">
                <LockKeyhole
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type={mostrarSenha ? "text" : "password"}
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Digite sua senha"
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#17365e] focus:ring-4 focus:ring-blue-900/[0.07]"
                />

                <button
                  type="button"
                  onClick={() => setMostrarSenha(!mostrarSenha)}
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#17365e]"
                >
                  {mostrarSenha ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => router.push("/recuperar-senha")}
                className="text-[11px] font-bold text-[#17365e] transition hover:text-[#b18a3c] hover:underline"
              >
                Esqueci minha senha
              </button>
            </div>

            {erro && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {erro}
              </div>
            )}

            <button
              type="submit"
              disabled={carregando}
              className="group flex w-full items-center justify-between rounded-xl bg-gradient-to-r from-[#102541] to-[#1d4778] px-5 py-4 text-sm font-bold text-white shadow-lg shadow-blue-950/15 transition-all hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="flex items-center gap-2">
                {carregando ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Entrando...
                  </>
                ) : (
                  "Entrar no sistema"
                )}
              </span>

              {!carregando && (
                <ArrowUpRight
                  size={19}
                  className="text-amber-300 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
                />
              )}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-center gap-2 border-t border-slate-200 pt-5">
            <ShieldCheck size={15} className="text-emerald-600" />
            <span className="text-[9px] font-medium text-slate-400">
              Ambiente seguro e acesso restrito
            </span>
          </div>
        </section>
      </div>
    </main>
  );
}
