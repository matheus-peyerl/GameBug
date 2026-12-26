import { Redirect, Tabs } from "expo-router";
import { useAuth } from "@/auth/AuthProvider";
import { useCart } from "@/commerce/useCart";
import { t } from "@/i18n/pt-BR";
import { cores } from "@/ui/theme";

// Sem um nome próprio, o leitor de tela junta ao rótulo o símbolo do ícone escondido.
const aba = (titulo: string) => ({ title: titulo, tabBarAccessibilityLabel: titulo });

/** Só com login. Barra de baixo. Voltar numa aba vai para o Início; no Início, sai do app. */
export default function Abas() {
  const { status } = useAuth();
  const { cart } = useCart();
  if (status !== "logado") return <Redirect href="/login" />;
  const n = cart?.quantidade ?? 0;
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
        tabBarLabelStyle: { fontSize: 12, marginStart: 0, marginEnd: 0 },
      }}
    >
      <Tabs.Screen name="inicio" options={aba(t.inicio.titulo)} />
      <Tabs.Screen name="jogos" options={aba(t.jogos.titulo)} />
      <Tabs.Screen name="biblioteca" options={aba(t.biblioteca.titulo)} />
      <Tabs.Screen
        name="carrinho"
        options={{
          title: n > 0 ? `${t.carrinho.titulo} (${n})` : t.carrinho.titulo,
          tabBarAccessibilityLabel: n > 0 ? t.carrinho.rotulo(n) : t.carrinho.titulo,
        }}
      />
      <Tabs.Screen name="conta" options={aba(t.conta.titulo)} />
    </Tabs>
  );
}
