import type { Profile } from "@gamebug/shared";
import { useState } from "react";
import { Text, View } from "react-native";
import { errorMessage, fieldErrors } from "@/api/errors";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { Button } from "@/ui/Button";
import { Field } from "@/ui/Field";
import { Notice } from "@/ui/Notice";
import { useSnackbar } from "@/ui/Snackbar";
import { Dado } from "@/ui/Texto";
import { cores } from "@/ui/theme";
import { useProfile } from "./useProfile";

/** Nome de exibição e bio. Quem valida é o servidor, como no site. */
export function ProfileForm({ perfil }: { readonly perfil: Profile }) {
  const { salvar } = useProfile();
  const avisar = useSnackbar();
  // null: sem edição, o campo mostra o que está salvo (que pode mudar fora do app).
  const [nomeEditado, setNome] = useState<string | null>(null);
  const [bioEditada, setBio] = useState<string | null>(null);
  const nome = nomeEditado ?? perfil.nome_exibicao;
  const bio = bioEditada ?? perfil.bio;
  const envio = useAction(async () => {
    await salvar({ nome_exibicao: nome, bio });
    // O que foi digitado durante o envio continua no campo.
    setNome((v) => (v === nome ? null : v));
    setBio((v) => (v === bio ? null : v));
    avisar(t.perfil.atualizado);
  });
  const erros = fieldErrors(envio.erro);
  return (
    <>
      {perfil.usuario !== null ? (
        <Dado rotulo={t.perfil.usuario} valor={perfil.usuario} testID="perfil-usuario" />
      ) : (
        <Dado rotulo={t.perfil.email} valor={perfil.email ?? ""} testID="perfil-email" />
      )}
      <Field
        rotulo={t.perfil.nomeExibicao}
        testID="perfil-nome"
        autoCapitalize="words"
        value={nome}
        onChangeText={setNome}
        erro={erros.nome_exibicao}
      />
      <View>
        <Field
          rotulo={t.perfil.bio}
          testID="perfil-bio"
          autoCapitalize="sentences"
          multiline
          value={bio}
          onChangeText={setBio}
          erro={erros.bio}
        />
        <Text testID="perfil-bio-contador" style={{ color: cores.textoFraco, fontSize: 12 }}>
          {/* Como o servidor conta: sem os espaços das pontas. */}
          {t.perfil.contador(bio.trim().length)}
        </Text>
      </View>
      {envio.erro !== null && Object.keys(erros).length === 0 && (
        <Notice tipo="erro" texto={errorMessage(envio.erro)} />
      )}
      <Button
        rotulo={envio.ocupado ? t.perfil.salvando : t.perfil.salvar}
        testID="perfil-salvar"
        ocupado={envio.ocupado}
        onPress={() => void envio.executar()}
      />
    </>
  );
}
