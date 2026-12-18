
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowLeft,
  UserRound,
  Loader2,
  Pencil,
  Church,
  MapPin,
  CalendarDays,
  IdCard,
} from "lucide-react";

type Membro = {
  id: string;
  nome_completo: string;
  data_nascimento: string | null;
  telefone: string | null;
  email: string | null;
  endereco: string | null;
  bairro: string | null;
  cidade: string | null;
  conjuge: string | null;
  data_batismo: string | null;
  cargo: string | null;
  observacoes: string | null;
  congregacao_id: string | null;
};

function DetalhesMembroConteudo() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [membro, setMembro] = useState<Membro | null>(null);
  const [congregacao, setCongregacao] = useState("Não informada");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregarMembro() {
      const supabase = createClient();

      const { data: auth } = await supabase.auth.getUser();

      if (!auth.user) {
        router.replace("/");
        return;
      }

      const { data, error } = await supabase
        .from("igreja_membros")
        .select("*")
        .eq("id", id)
        .single();

      if (error || !data) {
        console.error("Erro ao carregar membro:", error);
        setErro("Não foi possível encontrar os dados deste membro.");
        setCarregando(false);
        return;
      }

      setMembro(data as Membro);

      if (data.congregacao_id) {
        const { data: unidade } = await supabase
          .from("igreja_congregacoes")
          .select("nome")
          .eq("id", data.congregacao_id)
          .single();

        if (unidade) {
          setCongregacao(unidade.nome);
        }
      }

      setCarregando(false);
    }

    if (id) carregarMembro();
  }, [id, router]);

  function formatarData(data: string | null) {
    if (!data) return "Não informado";

    return new Date(data + "T00:00:00").toLocaleDateString("pt-BR");
  }

  function Campo({
    titulo,
    valor,
  }: {
    titulo: string;
    valor: string | null;
  }) {
    return (
      <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 transition hover:border-amber-200 hover:bg-amber-50/30">
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
          {titulo}
        </p>

        <p className="break-words text-sm font-semibold text-slate-800">
          {valor || "Não informado"}
        </p>
      </div>
    );
  }

  if (carregando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="text-center">
          <Loader2 className="mx-auto animate-spin text-blue-950" size={34} />
          <p className="mt-3 font-semibold text-slate-600">
            Carregando ficha do membro...
          </p>
        </div>
      </main>
    );
  }

  if (erro || !membro) {
    return (
      <main className="min-h-screen bg-slate-100">
        <header className="bg-blue-950 px-6 py-6 text-white">
          <h1 className="text-xl font-bold">Assembleia de Deus</h1>
          <p className="text-sm text-blue-200">Madureira</p>
        </header>

        <div className="mx-auto max-w-4xl px-5 py-10">
          <div className="rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
            <p className="font-semibold text-red-700">
              {erro || "Membro não encontrado."}
            </p>

            <button
              onClick={() => router.push("/dashboard/membros")}
              className="mt-5 rounded-xl bg-blue-950 px-5 py-3 font-semibold text-white hover:bg-blue-900"
            >
              Voltar para membros
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">
      {/* Cabeçalho */}
      <header className="relative overflow-hidden bg-gradient-to-r from-slate-950 via-blue-950 to-blue-900 px-6 py-7 text-white shadow-lg">
        <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full border-[35px] border-white/5" />

        <div className="relative mx-auto flex max-w-5xl items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-400/10 text-amber-300">
            <Church size={29} />
          </div>

          <div>
            <h1 className="text-xl font-bold">
              Assembleia de Deus
            </h1>
            <p className="text-sm text-blue-200">
              Madureira • Gestão de membros
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <button
          onClick={() => router.push("/dashboard/membros")}
          className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-blue-950"
        >
          <ArrowLeft size={18} />
          Voltar para membros
        </button>

        {/* Identificação do membro */}
        <div className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="h-2 bg-gradient-to-r from-blue-950 via-blue-800 to-amber-500" />

          <div className="flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-950 text-white shadow-lg shadow-blue-950/20">
                <UserRound size={34} />
              </div>

              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-widest text-amber-600">
                  Ficha individual
                </p>

                <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                  {membro.nome_completo}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {congregacao}
                </p>
              </div>
            </div>

            <button
              onClick={() =>
                router.push(`/dashboard/membros/${membro.id}/editar`)
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-950 to-blue-800 px-5 py-3 font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <Pencil size={17} />
              Editar cadastro
            </button>
          </div>
        </div>

        {/* Informações */}
        <div className="space-y-6">
          {/* Dados pessoais */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-6 py-5 sm:px-8">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-950">
                  <UserRound size={21} />
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">
                    Dados pessoais
                  </h3>
                  <p className="text-xs text-slate-500">
                    Informações pessoais e de contato
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
              <Campo
                titulo="Nome completo"
                valor={membro.nome_completo}
              />

              <Campo
                titulo="Data de nascimento"
                valor={formatarData(membro.data_nascimento)}
              />

              <Campo
                titulo="Telefone"
                valor={membro.telefone}
              />

              <Campo
                titulo="E-mail"
                valor={membro.email}
              />

              <div className="sm:col-span-2">
                <Campo
                  titulo="Endereço"
                  valor={membro.endereco}
                />
              </div>

              <div>
                <Campo
                  titulo="Bairro"
                  valor={membro.bairro}
                />
              </div>

              <div>
                <Campo
                  titulo="Cidade"
                  valor={membro.cidade}
                />
              </div>

              <div className="sm:col-span-2">
                <Campo
                  titulo="Cônjuge"
                  valor={membro.conjuge}
                />
              </div>
            </div>
          </section>

          {/* Dados da igreja */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-6 py-5 sm:px-8">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <IdCard size={21} />
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">
                    Dados da igreja
                  </h3>
                  <p className="text-xs text-slate-500">
                    Informações relacionadas à vida eclesiástica
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
              <Campo
                titulo="Data de batismo"
                valor={formatarData(membro.data_batismo)}
              />

              <Campo
                titulo="Cargo"
                valor={membro.cargo}
              />

              <div className="sm:col-span-2">
                <Campo
                  titulo="Congregação"
                  valor={congregacao}
                />
              </div>

              <div className="sm:col-span-2">
                <Campo
                  titulo="Observações"
                  valor={membro.observacoes}
                />
              </div>
            </div>
          </section>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Assembleia de Deus Madureira • Sistema de Gestão
        </p>
      </div>
    </main>
  );
}

export default function DetalhesMembroPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-100">
          <div className="text-center">
            <Loader2 className="mx-auto animate-spin text-blue-950" size={32} />
            <p className="mt-3 font-semibold text-slate-600">
              Carregando ficha do membro...
            </p>
          </div>
        </main>
      }
    >
      <DetalhesMembroConteudo />
    </Suspense>
  );
}
