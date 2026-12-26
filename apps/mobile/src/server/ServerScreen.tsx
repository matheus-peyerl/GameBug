import { useState } from "react";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { checkServer, type ServerCheck } from "@/server/health";
import { useServer } from "@/server/ServerProvider";
import { normalizeServerUrl, SERVIDOR_PADRAO } from "@/server/url";
import { Button } from "@/ui/Button";
import { Field } from "@/ui/Field";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { Texto } from "@/ui/Texto";

interface Props {
  /** Depois de guardar o endereço. */
  readonly aoGuardar: () => void;
  /** Ausente na primeira abertura, quando não há para onde voltar. */
  readonly aoVoltar?: (() => void) | undefined;
}

/** Tela "Servidor": testar e guardar o endereço do GameBug. */
export function ServerScreen({ aoGuardar, aoVoltar }: Props) {
  const { url, salvar } = useServer();
  const [texto, setTexto] = useState(url ?? SERVIDOR_PADRAO);
  const [erro, setErro] = useState<string>();
  const [resultado, setResultado] = useState<ServerCheck | null>(null);

  /** O endereço limpo, ou null (e a mensagem no campo). */
  const endereco = (): string | null => {
    const r = normalizeServerUrl(texto);
    setErro(r.ok ? undefined : r.mensagem);
    return r.ok ? r.url : null;
  };
  const testar = useAction(async () => {
    setResultado(null);
    const alvo = endereco();
    if (!alvo) return;
    const r = await checkServer(alvo);
    // Mostra (e "Continuar" guarda) o endereço de onde a resposta veio de fato.
    if (r.ok) setTexto(r.url);
    setResultado(r);
  });
  const continuar = useAction(async () => {
    const alvo = endereco();
    if (!alvo) return;
    await salvar(alvo);
    aoGuardar();
  });

  return (
    <Screen titulo={t.servidor.titulo}>
      {aoVoltar && <Button tipo="link" rotulo={t.voltar} onPress={aoVoltar} />}
      <Texto fraco>{t.servidor.instrucao}</Texto>
      <Field
        rotulo={t.servidor.endereco}
        testID="servidor-endereco"
        keyboardType="url"
        value={texto}
        editable={!testar.ocupado}
        onChangeText={(v) => {
          setTexto(v);
          setErro(undefined);
          setResultado(null);
        }}
        erro={erro}
      />
      <Button
        rotulo={testar.ocupado ? t.servidor.testando : t.servidor.testar}
        testID="servidor-testar"
        ocupado={testar.ocupado}
        onPress={() => void testar.executar()}
      />
      {resultado && (
        <Notice
          tipo={resultado.ok ? "sucesso" : "erro"}
          testID="servidor-resultado"
          texto={resultado.ok ? t.servidor.funcionando : resultado.mensagem}
        />
      )}
      <Button
        rotulo={t.servidor.continuar}
        testID="servidor-continuar"
        ocupado={continuar.ocupado}
        onPress={() => void continuar.executar()}
      />
    </Screen>
  );
}
