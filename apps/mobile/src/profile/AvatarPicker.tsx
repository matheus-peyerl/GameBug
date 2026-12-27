import type { Profile } from "@gamebug/shared";
import { File } from "expo-file-system";
import {
  type ImagePickerResult,
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
} from "expo-image-picker";
import { useState } from "react";
import { View } from "react-native";
import { ApiError } from "@/api/client";
import { errorMessage, fieldErrors } from "@/api/errors";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { SlowHint } from "@/ui/SlowHint";
import { Subtitulo } from "@/ui/Texto";
import { useProfile } from "./useProfile";

function mensagem(e: unknown): string {
  const campo = fieldErrors(e).arquivo;
  if (campo !== undefined) return campo;
  // Um 413 sem Problem Details veio de um proxy.
  if (e instanceof ApiError && !e.problem.detail) {
    return e.status === 413 ? t.perfil.envioGrande : t.perfil.erroFoto;
  }
  return errorMessage(e);
}

/** Foto de perfil pela galeria (sem permissão) ou pela câmera (com). O arquivo vai como está. */
export function AvatarPicker({ perfil }: { readonly perfil: Profile }) {
  const { enviarFoto, removerFoto } = useProfile();
  const [semCamera, setSemCamera] = useState(false);
  const [esperando, setEsperando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  // Só o tempo do servidor conta como demora, e não o da pessoa escolhendo a foto.
  const naRede = async (tarefa: () => Promise<void>) => {
    setEsperando(true);
    try {
      await tarefa();
    } finally {
      setEsperando(false);
    }
  };
  const enviar = async (r: ImagePickerResult) => {
    const foto = r.assets?.[0];
    if (r.canceled || !foto) return;
    const form = new FormData();
    // O `File` do Expo cumpre a interface de `Blob` que o envio usa, mas o tipo dele não estende `Blob`.
    form.append("arquivo", new File(foto.uri) as unknown as Blob);
    setEnviando(true);
    await naRede(() => enviarFoto(form)).finally(() => setEnviando(false));
  };
  // Uma ação só para os três botões: enquanto uma roda, as outras esperam.
  const acao = useAction(async (qual: "galeria" | "camera" | "remover") => {
    setSemCamera(false);
    if (qual === "remover") return naRede(removerFoto);
    if (qual === "galeria")
      return enviar(await launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 }));
    const { granted } = await requestCameraPermissionsAsync();
    if (!granted) return setSemCamera(true);
    return enviar(await launchCameraAsync({ mediaTypes: ["images"], quality: 1 }));
  });

  return (
    <View>
      <Subtitulo>{t.perfil.foto}</Subtitulo>
      <Button
        tipo="link"
        rotulo={enviando ? t.perfil.enviando : t.perfil.galeria}
        testID="perfil-foto-galeria"
        desativado={acao.ocupado}
        onPress={() => void acao.executar("galeria")}
      />
      <Button
        tipo="link"
        rotulo={t.perfil.camera}
        testID="perfil-foto-camera"
        desativado={acao.ocupado}
        onPress={() => void acao.executar("camera")}
      />
      {perfil.tem_avatar && (
        <Button
          tipo="link"
          rotulo={t.perfil.removerFoto}
          testID="perfil-foto-remover"
          desativado={acao.ocupado}
          onPress={() => void acao.executar("remover")}
        />
      )}
      <SlowHint ativo={esperando} />
      {semCamera && <Notice tipo="info" texto={t.perfil.semCamera} />}
      {acao.erro !== null && <Notice tipo="erro" texto={mensagem(acao.erro)} />}
    </View>
  );
}
