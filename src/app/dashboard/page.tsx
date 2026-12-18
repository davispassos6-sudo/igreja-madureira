
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import {
  Users,
  UserPlus,
  LayoutDashboard,
  Building2,
  UserRound,
  Loader2,
  Church,
  IdCard,
  ArrowUpRight,
  ShieldCheck,
  Sparkles,
  ChevronRight,
  CalendarDays,
  Clock,
  MapPin,
  ImagePlus,
  Pencil,
  Trash2,
  X,
  Upload,
} from "lucide-react";

type Congregacao = {
  id: string;
  nome: string;
  totalMembros: number;
};

type Evento = {
  id: string;
  titulo: string;
  descricao: string | null;
  data_evento: string;
  horario: string | null;
  local: string | null;
  banner_url: string | null;
};

export default function DashboardPage() {
  const [supabase] = useState(() => createClient());
  const router = useRouter();

  const [nome, setNome] = useState("Administrador");
  const [totalMembros, setTotalMembros] = useState(0);
  const [totalCongregacoes, setTotalCongregacoes] = useState(0);
  const [congregacoes, setCongregacoes] = useState<Congregacao[]>([]);
  const [nivelAcesso, setNivelAcesso] = useState("");
  const [papel, setPapel] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [eventos, setEventos] = useState<Evento[]>([]);
  const [modalEvento, setModalEvento] = useState(false);
  const [salvandoEvento, setSalvandoEvento] = useState(false);
  const [excluindoEvento, setExcluindoEvento] = useState<string | null>(null);
  const [eventoEditando, setEventoEditando] = useState<string | null>(null);

  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [dataEvento, setDataEvento] = useState("");
  const [horario, setHorario] = useState("");
  const [local, setLocal] = useState("");
  const [banner, setBanner] = useState<File | null>(null);
  const [bannerAtual, setBannerAtual] = useState("");

  const acessoSede = nivelAcesso === "sede";
  const podeGerenciarEventos = acessoSede && papel === "admin";

  async function carregarEventos() {
    const hoje = new Date();
    const dataHoje = [
      hoje.getFullYear(),
      String(hoje.getMonth() + 1).padStart(2, "0"),
      String(hoje.getDate()).padStart(2, "0"),
    ].join("-");

    const { data, error } = await supabase
      .from("igreja_eventos")
      .select("id, titulo, descricao, data_evento, horario, local, banner_url")
      .gte("data_evento", dataHoje)
      .order("data_evento", { ascending: true });

    if (error) {
      console.error("Erro ao carregar eventos:", error);
      return;
    }

    setEventos(data || []);
  }

  useEffect(() => {
    async function carregarDashboard() {
      const { data: auth, error: authError } =
        await supabase.auth.getUser();

      if (authError || !auth.user) {
        router.replace("/");
        return;
      }

      const { data: usuario, error: usuarioError } = await supabase
        .from("igreja_usuarios")
        .select("nome, papel, ativo, nivel_acesso, congregacao_id")
        .eq("user_id", auth.user.id)
        .single();

      if (
        usuarioError ||
        !usuario ||
        !usuario.ativo ||
        !["admin", "secretaria"].includes(usuario.papel)
      ) {
        await supabase.auth.signOut();
        router.replace("/");
        return;
      }

      setNome(usuario.nome || "Administrador");
      setNivelAcesso(usuario.nivel_acesso || "local");
      setPapel(usuario.papel || "");

      const { count: membrosCount, error: membrosError } = await supabase
        .from("igreja_membros")
        .select("id", { count: "exact", head: true });

      if (membrosError) {
        setErro("Não foi possível carregar o total de membros.");
      } else {
        setTotalMembros(membrosCount || 0);
      }

      const { data: listaCongregacoes, error: congregacoesError } =
        await supabase
          .from("igreja_congregacoes")
          .select("id, nome")
          .eq("ativo", true)
          .order("nome");

      if (congregacoesError) {
        setErro("Não foi possível carregar as congregações.");
        setCarregando(false);
        return;
      }

      const congregacoesVisiveis =
        usuario.nivel_acesso === "sede"
          ? listaCongregacoes || []
          : (listaCongregacoes || []).filter(
              (item) => item.id === usuario.congregacao_id
            );

      const congregacoesComTotais = await Promise.all(
        congregacoesVisiveis.map(async (congregacao) => {
          const { count } = await supabase
            .from("igreja_membros")
            .select("id", { count: "exact", head: true })
            .eq("congregacao_id", congregacao.id);

          return {
            id: congregacao.id,
            nome: congregacao.nome,
            totalMembros: count || 0,
          };
        })
      );

      setCongregacoes(congregacoesComTotais);
      setTotalCongregacoes(congregacoesComTotais.length);

      await carregarEventos();
      setCarregando(false);
    }

    carregarDashboard();
  }, [router, supabase]);

  function limparFormularioEvento() {
    setTitulo("");
    setDescricao("");
    setDataEvento("");
    setHorario("");
    setLocal("");
    setBanner(null);
    setBannerAtual("");
    setEventoEditando(null);
  }

  function abrirNovoEvento() {
    limparFormularioEvento();
    setModalEvento(true);
  }

  function abrirEdicao(evento: Evento) {
    setEventoEditando(evento.id);
    setTitulo(evento.titulo);
    setDescricao(evento.descricao || "");
    setDataEvento(evento.data_evento);
    setHorario(evento.horario?.slice(0, 5) || "");
    setLocal(evento.local || "");
    setBannerAtual(evento.banner_url || "");
    setBanner(null);
    setModalEvento(true);
  }

  async function salvarEvento(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!podeGerenciarEventos) return;

    if (banner && !["image/jpeg", "image/png"].includes(banner.type)) {
      alert("Escolha uma imagem JPG ou PNG.");
      return;
    }

    if (banner && banner.size > 5 * 1024 * 1024) {
      alert("O banner deve ter no máximo 5 MB.");
      return;
    }

    setSalvandoEvento(true);

    try {
      let bannerUrl = bannerAtual;

      if (banner) {
        const nomeArquivo = `${Date.now()}-${banner.name
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-zA-Z0-9.-]/g, "-")}`;

        const { error: uploadError } = await supabase.storage
          .from("igreja-banners")
          .upload(nomeArquivo, banner, {
            contentType: banner.type,
            upsert: false,
          });

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from("igreja-banners")
          .getPublicUrl(nomeArquivo);

        bannerUrl = urlData.publicUrl;
      }

      const dadosEvento = {
        titulo: titulo.trim(),
        descricao: descricao.trim() || null,
        data_evento: dataEvento,
        horario: horario || null,
        local: local.trim() || null,
        banner_url: bannerUrl || null,
      };

      if (eventoEditando) {
        const { error } = await supabase
          .from("igreja_eventos")
          .update(dadosEvento)
          .eq("id", eventoEditando);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("igreja_eventos")
          .insert(dadosEvento);

        if (error) throw error;
      }

      await carregarEventos();
      setModalEvento(false);
      limparFormularioEvento();
      alert("Aviso salvo com sucesso!");
    } catch (error: unknown) {
      console.error("Erro ao salvar evento:", error);
      alert("Não foi possível salvar o aviso. Verifique as permissões e tente novamente.");
    } finally {
      setSalvandoEvento(false);
    }
  }

  async function excluirEvento(evento: Evento) {
    if (!podeGerenciarEventos) return;

    const confirmar = window.confirm(
      `Deseja realmente excluir o aviso "${evento.titulo}"?`
    );

    if (!confirmar) return;

    setExcluindoEvento(evento.id);

    try {
      const { error } = await supabase
        .from("igreja_eventos")
        .delete()
        .eq("id", evento.id);

      if (error) throw error;

      if (evento.banner_url) {
        const marcador = "/igreja-banners/";
        const posicao = evento.banner_url.indexOf(marcador);

        if (posicao !== -1) {
          const caminho = decodeURIComponent(
            evento.banner_url.substring(posicao + marcador.length)
          );

          await supabase.storage
            .from("igreja-banners")
            .remove([caminho]);
        }
      }

      await carregarEventos();
      alert("Aviso excluído com sucesso!");
    } catch (error) {
      console.error("Erro ao excluir evento:", error);
      alert("Não foi possível excluir o aviso.");
    } finally {
      setExcluindoEvento(null);
    }
  }

  if (carregando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F4F6FA]">
        <div className="text-center">
          <Loader2 className="mx-auto animate-spin text-blue-950" size={38} />
          <p className="mt-4 text-sm font-medium text-slate-500">
            Preparando seu painel...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F4F6FA]">
      <header className="border-b border-slate-200/80 bg-white px-5 py-5 shadow-sm sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-md">
    <Image
      src="/logo-igreja.webp"
      alt="Logo oficial da Assembleia de Deus Madureira"
      width={683}
      height={376}
      priority
      className="h-full w-full object-contain"
    />
  </div>

  <div>
    <h1 className="text-base font-bold text-[#142B50] sm:text-lg">
      Assembleia de Deus
    </h1>
    <p className="text-xs font-semibold tracking-[0.18em] text-amber-600">
      MADUREIRA
    </p>
  </div>
