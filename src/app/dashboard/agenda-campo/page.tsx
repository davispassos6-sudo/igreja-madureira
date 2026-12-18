"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  X,
  Clock,
  MapPin,
  Loader2,
  CalendarCheck,
  Church,
  ImagePlus,
} from "lucide-react";

type Evento = {
  id: string;
  titulo: string;
  descricao: string | null;
  data_evento: string;
  horario: string | null;
  local: string | null;
  categoria: string | null;
  banner_url: string | null;
};

const meses = [
  "Janeiro", "Fevereiro", "Março", "Abril",
  "Maio", "Junho", "Julho", "Agosto",
  "Setembro", "Outubro", "Novembro", "Dezembro",
];

const categorias = [
  "Evento",
  "Culto",
  "Congresso",
  "Reunião",
  "Confraternização",
  "Assembleia",
  "Outro",
];

const dataHoje = () => {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
};

const dataBonita = (data: string) => {
  if (!data) return "";
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
};

export default function AgendaCampoPage() {
  const [supabase] = useState(() => createClient());

  const [eventos, setEventos] = useState<Evento[]>([]);
  const [ano, setAno] = useState(new Date().getFullYear());
  const [mesSelecionado, setMesSelecionado] = useState(
    new Date().getMonth()
  );

  const [podeGerenciar, setPodeGerenciar] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [modalAberto, setModalAberto] = useState(false);
  const [eventoDetalhes, setEventoDetalhes] = useState<Evento | null>(null);
  const [eventoEditando, setEventoEditando] = useState<string | null>(null);

  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [dataEvento, setDataEvento] = useState(dataHoje());
  const [horario, setHorario] = useState("");
  const [local, setLocal] = useState("");
  const [categoria, setCategoria] = useState("Evento");

  const [bannerArquivo, setBannerArquivo] = useState<File | null>(null);
  const [bannerAtual, setBannerAtual] = useState<string | null>(null);
  const [removerBanner, setRemoverBanner] = useState(false);

  const carregarDados = useCallback(async () => {
    setCarregando(true);

    const { data: auth } = await supabase.auth.getUser();

    if (!auth.user) {
      window.location.href = "/";
      return;
    }

    const { data: perfil } = await supabase
      .from("igreja_usuarios")
      .select("papel, nivel_acesso, ativo")
      .eq("user_id", auth.user.id)
      .single();

    if (!perfil || !perfil.ativo) {
      window.location.href = "/";
      return;
    }

    setPodeGerenciar(
      perfil.papel === "admin" &&
      perfil.nivel_acesso === "sede"
    );

    const inicio = `${ano}-01-01`;
    const fim = `${ano}-12-31`;

    const { data, error } = await supabase
      .from("igreja_agenda_campo")
      .select("*")
      .gte("data_evento", inicio)
      .lte("data_evento", fim)
      .order("data_evento", { ascending: true })
      .order("horario", { ascending: true });

    if (error) {
      console.error("Erro ao carregar agenda:", error);
      setEventos([]);
    } else {
      setEventos((data || []) as Evento[]);
    }

    setCarregando(false);
  }, [supabase, ano]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  function abrirNovoEvento() {
    setEventoEditando(null);
    setTitulo("");
    setDescricao("");
    setDataEvento(dataHoje());
    setHorario("");
    setLocal("");
    setCategoria("Evento");
    setBannerArquivo(null);
    setBannerAtual(null);
    setRemoverBanner(false);
    setModalAberto(true);
  }

  function abrirEdicao(evento: Evento) {
    setEventoEditando(evento.id);
    setTitulo(evento.titulo);
    setDescricao(evento.descricao || "");
    setDataEvento(evento.data_evento);
    setHorario(evento.horario || "");
    setLocal(evento.local || "");
    setCategoria(evento.categoria || "Evento");
    setBannerArquivo(null);
    setBannerAtual(evento.banner_url || null);
    setRemoverBanner(false);
    setModalAberto(true);
  }

  async function salvarEvento(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!podeGerenciar) return;

    setSalvando(true);

    const { data: auth } = await supabase.auth.getUser();

    if (!auth.user) {
      alert("Sessão não encontrada. Faça login novamente.");
      setSalvando(false);
      return;
    }

    let bannerUrl = removerBanner ? null : bannerAtual;

    if (bannerArquivo) {
      const tiposPermitidos = [
        "image/jpeg",
        "image/png",
        "image/webp",
      ];

      if (!tiposPermitidos.includes(bannerArquivo.type)) {
        alert("Selecione uma imagem JPG, PNG ou WEBP.");
        setSalvando(false);
        return;
      }

      if (bannerArquivo.size > 5 * 1024 * 1024) {
        alert("O banner deve ter no máximo 5 MB.");
        setSalvando(false);
        return;
      }

      const extensao = bannerArquivo.name.split(".").pop() || "jpg";
      const caminho = `agenda-campo/${crypto.randomUUID()}.${extensao}`;

      const { error: uploadError } = await supabase.storage
        .from("igreja-banners")
        .upload(caminho, bannerArquivo, {
          contentType: bannerArquivo.type,
          upsert: false,
        });

      if (uploadError) {
        alert("Erro ao enviar banner: " + uploadError.message);
        setSalvando(false);
        return;
      }

      const { data: urlPublica } = supabase.storage
        .from("igreja-banners")
        .getPublicUrl(caminho);

      bannerUrl = urlPublica.publicUrl;
    }

    const dados = {
      titulo,
      descricao: descricao || null,
      data_evento: dataEvento,
      horario: horario || null,
      local: local || null,
      categoria,
      banner_url: bannerUrl,
    };

    const resultado = eventoEditando
      ? await supabase
          .from("igreja_agenda_campo")
          .update(dados)
          .eq("id", eventoEditando)
      : await supabase
          .from("igreja_agenda_campo")
          .insert({
            ...dados,
            created_by: auth.user.id,
          });

    if (resultado.error) {
      alert("Não foi possível salvar o evento: " + resultado.error.message);
      setSalvando(false);
      return;
    }

    setModalAberto(false);
    setSalvando(false);
    await carregarDados();
  }

  async function excluirEvento(id: string) {
    if (!podeGerenciar) return;

    const confirmar = window.confirm(
      "Tem certeza que deseja excluir este evento da Agenda do Campo?"
    );

    if (!confirmar) return;

    const { error } = await supabase
      .from("igreja_agenda_campo")
      .delete()
      .eq("id", id);

    if (error) {
      alert("Erro ao excluir evento: " + error.message);
      return;
    }

    await carregarDados();
  }

  const eventosDoMes = eventos.filter(
    (evento) =>
      Number(evento.data_evento.split("-")[1]) - 1 === mesSelecionado
  );

  const eventosFuturos = eventos
    .filter((evento) => evento.data_evento >= dataHoje())
    .sort((a, b) => {
      const dataComparacao = a.data_evento.localeCompare(b.data_evento);

      if (dataComparacao !== 0) return dataComparacao;

      return (a.horario || "").localeCompare(b.horario || "");
    });

  const proximoEvento = eventosFuturos[0] || null;

  function quantidadeNoMes(indice: number) {
    return eventos.filter(
      (evento) =>
        Number(evento.data_evento.split("-")[1]) - 1 === indice
    ).length;
  }

  function diasDoMes(indice: number) {
    const primeiroDia = new Date(ano, indice, 1).getDay();
    const totalDias = new Date(ano, indice + 1, 0).getDate();

    return [
      ...Array(primeiroDia).fill(null),
      ...Array.from({ length: totalDias }, (_, i) => i + 1),
    ];
  }

  function temEvento(dia: number, indice: number) {
    const data = `${ano}-${String(indice + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;

    return eventos.some((evento) => evento.data_evento === data);
  }

  return (
    <main className="min-h-screen px-4 pb-12 pt-20 md:px-8 md:pt-8">
      <div className="mx-auto max-w-7xl">

        {/* Cabeçalho */}
        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-600">
              <Church size={17} />
              ASSEMBLEIA DE DEUS MADUREIRA
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Agenda do Campo
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Calendário anual de eventos e programações da igreja.
            </p>
          </div>

          {podeGerenciar && (
            <button
              onClick={abrirNovoEvento}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#142B50] px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-[#1D4778]"
            >
              <Plus size={19} />
              Adicionar evento
            </button>
          )}
        </div>

        {/* Destaque do próximo evento com banner de fundo */}
        <section
          className="relative mb-7 min-h-[280px] overflow-hidden rounded-2xl bg-gradient-to-r from-[#142B50] via-[#1D4778] to-[#243F68] bg-cover bg-center p-6 text-white shadow-xl md:min-h-[320px] md:p-8"
          style={
            proximoEvento?.banner_url
              ? { backgroundImage: `url("${proximoEvento.banner_url}")` }
              : undefined
          }
        >
          <div className="absolute inset-0 bg-gradient-to-r from-[#071629]/95 via-[#102B4D]/85 to-[#142B50]/60" />

          <div className="relative z-10 flex min-h-[230px] flex-col justify-center">
            <div className="mb-4 flex items-center gap-2">
              <CalendarCheck size={19} className="text-amber-300" />
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-amber-300">
                Próximo evento do Campo
              </span>
            </div>

            {carregando ? (
              <div className="flex items-center gap-3 text-blue-100">
                <Loader2 size={20} className="animate-spin" />
                Carregando próximo evento...
              </div>
            ) : proximoEvento ? (
              <>
                <h2 className="max-w-3xl text-2xl font-bold md:text-4xl">
                  {proximoEvento.titulo}
                </h2>

                <div className="mt-5 flex flex-wrap gap-4 text-sm text-blue-100">
                  <span className="flex items-center gap-2">
                    <CalendarDays size={17} />
                    {dataBonita(proximoEvento.data_evento)}
                  </span>

                  {proximoEvento.horario && (
                    <span className="flex items-center gap-2">
                      <Clock size={17} />
                      {proximoEvento.horario.slice(0, 5)}
                    </span>
                  )}

                  {proximoEvento.local && (
                    <span className="flex items-center gap-2">
                      <MapPin size={17} />
                      {proximoEvento.local}
                    </span>
                  )}
                </div>

                {proximoEvento.descricao && (
                  <p className="mt-4 max-w-2xl text-sm leading-relaxed text-blue-100">
                    {proximoEvento.descricao}
                  </p>
                )}

                <span className="mt-5 inline-flex w-fit rounded-full bg-amber-300/15 px-3 py-1.5 text-xs font-semibold text-amber-200">
                  {proximoEvento.categoria || "Evento"}
                </span>
              </>
            ) : (
              <>
                <h2 className="text-2xl font-bold">
                  Nenhum próximo evento
                </h2>

                <p className="mt-2 text-sm text-blue-100">
                  Ainda não existem programações futuras cadastradas na agenda.
                </p>
              </>
            )}
          </div>
        </section>

        {/* Resumo */}
        <div className="mb-7 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Eventos neste ano</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {eventos.length}
                </p>
              </div>

              <div className="rounded-xl bg-blue-50 p-3 text-blue-900">
                <CalendarDays size={25} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Próximos eventos</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {eventosFuturos.length}
                </p>
              </div>

              <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                <CalendarCheck size={25} />
              </div>
            </div>
          </div>
        </div>

        {/* Calendário */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">

          <div className="mb-7 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Calendário anual
              </p>

              <h2 className="mt-1 text-2xl font-bold text-slate-900">
                {ano}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setAno((v) => v - 1)}
                className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50"
                aria-label="Ano anterior"
              >
                <ChevronLeft size={20} />
              </button>

              <button
                onClick={() => {
                  setAno(new Date().getFullYear());
                  setMesSelecionado(new Date().getMonth());
                }}
                className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Hoje
              </button>

              <button
                onClick={() => setAno((v) => v + 1)}
                className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50"
                aria-label="Próximo ano"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>

          {carregando ? (
            <div className="flex justify-center py-16">
              <Loader2 className="animate-spin text-blue-900" size={32} />
            </div>
          ) : (
            <>
              {/* Os 12 meses */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {meses.map((mes, indice) => (
                  <button
                    key={mes}
                    onClick={() => setMesSelecionado(indice)}
                    className={`rounded-xl border p-3 text-left transition ${
                      mesSelecionado === indice
                        ? "border-[#142B50] bg-[#142B50] text-white shadow-md"
                        : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-bold">{mes}</span>

                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        mesSelecionado === indice
                          ? "bg-white/15 text-white"
                          : "bg-amber-50 text-amber-700"
                      }`}>
                        {quantidadeNoMes(indice)}
                      </span>
                    </div>

                    <p className={`mt-2 text-[11px] ${
                      mesSelecionado === indice
                        ? "text-blue-100"
                        : "text-slate-400"
                    }`}>
                      {quantidadeNoMes(indice) === 1
                        ? "1 programação"
                        : `${quantidadeNoMes(indice)} programações`}
                    </p>
                  </button>
                ))}
              </div>

              {/* Dias do mês */}
              <div className="mt-8 border-t border-slate-100 pt-7">
                <h3 className="mb-5 text-lg font-bold text-slate-900">
                  {meses[mesSelecionado]} de {ano}
                </h3>

                <div className="grid grid-cols-7 gap-1 sm:gap-2">
                  {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((dia) => (
                    <div
                      key={dia}
                      className="pb-2 text-center text-xs font-bold text-slate-400"
                    >
                      {dia}
                    </div>
                  ))}

                  {diasDoMes(mesSelecionado).map((dia, indice) => {
                    const possuiEvento = dia
                      ? temEvento(dia, mesSelecionado)
                      : false;

                    const ehHoje =
                      dia !== null &&
                      ano === new Date().getFullYear() &&
                      mesSelecionado === new Date().getMonth() &&
                      dia === new Date().getDate();

                    return (
                      <div
                        key={indice}
                        className={`flex min-h-12 items-center justify-center rounded-lg text-sm ${
                          !dia
                            ? ""
                            : ehHoje
                              ? "bg-amber-100 font-bold text-amber-900"
                              : possuiEvento
                                ? "bg-blue-50 font-bold text-blue-950"
                                : "text-slate-600"
                        }`}
                      >
                        {dia && (
                          <div className="flex flex-col items-center gap-1">
                            <span>{dia}</span>

                            {possuiEvento && (
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-blue-900" />
                    Dia com evento
                  </span>

                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    Dia atual
                  </span>
                </div>
              </div>
            </>
          )}
        </section>

        {/* Lista de eventos */}
        <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-600">
              Programações
            </p>

            <h2 className="mt-1 text-xl font-bold text-slate-900">
              Eventos de {meses[mesSelecionado]}
            </h2>
          </div>

          {!carregando && eventosDoMes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center">
              <CalendarDays className="mx-auto text-slate-300" size={38} />

              <p className="mt-3 font-semibold text-slate-700">
                Nenhum evento cadastrado
              </p>

              <p className="mt-1 text-sm text-slate-400">
                Não há programações para este mês.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {eventosDoMes.map((evento) => (
                <div
                  key={evento.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-blue-200 hover:bg-slate-50 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-[#142B50] text-white">
                      <span className="text-xl font-bold">
                        {evento.data_evento.split("-")[2]}
                      </span>

                      <span className="text-[9px] uppercase">
                        {meses[mesSelecionado].slice(0, 3)}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-900">
                          {evento.titulo}
                        </h3>

                        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">
                          {evento.categoria || "Evento"}
                        </span>
                      </div>

                      <p className="text-xs text-slate-400">
                        {dataBonita(evento.data_evento)}
                      </p>

                      {evento.descricao && (
                        <p className="mt-2 text-sm text-slate-600">
                          {evento.descricao}
                        </p>
                      )}

                      <div className="mt-2 flex flex-wrap gap-4">
                        {evento.horario && (
                          <span className="flex items-center gap-1 text-xs text-slate-500">
                            <Clock size={13} />
                            {evento.horario.slice(0, 5)}
                          </span>
                        )}

                        {evento.local && (
                          <span className="flex items-center gap-1 text-xs text-slate-500">
                            <MapPin size={13} />
                            {evento.local}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEventoDetalhes(evento)}
                      className="rounded-xl bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-900 transition hover:bg-blue-100"
                    >
                      Ver detalhes
                    </button>

                    {podeGerenciar && (
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          onClick={() => abrirEdicao(evento)}
                          className="rounded-lg border border-slate-200 p-2.5 text-blue-900 transition hover:bg-blue-50"
                          title="Editar evento"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          onClick={() => excluirEvento(evento.id)}
                          className="rounded-lg border border-slate-200 p-2.5 text-red-600 transition hover:bg-red-50"
                          title="Excluir evento"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Modal de cadastro e edição */}
      {modalAberto && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {eventoEditando ? "Editar programação" : "Nova programação"}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Preencha os dados do evento.
                </p>
              </div>

              <button
                onClick={() => setModalAberto(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                aria-label="Fechar"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={salvarEvento} className="space-y-4 p-5">

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Nome do evento *
                </label>

                <input
                  required
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ex.: Congresso de Jovens"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-900 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Categoria
                </label>

                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-900"
                >
                  {categorias.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Descrição
                </label>

                <textarea
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  rows={3}
                  placeholder="Detalhes da programação..."
                  className="w-full resize-none rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-900"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Data *
                  </label>

                  <input
                    required
                    type="date"
                    value={dataEvento}
                    onChange={(e) => setDataEvento(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none"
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
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Local
                </label>

                <input
                  value={local}
                  onChange={(e) => setLocal(e.target.value)}
                  placeholder="Ex.: Igreja Sede"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-900"
                />
              </div>

              {/* Banner do evento */}
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
                <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <ImagePlus size={18} />
                  Banner de fundo do evento
                </label>

                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    setBannerArquivo(e.target.files?.[0] || null);
                    setRemoverBanner(false);
                  }}
                  className="w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#142B50] file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-[#1D4778]"
                />

                <p className="mt-2 text-xs text-slate-500">
                  JPG, PNG ou WEBP. Tamanho máximo: 5 MB.
                </p>

                {bannerArquivo && (
                  <div className="mt-3">
                    <p className="mb-2 text-xs font-semibold text-slate-600">
                      Imagem selecionada: {bannerArquivo.name}
                    </p>

                    <img
                      src={URL.createObjectURL(bannerArquivo)}
                      alt="Prévia do novo banner"
                      className="h-36 w-full rounded-xl object-cover"
                    />
                  </div>
                )}

                {!bannerArquivo && bannerAtual && !removerBanner && (
                  <div className="mt-3">
                    <p className="mb-2 text-xs font-semibold text-slate-600">
                      Banner atual:
                    </p>

                    <img
                      src={bannerAtual}
                      alt="Banner atual do evento"
                      className="h-36 w-full rounded-xl object-cover"
                    />

                    <button
                      type="button"
                      onClick={() => {
                        setBannerAtual(null);
                        setRemoverBanner(true);
                      }}
                      className="mt-2 text-xs font-semibold text-red-600 hover:underline"
                    >
                      Remover banner atual
                    </button>
                  </div>
                )}

                {removerBanner && !bannerArquivo && (
                  <p className="mt-3 text-xs font-medium text-amber-700">
                    O banner atual será removido ao salvar.
                  </p>
                )}
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={salvando}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#142B50] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4778] disabled:opacity-60"
                >
                  {salvando ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    eventoEditando
                      ? "Salvar alterações"
                      : "Cadastrar evento"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de detalhes do evento */}
      {eventoDetalhes && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            {eventoDetalhes.banner_url ? (
              <div className="relative h-56 sm:h-72">
                <img
                  src={eventoDetalhes.banner_url}
                  alt={`Banner de ${eventoDetalhes.titulo}`}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent" />
                <button
                  type="button"
                  onClick={() => setEventoDetalhes(null)}
                  className="absolute right-4 top-4 rounded-full bg-black/50 p-2 text-white hover:bg-black/70"
                  aria-label="Fechar detalhes"
                >
                  <X size={22} />
                </button>
                <div className="absolute bottom-5 left-5 right-5">
                  <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-slate-950">
                    {eventoDetalhes.categoria || "Evento"}
                  </span>
                  <h2 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
                    {eventoDetalhes.titulo}
                  </h2>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between bg-[#142B50] p-6 text-white">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    {eventoDetalhes.categoria || "Evento"}
                  </span>
                  <h2 className="mt-2 text-2xl font-bold">
                    {eventoDetalhes.titulo}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setEventoDetalhes(null)}
                  className="rounded-lg p-2 hover:bg-white/10"
                  aria-label="Fechar detalhes"
                >
                  <X size={22} />
                </button>
              </div>
            )}

            <div className="space-y-5 p-6">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-blue-50 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-blue-900">
                    <CalendarDays size={18} />
                    Data
                  </div>
                  <p className="mt-2 font-bold text-slate-800">
                    {dataBonita(eventoDetalhes.data_evento)}
                  </p>
                </div>

                <div className="rounded-xl bg-amber-50 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                    <Clock size={18} />
                    Horário
                  </div>
                  <p className="mt-2 font-bold text-slate-800">
                    {eventoDetalhes.horario
                      ? eventoDetalhes.horario.slice(0, 5)
                      : "Não informado"}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <MapPin size={18} />
                  Local do evento
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  {eventoDetalhes.local || "Local não informado"}
                </p>
              </div>

              <div>
                <h3 className="mb-2 font-bold text-slate-900">
                  Sobre o evento
                </h3>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                  {eventoDetalhes.descricao || "Nenhuma descrição informada."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEventoDetalhes(null)}
                className="w-full rounded-xl bg-[#142B50] px-5 py-3 font-semibold text-white transition hover:bg-[#1D4778]"
              >
                Fechar detalhes
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}