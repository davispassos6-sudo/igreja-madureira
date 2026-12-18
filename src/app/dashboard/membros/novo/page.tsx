
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Loader2,
  UserRound,
  MapPin,
  CalendarDays,
  IdCard,
} from "lucide-react";

type Congregacao = {
  id: string;
  nome: string;
};

export default function NovoMembroPage() {
  const [supabase] = useState(() => createClient());
  const router = useRouter();

  const [nome, setNome] = useState("");
  const [nascimento, setNascimento] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [endereco, setEndereco] = useState("");
  const [bairro, setBairro] = useState("");
  const [cidade, setCidade] = useState("");
  const [conjuge, setConjuge] = useState("");
  const [batismo, setBatismo] = useState("");
  const [cargo, setCargo] = useState("");
  const [observacoes, setObservacoes] = useState("");

  const [congregacoes, setCongregacoes] = useState<Congregacao[]>([]);
  const [congregacaoId, setCongregacaoId] = useState("");
  const [nivelAcesso, setNivelAcesso] = useState("");
  const [carregandoPerfil, setCarregandoPerfil] = useState(true);

  const [carregando, setCarregando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregarDados() {
      setErro("");

      const { data: auth, error: authError } =
        await supabase.auth.getUser();

      if (authError || !auth.user) {
        setErro("Sua sessão expirou. Faça login novamente.");
        setCarregandoPerfil(false);
        return;
      }

      const { data: usuario, error: usuarioError } = await supabase
        .from("igreja_usuarios")
        .select("papel, ativo, congregacao_id, nivel_acesso")
        .eq("user_id", auth.user.id)
        .single();

      if (usuarioError || !usuario || !usuario.ativo) {
        setErro("Não foi possível identificar seu acesso ao sistema.");
        setCarregandoPerfil(false);
        return;
      }

      if (!["admin", "secretaria"].includes(usuario.papel)) {
        setErro("Você não tem autorização para cadastrar membros.");
        setCarregandoPerfil(false);
        return;
      }

      const nivel = usuario.nivel_acesso || "local";
      setNivelAcesso(nivel);

      const { data: lista, error: congregacoesError } = await supabase
        .from("igreja_congregacoes")
        .select("id, nome")
        .eq("ativo", true)
        .order("nome");

      if (congregacoesError) {
        setErro(
          "Não foi possível carregar as congregações: " +
            congregacoesError.message
        );
        setCarregandoPerfil(false);
        return;
      }

      setCongregacoes(lista || []);

      if (nivel === "sede") {
        if (lista && lista.length === 1) {
          setCongregacaoId(lista[0].id);
        }
      } else {
        if (!usuario.congregacao_id) {
          setErro("Seu usuário não está vinculado a uma congregação.");
          setCarregandoPerfil(false);
          return;
        }

        setCongregacaoId(usuario.congregacao_id);
      }

      setCarregandoPerfil(false);
    }

    carregarDados();
  }, [supabase]);

  async function salvarMembro(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setCarregando(true);
    setMensagem("");
    setErro("");

    if (!congregacaoId) {
      setErro("Selecione uma congregação para este membro.");
      setCarregando(false);
      return;
    }

    const { data: auth, error: authError } =
      await supabase.auth.getUser();

    if (authError || !auth.user) {
      setErro("Sua sessão expirou. Faça login novamente.");
      setCarregando(false);
      return;
    }

    const { error: insertError } = await supabase
      .from("igreja_membros")
      .insert({
        nome_completo: nome,
        data_nascimento: nascimento || null,
        telefone: telefone || null,
        email: email || null,
        endereco: endereco || null,
        bairro: bairro || null,
        cidade: cidade || null,
        conjuge: conjuge || null,
        data_batismo: batismo || null,
        cargo: cargo || null,
        observacoes: observacoes || null,
        congregacao_id: congregacaoId,
        created_by: auth.user.id,
      });

    if (insertError) {
      console.error("Erro ao cadastrar membro:", insertError);
      setErro("Não foi possível salvar o cadastro: " + insertError.message);
      setCarregando(false);
      return;
    }

    setMensagem("Membro cadastrado com sucesso!");

    setNome("");
    setNascimento("");
    setTelefone("");
    setEmail("");
    setEndereco("");
    setBairro("");
    setCidade("");
    setConjuge("");
    setBatismo("");
    setCargo("");
    setObservacoes("");

    if (nivelAcesso === "sede") {
      setCongregacaoId("");
    }

    setCarregando(false);
  }

  const campo =
    "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:ring-4 focus:ring-amber-500/10";

  const rotulo =
    "mb-2 block text-sm font-semibold text-slate-700";

  if (carregandoPerfil) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="text-center">
          <Loader2 className="mx-auto animate-spin text-blue-950" size={34} />
          <p className="mt-3 font-semibold text-slate-600">
            Carregando informações...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="relative overflow-hidden bg-gradient-to-r from-slate-950 via-blue-950 to-blue-900 px-6 py-7 text-white shadow-lg">
        <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full border-[35px] border-white/5" />

        <div className="relative mx-auto flex max-w-5xl items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border border-amber-400/30 bg-white p-1.5 shadow-lg">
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
          type="button"
          onClick={() => router.push("/dashboard")}
          className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-blue-950"
        >
          <ArrowLeft size={18} />
          Voltar ao painel
        </button>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-gradient-to-r from-white to-amber-50/40 px-6 py-7 sm:px-8">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-950 text-white">
                <UserRound size={24} />
              </div>

              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">
                  Cadastro de membro
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Preencha as informações pessoais e eclesiásticas.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={salvarMembro} className="space-y-8 p-6 sm:p-8">
            {erro && (
              <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm font-medium text-red-700">
                {erro}
              </div>
            )}

            {/* Congregação */}
            <section>
              <div className="mb-5 flex items-center gap-3 border-b border-slate-200 pb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                  <Image
                    src="/logo-igreja.webp"
                    alt=""
                    width={683}
                    height={376}
                    className="h-6 w-6 object-contain"
                  />
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">
                    Congregação
                  </h3>
                  <p className="text-xs text-slate-500">
                    Unidade à qual o membro pertence
                  </p>
                </div>
              </div>

              <label className={rotulo}>
                Congregação do membro *
              </label>

              {nivelAcesso === "sede" ? (
                <select
                  required
                  value={congregacaoId}
                  onChange={(e) => setCongregacaoId(e.target.value)}
                  className={campo}
                >
                  <option value="">Selecione a congregação</option>

                  {congregacoes.map((congregacao) => (
                    <option key={congregacao.id} value={congregacao.id}>
                      {congregacao.nome}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={
                    congregacoes.find((c) => c.id === congregacaoId)?.nome ||
                    "Sua congregação"
                  }
                  readOnly
                  className={`${campo} bg-slate-100`}
                />
              )}

              {nivelAcesso === "sede" && congregacoes.length === 0 && (
                <p className="mt-2 text-sm text-red-600">
                  Nenhuma congregação ativa foi encontrada.
                </p>
              )}
            </section>

            {/* Dados pessoais */}
            <section>
              <div className="mb-5 flex items-center gap-3 border-b border-slate-200 pb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-900">
                  <UserRound size={19} />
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

              <div className="space-y-5">
                <div>
                  <label className={rotulo}>Nome completo *</label>
                  <input
                    required
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Digite o nome completo"
                    className={campo}
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className={rotulo}>Data de nascimento</label>
                    <input
                      type="date"
                      value={nascimento}
                      onChange={(e) => setNascimento(e.target.value)}
                      className={campo}
                    />
                  </div>

                  <div>
                    <label className={rotulo}>Telefone</label>
                    <input
                      type="tel"
                      value={telefone}
                      onChange={(e) => setTelefone(e.target.value)}
                      placeholder="(00) 00000-0000"
                      className={campo}
                    />
                  </div>
                </div>

                <div>
                  <label className={rotulo}>E-mail</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@exemplo.com"
                    className={campo}
                  />
                </div>

                <div>
                  <label className={rotulo}>Endereço</label>
                  <input
                    value={endereco}
                    onChange={(e) => setEndereco(e.target.value)}
                    placeholder="Rua, avenida e número"
                    className={campo}
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className={rotulo}>Bairro</label>
                    <div className="relative">
                      <MapPin
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        value={bairro}
                        onChange={(e) => setBairro(e.target.value)}
                        placeholder="Nome do bairro"
                        className={`${campo} pl-11`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={rotulo}>Cidade</label>
                    <div className="relative">
                      <MapPin
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        value={cidade}
                        onChange={(e) => setCidade(e.target.value)}
                        placeholder="Nome da cidade"
                        className={`${campo} pl-11`}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className={rotulo}>Cônjuge</label>
                  <input
                    value={conjuge}
                    onChange={(e) => setConjuge(e.target.value)}
                    placeholder="Nome do cônjuge"
                    className={campo}
                  />
                </div>
              </div>
            </section>

            {/* Dados da igreja */}
            <section>
              <div className="mb-5 flex items-center gap-3 border-b border-slate-200 pb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                  <IdCard size={19} />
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

              <div className="space-y-5">
                <div>
                  <label className={rotulo}>Data de batismo</label>
                  <div className="relative">
                    <CalendarDays
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="date"
                      value={batismo}
                      onChange={(e) => setBatismo(e.target.value)}
                      className={`${campo} pl-11`}
                    />
                  </div>
                </div>

                <div>
                  <label className={rotulo}>Cargo</label>
                  <input
                    value={cargo}
                    onChange={(e) => setCargo(e.target.value)}
                    placeholder="Cargo na igreja"
                    className={campo}
                  />
                </div>

                <div>
                  <label className={rotulo}>Observações</label>
                  <textarea
                    rows={4}
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    placeholder="Informações adicionais sobre o membro..."
                    className={`${campo} resize-y`}
                  />
                </div>
              </div>
            </section>

            {mensagem && (
              <div className="rounded-xl border border-green-100 bg-green-50 p-4 text-sm font-semibold text-green-800">
                {mensagem}
              </div>
            )}

            <div className="border-t border-slate-100 pt-6">
              <button
                type="submit"
                disabled={carregando || !congregacaoId}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-950 to-blue-800 py-4 font-bold text-white shadow-lg shadow-blue-950/15 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
              >
                {carregando ? (
                  <>
                    <Loader2 className="animate-spin" size={20} />
                    Salvando cadastro...
                  </>
                ) : (
                  <>
                    <Save size={20} />
                    Salvar cadastro
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-slate-400">
          Assembleia de Deus Madureira • Sistema de Gestão
        </p>
      </div>
    </main>
  );
}
