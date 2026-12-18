
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import {
  Building2,
  Plus,
  Loader2,
  ArrowLeft,
  Church,
  Users,
  Power,
} from "lucide-react";

type Congregacao = {
  id: string;
  nome: string;
  ativo: boolean;
  totalMembros: number;
};

export default function CongregacoesPage() {
  const [supabase] = useState(() => createClient());
  const router = useRouter();

  const [congregacoes, setCongregacoes] = useState<Congregacao[]>([]);
  const [nome, setNome] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregar() {
      const { data: auth } = await supabase.auth.getUser();

      if (!auth.user) {
        router.replace("/");
        return;
      }

      const { data: usuario, error } = await supabase
        .from("igreja_usuarios")
        .select("papel, ativo, nivel_acesso")
        .eq("user_id", auth.user.id)
        .single();

      if (
        error ||
        !usuario ||
        !usuario.ativo ||
        usuario.papel !== "admin" ||
        usuario.nivel_acesso !== "sede"
      ) {
        router.replace("/dashboard");
        return;
      }

      await listarCongregacoes();
    }

    carregar();
  }, [router, supabase]);

  async function listarCongregacoes() {
    setErro("");

    const { data, error } = await supabase
      .from("igreja_congregacoes")
      .select("id, nome, ativo")
      .order("nome");

    if (error) {
      setErro("Não foi possível carregar as congregações.");
      setCarregando(false);
      return;
    }

    const lista = await Promise.all(
      (data || []).map(async (item) => {
        const { count } = await supabase
          .from("igreja_membros")
          .select("id", { count: "exact", head: true })
          .eq("congregacao_id", item.id);

        return {
          ...item,
          totalMembros: count || 0,
        };
      })
    );

    setCongregacoes(lista);
    setCarregando(false);
  }

  async function cadastrarCongregacao(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro("");
    setMensagem("");

    const nomeLimpo = nome.trim();

    if (!nomeLimpo) {
      setErro("Digite o nome da congregação.");
      return;
    }

    setSalvando(true);

    const { error } = await supabase
      .from("igreja_congregacoes")
      .insert({
        nome: nomeLimpo,
        ativo: true,
      });

    if (error) {
      setErro(
        "Não foi possível cadastrar. Verifique se já existe uma congregação com esse nome."
      );
      setSalvando(false);
      return;
    }

    setNome("");
    setMensagem("Congregação cadastrada com sucesso!");
    await listarCongregacoes();
    setSalvando(false);
  }

  async function alterarStatus(id: string, ativo: boolean) {
    setErro("");
    setMensagem("");

    const { error } = await supabase
      .from("igreja_congregacoes")
      .update({ ativo: !ativo })
      .eq("id", id);

    if (error) {
      setErro("Não foi possível alterar o status da congregação.");
      return;
    }

    setMensagem("Status atualizado com sucesso!");
    await listarCongregacoes();
  }

  if (carregando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        <Loader2 className="animate-spin text-blue-900" size={36} />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="bg-blue-950 px-6 py-5 text-white">
        <div className="mx-auto flex max-w-7xl items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 shadow-md">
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
            <h1 className="text-xl font-bold">Assembleia de Deus</h1>
            <p className="text-sm text-blue-200">Madureira</p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8">
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-6 flex items-center gap-2 text-sm font-semibold text-blue-900 hover:underline"
        >
          <ArrowLeft size={18} />
          Voltar ao painel
        </button>

        <div className="mb-8">
          <p className="text-sm font-semibold text-blue-800">
            ADMINISTRAÇÃO DA SEDE
          </p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900">
            Gerenciar congregações
          </h2>
          <p className="mt-2 text-slate-500">
            Cadastre e acompanhe as congregações da igreja.
          </p>
        </div>

        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-blue-100 p-3 text-blue-900">
              <Plus size={24} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">
                Nova congregação
              </h3>
              <p className="text-sm text-slate-500">
                Informe o nome da nova congregação.
              </p>
            </div>
          </div>

          <form
            onSubmit={cadastrarCongregacao}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Jardim das Flores"
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-blue-800"
            />

            <button
              type="submit"
              disabled={salvando}
              className="flex items-center justify-center gap-2 rounded-lg bg-blue-950 px-6 py-3 font-semibold text-white hover:bg-blue-900 disabled:opacity-60"
            >
              {salvando ? (
                <Loader2 className="animate-spin" size={18} />
              ) : (
                <Plus size={18} />
              )}
              Cadastrar
            </button>
          </form>

          {mensagem && (
            <p className="mt-4 text-sm font-medium text-green-700">
              {mensagem}
            </p>
          )}

          {erro && (
            <p className="mt-4 text-sm font-medium text-red-700">
              {erro}
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <Building2 className="text-blue-900" size={25} />
            <h3 className="text-lg font-bold text-slate-900">
              Congregações cadastradas ({congregacoes.length})
            </h3>
          </div>

          <div className="space-y-3">
            {congregacoes.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-blue-100 p-3 text-blue-900">
                    <Church size={22} />
                  </div>

                  <div>
                    <p className="font-semibold text-slate-900">
                      {item.nome}
                    </p>
                    <p className="flex items-center gap-1 text-sm text-slate-500">
                      <Users size={15} />
                      {item.totalMembros} membros
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      item.ativo
                        ? "bg-green-100 text-green-800"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {item.ativo ? "Ativa" : "Inativa"}
                  </span>

                  <button
                    onClick={() => alterarStatus(item.id, item.ativo)}
                    className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Power size={16} />
                    {item.ativo ? "Desativar" : "Ativar"}
                  </button>
                </div>
              </div>
            ))}

            {congregacoes.length === 0 && (
              <p className="py-8 text-center text-slate-500">
                Nenhuma congregação cadastrada.
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
