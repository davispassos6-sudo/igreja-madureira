
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import {
  Users,
  ArrowLeft,
  UserPlus,
  Loader2,
  ShieldCheck,
} from "lucide-react";

type Congregacao = {
  id: string;
  nome: string;
};

export default function UsuariosPage() {
  const [supabase] = useState(() => createClient());
  const router = useRouter();

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [congregacoes, setCongregacoes] = useState<Congregacao[]>([]);

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [congregacaoId, setCongregacaoId] = useState("");

  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregar() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/");
        return;
      }

      const { data: perfil, error: perfilError } = await supabase
        .from("igreja_usuarios")
        .select("papel, ativo, nivel_acesso")
        .eq("user_id", user.id)
        .single();

      if (
        perfilError ||
        !perfil ||
        !perfil.ativo ||
        perfil.papel !== "admin" ||
        perfil.nivel_acesso !== "sede"
      ) {
        router.replace("/dashboard");
        return;
      }

      const { data, error } = await supabase
        .from("igreja_congregacoes")
        .select("id, nome")
        .eq("ativo", true)
        .order("nome");

      if (error) {
        setErro("Não foi possível carregar as congregações.");
      } else {
        setCongregacoes(data || []);
      }

      setCarregando(false);
    }

    carregar();
  }, [supabase, router]);

  async function cadastrarUsuario(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setErro("");
    setMensagem("");

    if (!nome.trim() || !email.trim() || !senha || !congregacaoId) {
      setErro("Preencha todos os campos.");
      return;
    }

    if (senha.length < 8) {
      setErro("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }

    setSalvando(true);

    try {
      const response = await fetch("/api/usuarios", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nome,
          email,
          senha,
          congregacao_id: congregacaoId,
        }),
      });

      const resultado = await response.json();

      if (!response.ok) {
        throw new Error(resultado.error || "Erro ao cadastrar usuário.");
      }

      setMensagem("Secretário cadastrado com sucesso!");
      setNome("");
      setEmail("");
      setSenha("");
      setCongregacaoId("");
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível cadastrar o usuário."
      );
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="animate-spin" size={32} />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-3xl">
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-6 flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-700"
        >
          <ArrowLeft size={18} />
          Voltar ao painel
        </button>

        <div className="mb-8 flex items-center gap-4">
          <div className="rounded-2xl bg-blue-100 p-4 text-blue-700">
            <Users size={30} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Gerenciamento de usuários
            </h1>
            <p className="text-sm text-slate-500">
              Cadastre os secretários das congregações.
            </p>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm text-gray-900 placeholder:text-gray-400 " >
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
              <UserPlus size={23} />
            </div>

            <div>
              <h2 className="font-semibold text-slate-900 text-gray-900 placeholder:text-gray-400 ">
                Novo secretário
              </h2>
              <p className="text-sm text-slate-500">
                Crie o acesso individual do secretário.
              </p>
            </div>
          </div>

          <form onSubmit={cadastrarUsuario} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 text-gray-900 placeholder:text-gray-400 ">
                Nome completo
              </label>
              <input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Nome do secretário"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-gray-900 placeholder:text-gray-400 "
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 text-gray-900 placeholder:text-gray-400">
                E-mail de acesso
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="secretario@email.com"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-gray-900 placeholder:text-gray-400"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 text-gray-900 placeholder:text-gray-400 ">
                Senha inicial
              </label>
              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Mínimo de 8 caracteres"
                minLength={8}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-gray-900 placeholder:text-gray-400"
                required
              />
              <p className="mt-1 text-xs text-slate-500">
                Informe a senha inicial ao secretário por um canal seguro.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 text-gray-900 placeholder:text-gray-400">
                Congregação
              </label>
              <select
                value={congregacaoId}
                onChange={(e) => setCongregacaoId(e.target.value)} 
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-gray-900 placeholder:text-gray-400"
                required
              >
                <option value="">Selecione a congregação</option>
                {congregacoes.map((congregacao) => (
                  <option key={congregacao.id} value={congregacao.id}>
                    {congregacao.nome}
                  </option>
                ))}
              </select>
            </div>

            {erro && (
              <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700 text-gray-900 placeholder:text-gray-400" >
                {erro}
              </div>
            )}

            {mensagem && (
              <div className="rounded-xl bg-green-50 p-3 text-sm text-green-700 text-gray-900 placeholder:text-gray-400">
                {mensagem}
              </div>
            )}

            <button
              type="submit"
              disabled={salvando}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 text-gray-900 placeholder:text-gray-400"
            >
              {salvando ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Cadastrando...
                </>
              ) : (
                <>
                  <UserPlus size={19} />
                  Cadastrar secretário
                </>
              )}
            </button>
          </form>
        </section>

        <div className="mt-5 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900 text-gray-900 placeholder:text-gray-400">
          <ShieldCheck size={22} className="shrink-0" />
          <p>
            Cada secretário terá acesso vinculado à congregação selecionada.
            O acesso será individual, com seu próprio e-mail e senha.
          </p>
        </div>
      </div>
    </main>
  );
}
