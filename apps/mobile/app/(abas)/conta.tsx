import { router, useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { View } from "react-native";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { formatDateTime } from "@/lib/dates";
import { useAction } from "@/lib/useAction";
import { NotificationsLink } from "@/realtime/NotificationsLink";
import { Button } from "@/ui/Button";
import { Screen } from "@/ui/Screen";
import { Dado } from "@/ui/Texto";

export default function Conta() {
  const { me, logout, recarregar } = useAuth();
  const sair = useAction(logout);

  // O relógio de teste e o nome mudam fora do app (API, site): relê ao abrir a aba.
  useFocusEffect(
    useCallback(() => {
      void recarregar();
    }, [recarregar]),
  );

  return (
    <Screen titulo={t.conta.titulo}>
      {me && (
        <>
          <Dado rotulo={t.conta.nome} valor={me.usuario.nome_exibicao} />
          <Dado rotulo={t.conta.usuario} valor={me.usuario.login} testID="conta-usuario" />
          <Dado rotulo={t.conta.inicio} valor={formatDateTime(me.sessao.inicio)} />
          <Dado rotulo={t.conta.fim} valor={formatDateTime(me.sessao.expira_em)} />
          <Dado rotulo={t.conta.relogio} valor={formatDateTime(me.sessao.agora)} testID="conta-relogio" />
          {me.sessao.seed !== null && (
            <Dado rotulo={t.conta.seed} valor={me.sessao.seed} testID="conta-seed" />
          )}
        </>
      )}
      <View>
        <NotificationsLink testID="conta-notificacoes" />
        <Button
          tipo="link"
          rotulo={t.perfil.titulo}
          testID="conta-perfil"
          onPress={() => router.push("/perfil")}
        />
        <Button
          tipo="link"
          rotulo={t.desejos.titulo}
          testID="conta-desejos"
          onPress={() => router.push("/lista-de-desejos")}
        />
        <Button
          tipo="link"
          rotulo={t.pedidos.titulo}
          testID="conta-pedidos"
          onPress={() => router.navigate("/pedidos")}
        />
        <Button
          tipo="link"
          rotulo={t.assinatura.titulo}
          testID="conta-assinatura"
          onPress={() => router.push("/assinatura")}
        />
        <Button
          tipo="link"
          rotulo={t.inbox.titulo}
          testID="conta-inbox"
          onPress={() => router.push("/inbox")}
        />
        <Button
          tipo="link"
          rotulo={t.servidor.titulo}
          testID="conta-servidor"
          onPress={() => router.push("/servidor")}
        />
        <Button
          tipo="link"
          rotulo={t.sobre.titulo}
          testID="conta-sobre"
          onPress={() => router.push("/sobre")}
        />
      </View>
      <Button
        rotulo={t.auth.sair}
        testID="conta-sair"
        ocupado={sair.ocupado}
        onPress={() => void sair.executar()}
      />
    </Screen>
  );
}
