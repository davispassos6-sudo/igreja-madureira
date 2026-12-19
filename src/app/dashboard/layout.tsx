
"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

import {
  LayoutDashboard,
  Users,
  UserPlus,
  Building2,
  IdCard,
  LogOut,
  Menu,
  X,
  ChevronRight,
  ShieldCheck,
  CalendarDays,
} from "lucide-react";

type Perfil = {
  nome: string;
  papel: string;
  nivel_acesso: string;
  ativo: boolean;
};

function DashboardLayoutConteudo({
  children,
}: {
  children: ReactNode;
}) {
  const [supabase] = useState(() => createClient());

  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [expandida, setExpandida] = useState(false);
  const [mobileAberto, setMobileAberto] = useState(false);
  const [carregando, setCarregando] = useState(true);

  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    let ativo = true;

    async function carregarPerfil() {
      try {
        const { data: auth, error: authError } =
          await supabase.auth.getUser();

        if (!ativo) return;

        if (authError || !auth.user) {
          router.replace("/");
          return;
        }

        // Verifica se o usuário ainda precisa trocar a senha.
        const primeiroAcesso =
          auth.user.user_metadata?.primeiro_acesso === true;

        if (primeiroAcesso) {
          router.replace("/primeiro-acesso");
          return;
        }

        const { data, error } = await supabase
          .from("igreja_usuarios")
          .select("nome, papel, nivel_acesso, ativo")
          .eq("user_id", auth.user.id)
          .single();

        if (!ativo) return;

        if (error || !data || !data.ativo) {
          await supabase.auth.signOut();
          router.replace("/");
          return;
        }

        if (!["admin", "secretaria"].includes(data.papel)) {
          await supabase.auth.signOut();
          router.replace("/");
          return;
        }

        setPerfil(data);
        setCarregando(false);
      } catch (error) {
        console.error("Erro ao carregar perfil:", error);

        if (ativo) {
          router.replace("/");
        }
      }
    }

    void carregarPerfil();

    return () => {
      ativo = false;
    };
  }, [supabase, router]);

  async function sair() {
    await supabase.auth.signOut();
    router.replace("/");
    router.refresh();
  }

  if (carregando || !perfil) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-950 border-t-amber-400" />
          <p className="mt-4 text-sm font-medium text-slate-600">
            Carregando sistema...
          </p>
        </div>
      </div>
    );
  }

  const acessoSede = perfil.nivel_acesso === "sede";

  const links = [
    {
      nome: "Painel",
      caminho: "/dashboard",
      icone: LayoutDashboard,
      mostrar: true,
    },
    {
      nome: "Lista de membros",
      caminho: "/dashboard/membros",
      icone: Users,
      mostrar: true,
    },
    {
      nome: "Cadastrar membro",
      caminho: "/dashboard/membros/novo",
      icone: UserPlus,
      mostrar: true,
    },
    {
      nome: "Agenda do Campo",
      caminho: "/dashboard/agenda-campo",
      icone: CalendarDays,
      mostrar: true,
    },
    {
      nome: "Gerenciar secretários",
      caminho: "/dashboard/usuarios",
      icone: IdCard,
      mostrar: acessoSede,
    },
    {
      nome: "Congregações",
      caminho: "/dashboard/congregacoes",
      icone: Building2,
      mostrar: acessoSede,
    },
  ].filter((item) => item.mostrar);

  const menuExpandido = expandida || mobileAberto;

  return (
    <div className="min-h-screen bg-[#F4F6FA]">
      {/* Botão mobile */}
      <button
        onClick={() => setMobileAberto(!mobileAberto)}
        className="fixed left-4 top-4 z-[70] rounded-xl border border-white/10 bg-[#142B50] p-3 text-white shadow-xl transition hover:bg-[#1D4778] md:hidden"
        aria-label="Abrir menu"
      >
        {mobileAberto ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Fundo mobile */}
      {mobileAberto && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm md:hidden"
          onClick={() => setMobileAberto(false)}
        />
      )}

      {/* Menu lateral */}
      <aside
        onMouseEnter={() => setExpandida(true)}
        onMouseLeave={() => setExpandida(false)}
        className={[
          "fixed left-0 top-0 z-50 flex h-screen flex-col overflow-hidden",
          "border-r border-white/10",
          "bg-gradient-to-b from-[#142B50] via-[#102541] to-[#0B192D]",
          "text-white shadow-2xl transition-all duration-300 ease-in-out",
          menuExpandido ? "w-72" : "w-[76px]",
          mobileAberto
            ? "translate-x-0"
            : "-translate-x-full md:translate-x-0",
        ].join(" ")}
      >
        {/* Identidade visual */}
        <div
          className={`flex h-24 shrink-0 items-center gap-3 border-b border-white/10 ${
            menuExpandido
              ? "justify-start px-5"
              : "justify-center px-2"
          }`}
        >
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-amber-300/30 bg-white p-1.5 shadow-lg">
            <Image
              src="/logo-igreja.webp"
              alt="Logo Assembleia de Deus Madureira"
              width={683}
              height={376}
              priority
              className="h-full w-full object-contain"
            />
          </div>

          {menuExpandido && (
            <div className="min-w-0">
              <p className="whitespace-nowrap text-sm font-bold tracking-wide">
                Assembleia de Deus
              </p>

              <p className="mt-1 text-xs font-medium tracking-widest text-amber-300">
                MADUREIRA
              </p>

              <p className="mt-1 text-[10px] text-blue-200/70">
                Sistema de Gestão
              </p>
            </div>
          )}
        </div>

        {/* Perfil */}
        <div className="shrink-0 border-b border-white/10 px-3 py-5">
          {menuExpandido ? (
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 text-lg font-bold text-[#142B50] shadow-lg">
                {perfil.nome?.charAt(0)?.toUpperCase() || "U"}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">
                  {perfil.nome || "Usuário"}
                </p>

                <div className="mt-1 flex items-center gap-1.5">
                  <ShieldCheck size={12} className="text-amber-300" />

                  <p className="truncate text-[11px] text-blue-200">
                    {acessoSede
                      ? "Administração da Sede"
                      : perfil.papel === "secretaria"
                        ? "Secretaria local"
                        : "Administração local"}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex justify-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 font-bold text-[#142B50]">
                {perfil.nome?.charAt(0)?.toUpperCase() || "U"}
              </div>
            </div>
          )}
        </div>

        {/* Navegação */}
        <nav className="flex-1 space-y-2 overflow-y-auto px-3 py-6">
          {menuExpandido && (
            <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-300/70">
              Menu principal
            </p>
          )}

          {!menuExpandido && (
            <p className="mb-4 text-center text-[9px] font-bold uppercase tracking-wider text-blue-300/70">
              Menu
            </p>
          )}

          {links.map((item) => {
            const Icone = item.icone;

            const ativo =
              pathname === item.caminho ||
              (item.caminho !== "/dashboard" &&
                pathname.startsWith(item.caminho));

            return (
              <Link
                key={item.caminho}
                href={item.caminho}
                onClick={() => setMobileAberto(false)}
                title={!menuExpandido ? item.nome : undefined}
                className={`group relative flex h-12 items-center gap-4 rounded-xl px-4 transition-all duration-200 ${
                  ativo
                    ? "bg-gradient-to-r from-amber-300 to-amber-400 text-[#142B50] shadow-lg shadow-black/10"
                    : "text-blue-100/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icone
                  size={21}
                  strokeWidth={ativo ? 2.5 : 1.8}
                  className="shrink-0 transition-transform duration-200 group-hover:scale-110"
                />

                {menuExpandido && (
                  <span className="flex-1 whitespace-nowrap text-sm font-semibold">
                    {item.nome}
                  </span>
                )}

                {menuExpandido && ativo && (
                  <ChevronRight size={17} />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Rodapé */}
        <div className="shrink-0 border-t border-white/10 p-3">
          {menuExpandido && (
            <p className="mb-3 px-3 text-[10px] text-blue-200/50">
              Sistema administrativo
            </p>
          )}

          <button
            onClick={sair}
            title={!menuExpandido ? "Sair do sistema" : undefined}
            className="group flex h-12 w-full items-center gap-4 rounded-xl px-4 text-blue-100/80 transition-all duration-200 hover:bg-red-500/15 hover:text-red-300"
          >
            <LogOut
              size={21}
              className="shrink-0 transition-transform group-hover:-translate-x-1"
            />

            {menuExpandido && (
              <span className="whitespace-nowrap text-sm font-semibold">
                Sair do sistema
              </span>
            )}
          </button>

          {menuExpandido && (
            <p className="mt-3 text-center text-[9px] tracking-wide text-blue-200/40">
              ASSEMBLEIA DE DEUS MADUREIRA
            </p>
          )}
        </div>
      </aside>

      {/* Conteúdo */}
      <div className="min-h-screen min-w-0 md:ml-[76px]">
        {children}
      </div>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-950 border-t-amber-400" />

            <p className="mt-4 text-sm font-medium text-slate-600">
              Carregando sistema...
            </p>
          </div>
        </div>
      }
    >
      <DashboardLayoutConteudo>
        {children}
      </DashboardLayoutConteudo>
    </Suspense>
  );
}
