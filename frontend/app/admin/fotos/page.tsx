"use client";

import { useState, type ChangeEvent } from "react";

import Aviso, { type MensagemTela } from "@/components/ui/Aviso";
import Confirmacao from "@/components/ui/Confirmacao";
import Estado from "@/components/ui/Estado";
import { useDados } from "@/hooks/useDados";
import { ApiError } from "@/lib/api";
import { atualizarFoto, definirCapa, enviarFoto, excluirFoto, fotosDoImovel } from "@/services/fotos";
import { crud } from "@/services/crud";
import { urlFoto } from "@/services/imoveis";
import type { Foto, Imovel } from "@/types/imovel";

const imoveisApi = crud<Imovel>("/imoveis");

export default function FotosAdmin() {
  const [imovelId, setImovelId] = useState("");
  const imoveis = useDados(imoveisApi.listar);
  const fotos = useDados(() => (imovelId ? fotosDoImovel(Number(imovelId)) : Promise.resolve([] as Foto[])), imovelId);
  const [excluindo, setExcluindo] = useState<Foto | null>(null);
  const [edicao, setEdicao] = useState<{ id: number; ordem: string; arquivo?: File; erro?: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [mensagem, setMensagem] = useState<MensagemTela | null>(null);

  async function executar(acao: () => Promise<unknown>, ok: string) {
    setOcupado(true);
    try {
      await acao();
      setMensagem({ tipo: "sucesso", texto: ok });
      fotos.recarregar();
    } catch (e) {
      setMensagem({ tipo: "erro", texto: e instanceof ApiError ? e.message : "Erro inesperado." });
    } finally {
      setOcupado(false);
    }
  }

  async function aoEscolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (arquivo && imovelId) await executar(() => enviarFoto(Number(imovelId), arquivo), "Foto enviada.");
  }

  async function salvarEdicao() {
    if (!edicao) return;
    const ordem = Number(edicao.ordem.trim());
    if (!edicao.ordem.trim() || !Number.isInteger(ordem) || ordem < 1) {
      setEdicao({ ...edicao, erro: "A ordem precisa ser um número inteiro a partir de 1." });
      return;
    }
    if (edicao.arquivo && !edicao.arquivo.type.startsWith("image/")) {
      setEdicao({ ...edicao, erro: "O arquivo precisa ser uma imagem." });
      return;
    }
    const { id, arquivo } = edicao;
    await executar(() => atualizarFoto(id, { ordem, arquivo }), "Foto alterada.");
    setEdicao(null);
  }

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold text-gray-900">Fotos dos imóveis</h1>
      <Aviso mensagem={mensagem} />

      <Estado carregando={imoveis.carregando} erro={imoveis.erro} aoTentarDeNovo={imoveis.recarregar}>
        <label className="mb-4 block text-sm">
          Imóvel
          <select value={imovelId} onChange={(e) => setImovelId(e.target.value)} className="mt-1 block w-full max-w-md rounded border border-gray-300 p-2">
            <option value="">Selecione...</option>
            {imoveis.dados?.map((i) => (
              <option key={i.id} value={i.id}>
                {i.id} - {i.titulo}
              </option>
            ))}
          </select>
        </label>
      </Estado>

      {imovelId && (
        <>
          <label className="mb-4 inline-block cursor-pointer rounded bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800">
            {ocupado ? "Aguarde..." : "Enviar foto"}
            <input type="file" accept="image/*" onChange={aoEscolher} disabled={ocupado} className="hidden" />
          </label>

          <Estado carregando={fotos.carregando} erro={fotos.erro} aoTentarDeNovo={fotos.recarregar} vazio={fotos.dados?.length === 0} textoVazio="Este imóvel ainda não tem fotos.">
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {fotos.dados?.map((f) => (
                <li key={f.id} className="overflow-hidden rounded-lg border border-gray-200 bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`${urlFoto(f.id)}?v=${encodeURIComponent(f.nomeArquivo ?? "")}`} alt={f.nomeArquivo ?? "Foto"} className="h-36 w-full object-cover" />
                  <div className="space-y-1 p-2 text-sm">
                    {f.capa ? (
                      <p className="font-medium text-green-700">★ Capa</p>
                    ) : (
                      <button disabled={ocupado} onClick={() => executar(() => definirCapa(f.id), "Capa definida.")} className="text-blue-800 hover:underline">
                        Definir como capa
                      </button>
                    )}
                    <p className="text-gray-500">Ordem: {f.ordem ?? "-"}</p>
                    {edicao?.id === f.id ? (
                      <div className="space-y-2 rounded border border-gray-200 p-2">
                        {edicao.erro && (
                          <p role="alert" className="text-xs text-red-700">
                            {edicao.erro}
                          </p>
                        )}
                        <label className="block">
                          Ordem
                          <input
                            value={edicao.ordem}
                            onChange={(e) => setEdicao({ ...edicao, ordem: e.target.value, erro: undefined })}
                            inputMode="numeric"
                            className="mt-1 block w-full rounded border border-gray-300 p-1"
                          />
                        </label>
                        <label className="block">
                          Trocar imagem (opcional)
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => setEdicao({ ...edicao, arquivo: e.target.files?.[0], erro: undefined })}
                            className="mt-1 block w-full text-xs"
                          />
                        </label>
                        <div className="flex gap-3">
                          <button disabled={ocupado} onClick={salvarEdicao} className="font-medium text-blue-800 hover:underline">
                            Salvar
                          </button>
                          <button onClick={() => setEdicao(null)} className="text-gray-600 hover:underline">
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button onClick={() => setEdicao({ id: f.id, ordem: String(f.ordem ?? 1) })} className="block text-blue-800 hover:underline">
                        Editar
                      </button>
                    )}
                    <button onClick={() => setExcluindo(f)} className="block text-red-700 hover:underline">
                      Excluir
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </Estado>
        </>
      )}

      <Confirmacao
        aberto={excluindo !== null}
        titulo="Excluir foto"
        mensagem="Deseja excluir esta foto? Esta ação não pode ser desfeita."
        textoConfirmar="Excluir"
        perigo
        ocupado={ocupado}
        onConfirmar={async () => {
          if (excluindo) await executar(() => excluirFoto(excluindo.id), "Foto excluída.");
          setExcluindo(null);
        }}
        onCancelar={() => setExcluindo(null)}
      />
    </>
  );
}
