import { Redirect, Tabs } from "expo-router";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { cores } from "@/ui/theme";

/** Só com login. Barra de baixo. Voltar numa aba vai para o Início; no Início, sai do app. */
export default function Abas() {
  const { status } = useAuth();
  if (status !== "logado") return <Redirect href="/login" />;
  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: cores.painel, borderTopColor: cores.borda },
        tabBarActiveTintColor: cores.link,
        tabBarInactiveTintColor: cores.textoFraco,
        tabBarIconStyle: { display: "none" },
        tabBarLabelPosition: "beside-icon",
        tabBarLabelStyle: { fontSize: 14 },
      }}
    >
      <Tabs.Screen name="inicio" options={{ title: t.inicio.titulo }} />
      <Tabs.Screen name="conta" options={{ title: t.conta.titulo }} />
    </Tabs>
  );
}
