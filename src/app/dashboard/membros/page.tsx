
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  UserPlus,
  Search,
  Users,
  Loader2,
  Eye,
  Building2,
  IdCard,
  Church,
  Phone,
  Mail,
  Crown,
  UserRound,
} from "lucide-react";

type Membro = {
  id: string;
  nome_completo: string;
  telefone: string | null;
  email: string | null;
  cargo: string | null;
  congregacao_id: string | null;
};

type Congregacao = {
  id: string;
  nome: string;
};

export default function MembrosPage() {
  const [supabase] = useState(() => createClient());
  const router = useRouter();

  const [membros, setMembros] = useState<Membro[]>([]);
  const [congregacoes, setCongregacoes] = useState<Congregacao[]>([]);
  const [pesquisa, setPesquisa] = useState("");
  const [filtroCongregacao, setFiltroCongregacao] = useState<string | null>(null);
  const [nomeCongregacao, setNomeCongregacao] = useState("Todas as unidades");
  const [acessoSede, setAcessoSede] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const parametros = new URLSearchParams(window.location.search);
    setFiltroCongregacao(parametros.get("congregacao_id") || "");
  }, []);

  useEffect(() => {
    if (filtroCongregacao === null) return;

    async function carregarMembros() {
      setCarregando(true);
      setErro("");

      const { data: auth, error: authError } =
        await supabase.auth.getUser();

      if (authError || !auth.user) {
        router.replace("/");
        return;
      }

      const { data: usuario, error: usuarioError } = await supabase
        .from("igreja_usuarios")
        .select("papel, ativo, nivel_acesso, congregacao_id")
        .eq("user_id", auth.user.id)
        .single();

      if (
        usuarioError ||
        !usuario ||
        !usuario.ativo ||
        !["admin", "secretaria"].includes(usuario.papel)
      ) {
        router.replace("/");
        return;
      }

      const sede = usuario.nivel_acesso === "sede";
      setAcessoSede(sede);

      let congregacaoSelecionada = filtroCongregacao;

      if (!sede) {
        congregacaoSelecionada = usuario.congregacao_id || "";

        if (!congregacaoSelecionada) {
          setErro("Seu usuário não possui uma congregação vinculada.");
          setCarregando(false);
          return;
        }
      }

      if (sede) {
        const { data: lista, error: erroLista } = await supabase
          .from("igreja_congregacoes")
          .select("id, nome")
          .order("nome");

        if (erroLista) {
          setErro("Não foi possível carregar as congregações.");
          setCarregando(false);
          return;
        }

        setCongregacoes(lista || []);

        if (congregacaoSelecionada) {
          const selecionada = (lista || []).find(
            (item) => item.id === congregacaoSelecionada
          );

          if (!selecionada) {
            setErro("Congregação não encontrada.");
            setCarregando(false);
            return;
          }

          setNomeCongregacao(selecionada.nome);
        } else {
          setNomeCongregacao("Todas as unidades");
        }
      } else {
        const { data: unidade } = await supabase
          .from("igreja_congregacoes")
          .select("nome")
          .eq("id", congregacaoSelecionada)
          .single();

        setNomeCongregacao(unidade?.nome || "Minha congregação");
      }

      let consulta = supabase
        .from("igreja_membros")
        .select("id, nome_completo, telefone, email, cargo, congregacao_id")
        .order("nome_completo", { ascending: true });

      if (congregacaoSelecionada) {
        consulta = consulta.eq("congregacao_id", congregacaoSelecionada);
      }

      const { data, error } = await consulta;

      if (error) {
        console.error("Erro ao carregar membros:", error);
        setErro("Não foi possível carregar os membros.");
      } else {
        setMembros(data || []);
      }

      setCarregando(false);
    }

    carregarMembros();
  }, [filtroCongregacao, router, supabase]);

  function mudarCongregacao(id: string) {
    setFiltroCongregacao(id);

    if (id) {
      router.push(`/dashboard/membros?congregacao_id=${id}`);
    } else {
      router.push("/dashboard/membros");
    }
  }

  const membrosFiltrados = membros.filter((membro) =>
    membro.nome_completo
      .toLowerCase()
      .includes(pesquisa.toLowerCase())
  );

  function prioridade(membro: Membro, unidade: string) {
    const cargo = (membro.cargo || "").trim().toLowerCase();

    if (unidade.toLowerCase() === "sede") {
      if (cargo === "pastor presidente") return 0;
      if (cargo === "pastora presidente") return 1;
    } else {
      if (cargo === "pastor dirigente") return 0;
      if (cargo === "pastora dirigente") return 1;
    }

    if (cargo === "secretário(a) responsável") return 2;

    return 3;
  }

  const membrosOrdenados = [...membrosFiltrados].sort((a, b) => {
    const unidadeA =
      congregacoes.find((c) => c.id === a.congregacao_id)?.nome ||
      nomeCongregacao;

    const unidadeB =
      congregacoes.find((c) => c.id === b.congregacao_id)?.nome ||
      nomeCongregacao;

    const ordemUnidade = unidadeA.localeCompare(unidadeB, "pt-BR");

    if (ordemUnidade !== 0) return ordemUnidade;

    const ordemCargo =
      prioridade(a, unidadeA) - prioridade(b, unidadeB);

    if (ordemCargo !== 0) return ordemCargo;

    return a.nome_completo.localeCompare(b.nome_completo, "pt-BR");
  });

  return (
    <main className="min-h-screen bg-slate-100">
      {/* Cabeçalho */}
      <header className="relative overflow-hidden bg-gradient-to-r from-slate-950 via-blue-950 to-blue-900 px-6 py-7 text-white shadow-lg">
        <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full border-[35px] border-white/5" />

        <div className="relative mx-auto flex max-w-7xl items-center gap-4">
          {/* Logo oficial */}
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-amber-400/30 bg-white p-1.5 shadow-lg">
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
            <h1 className="text-xl font-bold tracking-wide">
              Assembleia de Deus
            </h1>
            <p className="text-sm text-blue-200">
              Madureira • Gestão de membros
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Voltar */}
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-7 inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-slate-600 transition hover:text-blue-950"
        >
          <ArrowLeft size={18} />
          Voltar ao painel
        </button>

        {/* Título e botão */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-amber-600">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              Administração
            </div>

            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
              Membros cadastrados
            </h2>

            <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
              <Building2 size={16} className="text-amber-600" />
              Unidade: {nomeCongregacao}
            </p>
          </div>

          <button
            onClick={() => router.push("/dashboard/membros/novo")}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-950 to-blue-800 px-6 py-3.5 font-bold text-white shadow-lg shadow-blue-950/15 transition hover:-translate-y-0.5 hover:shadow-xl"
          >
            <UserPlus size={19} />
            Novo membro
          </button>
        </div>

        {/* Filtro de congregação */}
        {acessoSede && (
          <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <label className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-700">
              <Building2 size={18} className="text-amber-600" />
              Selecionar congregação
            </label>

            <select
              value={filtroCongregacao || ""}
              onChange={(e) => mudarCongregacao(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-4 focus:ring-amber-500/10"
            >
              <option value="">Todas as unidades</option>

              {congregacoes.map((congregacao) => (
                <option key={congregacao.id} value={congregacao.id}>
                  {congregacao.nome}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Estatísticas */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="absolute -right-5 -top-5 h-28 w-28 rounded-full bg-blue-50" />

            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Total de membros
                </p>

                <p className="mt-2 text-4xl font-extrabold text-slate-900">
                  {carregando ? "—" : membros.length}
                </p>

                <p className="mt-2 text-xs text-slate-400">
                  Pessoas cadastradas nesta consulta
                </p>
              </div>

              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-950 text-white shadow-lg shadow-blue-950/20">
                <Users size={27} />
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="absolute -right-5 -top-5 h-28 w-28 rounded-full bg-amber-50" />

            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Resultado da pesquisa
                </p>

                <p className="mt-2 text-4xl font-extrabold text-slate-900">
                  {carregando ? "—" : membrosFiltrados.length}
                </p>

                <p className="mt-2 text-xs text-slate-400">
                  Membros encontrados
                </p>
              </div>

              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                <Search size={27} />
              </div>
            </div>
          </div>
        </div>

        {/* Lista */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Relação de membros
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Consulte os dados dos membros cadastrados.
                </p>
              </div>

              <span className="w-fit rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-900">
                {membrosFiltrados.length} registros
              </span>
            </div>

            <div className="relative mt-5">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                size={19}
              />

              <input
                value={pesquisa}
                onChange={(e) => setPesquisa(e.target.value)}
                placeholder="Pesquisar membro pelo nome..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:ring-4 focus:ring-amber-500/10"
              />
            </div>
          </div>

          <div className="p-4 sm:p-6">
            {carregando ? (
              <div className="flex flex-col items-center justify-center py-16">
                <Loader2 className="animate-spin text-blue-900" size={34} />
                <p className="mt-4 text-sm font-medium text-slate-500">
                  Carregando membros...
                </p>
              </div>
            ) : erro ? (
              <div className="rounded-xl border border-red-100 bg-red-50 p-5 text-sm font-medium text-red-700">
                {erro}
              </div>
            ) : membrosFiltrados.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <UserRound size={32} />
                </div>

                <p className="font-bold text-slate-800">
                  Nenhum membro encontrado
                </p>

                <p className="mt-2 max-w-sm text-sm text-slate-500">
                  Tente pesquisar por outro nome ou cadastre um novo membro.
                </p>

                {pesquisa && (
                  <button
                    onClick={() => setPesquisa("")}
                    className="mt-4 text-sm font-bold text-blue-900 hover:underline"
                  >
                    Limpar pesquisa
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-400">
                      <th className="px-4 py-4 font-bold">Membro</th>
                      <th className="px-4 py-4 font-bold">Telefone</th>
                      <th className="px-4 py-4 font-bold">E-mail</th>
                      <th className="px-4 py-4 font-bold">Cargo</th>
                      <th className="px-4 py-4 text-right font-bold">Ação</th>
                    </tr>
                  </thead>

                  <tbody>
                    {membrosOrdenados.map((membro) => {
                      const cargo = (membro.cargo || "")
                        .trim()
                        .toLowerCase();

                      const pastor =
                        cargo === "pastor presidente" ||
                        cargo === "pastora presidente" ||
                        cargo === "pastor dirigente" ||
                        cargo === "pastora dirigente";

                      const secretario =
                        cargo === "secretário(a) responsável";

                      return (
                        <tr
                          key={membro.id}
                          className={`border-b border-slate-100 transition last:border-0 ${
                            pastor
                              ? "bg-amber-50/70 hover:bg-amber-100/70"
                              : secretario
                              ? "bg-blue-50/70 hover:bg-blue-100/70"
                              : "hover:bg-slate-50"
                          }`}
                        >
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                  pastor
                                    ? "bg-amber-100 text-amber-700"
                                    : secretario
                                    ? "bg-blue-100 text-blue-800"
                                    : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                {pastor ? (
                                  <Crown size={19} />
                                ) : secretario ? (
                                  <IdCard size={19} />
                                ) : (
                                  <UserRound size={19} />
                                )}
                              </div>

                              <div>
                                <p className="font-bold text-slate-800">
                                  {membro.nome_completo}
                                </p>

                                {pastor && (
                                  <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                                    Liderança pastoral
                                  </span>
                                )}

                                {secretario && (
                                  <span className="mt-1 inline-block rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-800">
                                    Responsável
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-4 text-sm text-slate-600">
                            <span className="flex items-center gap-2">
                              <Phone size={15} className="text-slate-400" />
                              {membro.telefone || "—"}
                            </span>
                          </td>

                          <td className="px-4 py-4 text-sm text-slate-600">
                            <span className="flex items-center gap-2">
                              <Mail size={15} className="shrink-0 text-slate-400" />
                              {membro.email || "—"}
                            </span>
                          </td>

                          <td className="px-4 py-4">
                            <span className="text-sm font-semibold text-slate-600">
                              {membro.cargo || "—"}
                            </span>
                          </td>

                          <td className="px-4 py-4 text-right">
                            <button
                              onClick={() =>
                                router.push(`/dashboard/membros/${membro.id}`)
                              }
                              className="inline-flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3.5 py-2.5 text-sm font-bold text-blue-950 transition hover:border-blue-200 hover:bg-blue-950 hover:text-white"
                            >
                              <Eye size={16} />
                              Ver
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <p className="mt-5 text-center text-xs text-slate-400">
          Assembleia de Deus Madureira • Sistema de Gestão
        </p>
      </div>
    </main>
  );
}
