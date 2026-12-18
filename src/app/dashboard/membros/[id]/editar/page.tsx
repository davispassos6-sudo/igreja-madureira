
"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Congregacao = {
  id: string;
  nome: string;
};

function EditarMembroConteudo() {
  const params = useParams();
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const id = params.id as string;

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const [congregacoes, setCongregacoes] = useState<Congregacao[]>([]);
  const [congregacaoId, setCongregacaoId] = useState("");
  const [nivelAcesso, setNivelAcesso] = useState("");

  const [form, setForm] = useState({
    nome_completo: "",
    data_nascimento: "",
    telefone: "",
    email: "",
    endereco: "",
    bairro: "",
    cidade: "",
    conjuge: "",
    data_batismo: "",
    cargo: "",
    observacoes: "",
  });

  useEffect(() => {
    async function carregarDados() {
      setErro("");

      const { data: auth, error: authError } =
        await supabase.auth.getUser();

      if (authError || !auth.user) {
        setErro("Sua sessão expirou. Faça login novamente.");
        setCarregando(false);
        return;
      }

      const { data: usuario, error: usuarioError } = await supabase
        .from("igreja_usuarios")
        .select("papel, ativo, congregacao_id, nivel_acesso")
        .eq("user_id", auth.user.id)
        .single();

      if (usuarioError || !usuario || !usuario.ativo) {
        setErro("Não foi possível identificar seu acesso ao sistema.");
        setCarregando(false);
        return;
      }

      if (!["admin", "secretaria"].includes(usuario.papel)) {
        setErro("Você não tem autorização para editar membros.");
        setCarregando(false);
        return;
      }

      const nivel = usuario.nivel_acesso || "local";
      setNivelAcesso(nivel);

      const { data: membro, error: membroError } = await supabase
        .from("igreja_membros")
        .select(
          "nome_completo, data_nascimento, telefone, email, endereco, bairro, cidade, conjuge, data_batismo, cargo, observacoes, congregacao_id"
        )
        .eq("id", id)
        .single();

      if (membroError || !membro) {
        setErro("Não foi possível carregar os dados do membro.");
        setCarregando(false);
        return;
      }

      const { data: lista, error: congregacoesError } = await supabase
        .from("igreja_congregacoes")
        .select("id, nome")
        .eq("ativo", true)
        .order("nome");

      if (congregacoesError) {
        setErro(
          "Erro ao carregar congregações: " +
            congregacoesError.message
        );
        setCarregando(false);
        return;
      }

      setCongregacoes(lista || []);

      if (nivel === "sede") {
        setCongregacaoId(membro.congregacao_id || "");
      } else {
        if (!usuario.congregacao_id) {
          setErro("Seu usuário não está vinculado a uma congregação.");
          setCarregando(false);
          return;
        }

        if (membro.congregacao_id !== usuario.congregacao_id) {
          setErro("Este membro não pertence à sua congregação.");
          setCarregando(false);
          return;
        }

        setCongregacaoId(usuario.congregacao_id);
      }

      setForm({
        nome_completo: membro.nome_completo || "",
        data_nascimento: membro.data_nascimento || "",
        telefone: membro.telefone || "",
        email: membro.email || "",
        endereco: membro.endereco || "",
        bairro: membro.bairro || "",
        cidade: membro.cidade || "",
        conjuge: membro.conjuge || "",
        data_batismo: membro.data_batismo || "",
        cargo: membro.cargo || "",
        observacoes: membro.observacoes || "",
      });

      setCarregando(false);
    }

    carregarDados();
  }, [id, supabase]);

  function atualizarCampo(campo: keyof typeof form, valor: string) {
    setForm((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  }

  async function salvarAlteracoes(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setSalvando(true);
    setErro("");

    if (!congregacaoId) {
      setErro("Selecione uma congregação.");
      setSalvando(false);
      return;
    }

    const { error } = await supabase
      .from("igreja_membros")
      .update({
        nome_completo: form.nome_completo,
        data_nascimento: form.data_nascimento || null,
        telefone: form.telefone || null,
        email: form.email || null,
        endereco: form.endereco || null,
        bairro: form.bairro || null,
        cidade: form.cidade || null,
        conjuge: form.conjuge || null,
        data_batismo: form.data_batismo || null,
        cargo: form.cargo || null,
        observacoes: form.observacoes || null,
        congregacao_id: congregacaoId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    setSalvando(false);

    if (error) {
      setErro("Erro ao salvar as alterações: " + error.message);
      return;
    }

    router.push(`/dashboard/membros/${id}`);
    router.refresh();
  }

  const campo =
    "w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-800/10";

  const rotulo =
    "mb-2 block text-sm font-semibold text-slate-800";

  if (carregando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F4F6FA]">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-950 border-t-amber-400" />
          <p className="mt-4 font-semibold text-blue-950">
            Carregando dados do membro...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F4F6FA] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl">

        <button
          type="button"
          onClick={() => router.back()}
          className="mb-5 text-sm font-semibold text-blue-900 transition hover:text-amber-600"
        >
          ← Voltar
        </button>

        <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">

          <div className="border-b border-slate-100 px-6 py-6 sm:px-8">
            <h1 className="text-2xl font-bold text-slate-900">
              Editar membro
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Atualize as informações do membro da igreja.
            </p>
          </div>

          <form
            onSubmit={salvarAlteracoes}
            className="space-y-8 p-6 sm:p-8"
          >

            {erro && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {erro}
              </div>
            )}

            {/* CONGREGAÇÃO */}
            <section>
              <h2 className="mb-5 border-b border-slate-100 pb-3 text-lg font-bold text-blue-950">
                Congregação
              </h2>

              <div>
                <label className={rotulo}>
                  Congregação *
                </label>

                {nivelAcesso === "sede" ? (
                  <select
                    required
                    value={congregacaoId}
                    onChange={(e) =>
                      setCongregacaoId(e.target.value)
                    }
                    className={campo}
                  >
                    <option value="">
                      Selecione a congregação
                    </option>

                    {congregacoes.map((congregacao) => (
                      <option
                        key={congregacao.id}
                        value={congregacao.id}
                      >
                        {congregacao.nome}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    readOnly
                    value={
                      congregacoes.find(
                        (c) => c.id === congregacaoId
                      )?.nome || "Sua congregação"
                    }
                    className={`${campo} bg-slate-100`}
                  />
                )}
              </div>
            </section>

            {/* DADOS PESSOAIS */}
            <section>
              <h2 className="mb-5 border-b border-slate-100 pb-3 text-lg font-bold text-blue-950">
                Dados pessoais
              </h2>

              <div className="space-y-5">

                <div>
                  <label className={rotulo}>
                    Nome completo *
                  </label>
                  <input
                    required
                    value={form.nome_completo}
                    onChange={(e) =>
                      atualizarCampo("nome_completo", e.target.value)
                    }
                    className={campo}
                  />
                </div>

                <div>
                  <label className={rotulo}>
                    Data de nascimento
                  </label>
                  <input
                    type="date"
                    value={form.data_nascimento}
                    onChange={(e) =>
                      atualizarCampo("data_nascimento", e.target.value)
                    }
                    className={campo}
                  />
                </div>

                <div>
                  <label className={rotulo}>
                    Telefone
                  </label>
                  <input
                    value={form.telefone}
                    onChange={(e) =>
                      atualizarCampo("telefone", e.target.value)
                    }
                    className={campo}
                  />
                </div>

                <div>
                  <label className={rotulo}>
                    E-mail
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      atualizarCampo("email", e.target.value)
                    }
                    className={campo}
                  />
                </div>

                <div>
                  <label className={rotulo}>
                    Endereço
                  </label>
                  <input
                    value={form.endereco}
                    onChange={(e) =>
                      atualizarCampo("endereco", e.target.value)
                    }
                    className={campo}
                  />
                </div>

                <div>
                  <label className={rotulo}>
                    Bairro
                  </label>
                  <input
                    value={form.bairro}
                    onChange={(e) =>
                      atualizarCampo("bairro", e.target.value)
                    }
                    placeholder="Digite o bairro"
                    className={campo}
                  />
                </div>

                <div>
                  <label className={rotulo}>
                    Cidade
                  </label>
                  <input
                    value={form.cidade}
                    onChange={(e) =>
                      atualizarCampo("cidade", e.target.value)
                    }
                    placeholder="Digite a cidade"
                    className={campo}
                  />
                </div>

                <div>
                  <label className={rotulo}>
                    Cônjuge
                  </label>
                  <input
                    value={form.conjuge}
                    onChange={(e) =>
                      atualizarCampo("conjuge", e.target.value)
                    }
                    className={campo}
                  />
                </div>

              </div>
            </section>

            {/* DADOS DA IGREJA */}
            <section>
              <h2 className="mb-5 border-b border-slate-100 pb-3 text-lg font-bold text-blue-950">
                Dados da igreja
              </h2>

              <div className="space-y-5">

                <div>
                  <label className={rotulo}>
                    Data de batismo
                  </label>
                  <input
                    type="date"
                    value={form.data_batismo}
                    onChange={(e) =>
                      atualizarCampo("data_batismo", e.target.value)
                    }
                    className={campo}
                  />
                </div>

                <div>
                  <label className={rotulo}>
                    Cargo
                  </label>
                  <input
                    value={form.cargo}
                    onChange={(e) =>
                      atualizarCampo("cargo", e.target.value)
                    }
                    className={campo}
                  />
                </div>

                <div>
                  <label className={rotulo}>
                    Observações
                  </label>
                  <textarea
                    rows={4}
                    value={form.observacoes}
                    onChange={(e) =>
                      atualizarCampo("observacoes", e.target.value)
                    }
                    placeholder="Digite observações sobre o membro..."
                    className={campo}
                  />
                </div>

              </div>
            </section>

            {/* BOTÃO */}
            <div className="border-t border-slate-100 pt-6">
              <button
                type="submit"
                disabled={salvando || !congregacaoId}
                className="w-full rounded-xl bg-gradient-to-r from-blue-950 to-blue-900 p-4 font-bold text-white shadow-lg transition hover:from-blue-900 hover:to-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {salvando
                  ? "Salvando alterações..."
                  : "Salvar alterações"}
              </button>
            </div>

          </form>
        </div>
      </div>
    </main>
  );
}

export default function EditarMembroPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F4F6FA]">
          <p className="font-semibold text-blue-950">
            Carregando página de edição...
          </p>
        </main>
      }
    >
      <EditarMembroConteudo />
    </Suspense>
  );
}