</div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <section className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-r from-[#142B50] to-[#1D4778] p-7 text-white shadow-xl sm:p-9">
          <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full border-[35px] border-white/[0.04]" />
          <div className="absolute -bottom-28 right-40 h-64 w-64 rounded-full bg-amber-300/[0.06] blur-2xl" />

          <div className="relative z-10">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
              <Sparkles size={15} />
              Painel administrativo
            </div>
            <h2 className="mt-4 text-2xl font-bold sm:text-3xl">
              Bem-vindo, {nome}!
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100/80">
              {acessoSede
                ? "Aqui você acompanha e administra todas as congregações da igreja."
                : "Aqui você acompanha e gerencia os membros da sua congregação."}
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-300/10 px-4 py-2">
              <ShieldCheck size={16} className="text-amber-300" />
              <span className="text-[11px] font-bold tracking-wider text-amber-100">
                {acessoSede ? "ADMINISTRAÇÃO DA SEDE" : "ADMINISTRAÇÃO LOCAL"}
              </span>
            </div>
          </div>
        </section>

        {erro && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {erro}
          </div>
        )}

        {/* QUADRO DE AVISOS */}
        <section className="mb-9 overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
                <CalendarDays size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#142B50]">
                  Quadro de avisos
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Fique por dentro dos próximos eventos da igreja
                </p>
              </div>
            </div>

            {podeGerenciarEventos && (
              <button
                onClick={abrirNovoEvento}
                className="flex items-center gap-2 rounded-xl bg-[#142B50] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1D4778]"
              >
                <ImagePlus size={18} />
                Novo aviso
              </button>
            )}
          </div>

          {eventos.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
              <CalendarDays className="mx-auto text-slate-400" size={35} />
              <p className="mt-3 font-semibold text-slate-700">
                Nenhum evento anunciado
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Os próximos avisos da igreja aparecerão aqui.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              {eventos.map((evento) => (
                <article
                  key={evento.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                >
                  {evento.banner_url ? (
                    <div className="relative aspect-[16/7] w-full bg-slate-100">
                      <Image
                        src={evento.banner_url}
                        alt={`Banner: ${evento.titulo}`}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex aspect-[16/7] items-center justify-center bg-gradient-to-r from-[#142B50] to-[#1D4778] text-amber-300">
                      <Church size={45} />
                    </div>
                  )}

                  <div className="p-5">
                    <h4 className="text-lg font-bold text-[#142B50]">
                      {evento.titulo}
                    </h4>

                    {evento.descricao && (
                      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">
                        {evento.descricao}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                      <span className="flex items-center gap-1.5">
                        <CalendarDays size={15} className="text-amber-600" />
                        {new Date(`${evento.data_evento}T12:00:00`).toLocaleDateString("pt-BR")}
                      </span>
                      {evento.horario && (
                        <span className="flex items-center gap-1.5">
                          <Clock size={15} className="text-amber-600" />
                          {evento.horario.slice(0, 5)}
                        </span>
                      )}
                      {evento.local && (
                        <span className="flex items-center gap-1.5">
                          <MapPin size={15} className="text-amber-600" />
                          {evento.local}
                        </span>
                      )}
                    </div>

                    {podeGerenciarEventos && (
                      <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
                        <button
                          onClick={() => abrirEdicao(evento)}
                          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-50 py-2.5 text-sm font-semibold text-blue-900 transition hover:bg-blue-100"
                        >
                          <Pencil size={15} />
                          Editar
                        </button>
                        <button
                          onClick={() => excluirEvento(evento)}
                          disabled={excluindoEvento === evento.id}
                          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-50 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                        >
                          {excluindoEvento === evento.id ? (
                            <Loader2 size={15} className="animate-spin" />
                          ) : (
                            <Trash2 size={15} />
                          )}
                          Excluir
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* INDICADORES */}
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Total de membros</p>
                <p className="mt-3 text-4xl font-bold tracking-tight text-[#142B50]">
                  {totalMembros}
                </p>
                <p className="mt-2 text-xs text-slate-400">Membros cadastrados</p>
              </div>
              <div className="rounded-2xl bg-blue-50 p-4 text-blue-900 transition group-hover:bg-[#142B50] group-hover:text-white">
                <Users size={27} />
              </div>
            </div>
          </div>

          {acessoSede && (
            <div className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Congregações ativas</p>
                  <p className="mt-3 text-4xl font-bold tracking-tight text-[#142B50]">
                    {totalCongregacoes}
                  </p>
                  <p className="mt-2 text-xs text-slate-400">Unidades cadastradas</p>
                </div>
                <div className="rounded-2xl bg-amber-50 p-4 text-amber-700 transition group-hover:bg-amber-400 group-hover:text-[#142B50]">
                  <Church size={27} />
                </div>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Cadastro de membros</p>
                <p className="mt-3 text-xl font-bold text-[#142B50]">Gerenciar cadastros</p>
                <p className="mt-2 text-xs text-slate-400">Registre novos membros</p>
              </div>
              <div className="rounded-2xl bg-emerald-50 p-4 text-emerald-700">
                <UserPlus size={27} />
              </div>
            </div>
            <button
              onClick={() => router.push("/dashboard/membros/novo")}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#142B50] py-3 text-sm font-semibold text-white transition hover:bg-[#1D4778]"
            >
              Novo membro
              <ChevronRight size={17} />
            </button>
          </div>
        </section>

        {/* CONGREGAÇÕES */}
        <section className="mt-9 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3 text-[#142B50]">
                <Building2 size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#142B50]">
                  {acessoSede ? "Membros por congregação" : "Minha congregação"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Quantidade de membros cadastrados em cada unidade
                </p>
              </div>
            </div>
          </div>

          {congregacoes.length === 0 ? (
            <p className="mt-6 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
              Nenhuma congregação disponível para este usuário.
            </p>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {congregacoes.map((congregacao) => (
                <div
                  key={congregacao.id}
                  className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-5 transition duration-300 hover:-translate-y-1 hover:border-amber-300 hover:bg-white hover:shadow-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-[#142B50] p-3 text-amber-300 shadow-sm">
                      <Church size={23} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#142B50]">{congregacao.nome}</p>
                      <p className="mt-1 text-xs text-slate-500">Unidade cadastrada</p>
                    </div>
                  </div>
                  <div className="mt-5 flex items-end justify-between border-t border-slate-200 pt-4">
                    <div>
                      <p className="text-2xl font-bold text-[#142B50]">{congregacao.totalMembros}</p>
                      <p className="text-xs text-slate-500">Membros</p>
                    </div>
                    <button
                      onClick={() => router.push(`/dashboard/membros?congregacao_id=${congregacao.id}`)}
                      className="flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold text-[#142B50] transition hover:bg-blue-50"
                    >
                      Ver membros
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ACESSO RÁPIDO */}
        <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
              <LayoutDashboard size={23} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#142B50]">Acesso rápido</h3>
              <p className="text-sm text-slate-500">Acesse rapidamente as principais funções</p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <button
              onClick={() => router.push("/dashboard/membros")}
              className="group flex items-center gap-4 rounded-2xl border border-slate-200 p-5 text-left transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:bg-blue-50/50 hover:shadow-md"
            >
              <div className="rounded-xl bg-blue-50 p-3 text-blue-900 transition group-hover:bg-[#142B50] group-hover:text-white">
                <Users size={24} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-slate-800">Lista de membros</p>
                <p className="mt-1 text-xs text-slate-500">Consultar membros cadastrados</p>
              </div>
              <ChevronRight size={18} className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-900" />
            </button>

            {acessoSede && (
              <button
                onClick={() => router.push("/dashboard/membros")}
                className="group flex items-center gap-4 rounded-2xl border border-slate-200 p-5 text-left transition duration-300 hover:-translate-y-1 hover:border-amber-200 hover:bg-amber-50/50 hover:shadow-md"
              >
                <div className="rounded-xl bg-amber-50 p-3 text-amber-700 transition group-hover:bg-amber-400 group-hover:text-[#142B50]">
                  <Building2 size={24} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-800">Todos os membros</p>
                  <p className="mt-1 text-xs text-slate-500">Consultar membros de todas as unidades</p>
                </div>
                <ChevronRight size={18} className="text-slate-400 transition group-hover:translate-x-1" />
              </button>
            )}

            <button
              onClick={() => router.push("/dashboard/membros/novo")}
              className="group flex items-center gap-4 rounded-2xl border border-slate-200 p-5 text-left transition duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:bg-emerald-50/50 hover:shadow-md"
            >
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700 transition group-hover:bg-emerald-600 group-hover:text-white">
                <UserRound size={24} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-slate-800">Cadastrar membro</p>
                <p className="mt-1 text-xs text-slate-500">Registrar um novo membro</p>
              </div>
              <ChevronRight size={18} className="text-slate-400 transition group-hover:translate-x-1" />
            </button>

            {acessoSede && (
              <button
                onClick={() => router.push("/dashboard/usuarios")}
                className="group flex items-center gap-4 rounded-2xl border border-slate-200 p-5 text-left transition duration-300 hover:-translate-y-1 hover:border-purple-200 hover:bg-purple-50/50 hover:shadow-md"
              >
                <div className="rounded-xl bg-purple-50 p-3 text-purple-800 transition group-hover:bg-purple-700 group-hover:text-white">
                  <IdCard size={24} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-800">Gerenciar secretários</p>
                  <p className="mt-1 text-xs text-slate-500">Cadastrar secretários e liberar acessos</p>
                </div>
                <ChevronRight size={18} className="text-slate-400 transition group-hover:translate-x-1" />
              </button>
            )}
          </div>
        </section>

        {/* ADMINISTRAÇÃO DA SEDE */}
        {acessoSede && (
          <section className="mt-6 overflow-hidden rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50 to-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="rounded-2xl bg-amber-100 p-4 text-amber-800">
                  <Building2 size={27} />
                </div>
                <div>
                  <h3 className="font-bold text-[#142B50]">Administração das congregações</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Cadastre e gerencie as congregações da igreja.
                  </p>
                </div>
              </div>
              <button
                onClick={() => router.push("/dashboard/congregacoes")}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#142B50] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1D4778]"
              >
                Gerenciar congregações
                <ChevronRight size={17} />
              </button>
            </div>
          </section>
        )}

        <footer className="py-10 text-center">
          <p className="text-xs font-medium text-slate-400">Sistema de Gestão de Membros</p>
          <p className="mt-1 text-[11px] text-slate-400">Assembleia de Deus Madureira</p>
        </footer>
      </div>

      {/* MODAL DE CADASTRO E EDIÇÃO */}
      {modalEvento && podeGerenciarEventos && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4">
          <div className="my-auto w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#142B50] px-6 py-5 text-white">
              <div>
                <h3 className="text-lg font-bold">
                  {eventoEditando ? "Editar aviso" : "Cadastrar novo aviso"}
                </h3>
                <p className="mt-1 text-xs text-blue-100">
                  Preencha os dados e escolha o banner do evento.
                </p>
              </div>
              <button
                onClick={() => {
                  setModalEvento(false);
                  limparFormularioEvento();
                }}
                className="rounded-lg p-2 transition hover:bg-white/10"
                aria-label="Fechar"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={salvarEvento} className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700 bg-white text-slate-900 placeholder:text-slate-400">
                  Título do aviso *
                </label>
                <input
                  required
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ex.: Congresso de Jovens"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-900 focus:ring-2 focus:ring-blue-100 bg-white text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700 bg-white text-slate-900 placeholder:text-slate-400">
                  Descrição
                </label>
                <textarea
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  rows={3}
                  placeholder="Informações sobre o evento..."
                  className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-900 focus:ring-2 focus:ring-blue-100 bg-white text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2  bg-white text-slate-900 placeholder:text-slate-400 ">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Data do evento *
                  </label>
                  <input
                    required
                    type="date"
                    value={dataEvento}
                    onChange={(e) => setDataEvento(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-900"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Horário
                  </label>
                  <input
                    type="time"
                    value={horario}
                    onChange={(e) => setHorario(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700 bg-white text-slate-900 placeholder:text-slate-400">
                  Local
                </label>
                <input
                  value={local}
                  onChange={(e) => setLocal(e.target.value)}
                  placeholder="Local onde acontecerá o evento"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-900 bg-white text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700 bg-white text-slate-900 placeholder:text-slate-400">
                  Banner do evento (JPG ou PNG)
                </label>

                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-blue-800 hover:bg-blue-50">
                  <Upload className="mb-2 text-blue-900" size={28} />
                  <span className="text-sm font-semibold text-slate-700">
                    {banner ? banner.name : "Clique para escolher uma imagem"}
                  </span>
                  <span className="mt-1 text-xs text-slate-500">
                    JPG ou PNG • Até 5 MB
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    className="hidden"
                    onChange={(e) => setBanner(e.target.files?.[0] || null)}
                  />
                </label>

                {bannerAtual && !banner && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 ">
                    <img
                      src={bannerAtual}
                      alt="Banner atual"
                      className="max-h-40 w-full object-cover"
                    />
                    <p className="bg-slate-50 px-3 py-2 text-xs text-slate-500">
                      Banner atual. Selecione outro para substituí-lo.
                    </p>
                  </div>
                )}

                {banner && (
                  <p className="mt-2 text-xs font-medium text-emerald-700">
                    Imagem selecionada: {banner.name}
                  </p>
                )}
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setModalEvento(false);
                    limparFormularioEvento();
                  }}
                  className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoEvento}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#142B50] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1D4778] disabled:opacity-60"
                >
                  {salvandoEvento ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    <>
                      <Upload size={17} />
                      Salvar aviso
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
