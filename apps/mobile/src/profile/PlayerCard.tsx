import type { Profile } from "@gamebug/shared";
import { StyleSheet, Text, View } from "react-native";
import { t } from "@/i18n/pt-BR";
import { formatDay } from "@/lib/dates";
import { SwitchRow } from "@/ui/SwitchRow";
import { Texto } from "@/ui/Texto";
import { cores, espaco } from "@/ui/theme";
import { Avatar } from "./Avatar";
import { usePreference } from "./usePreference";

/** Cartão do jogador: quem é, desde quando, os três números e "Perfil público". */
export function PlayerCard({ perfil }: { readonly perfil: Profile }) {
  const publico = usePreference(perfil, "perfil_publico");
  const numeros = [
    [perfil.contagem.biblioteca, t.perfil.naBiblioteca],
    [perfil.contagem.lista_desejos, t.desejos.titulo],
    [perfil.contagem.pedidos, t.perfil.pedidos],
  ] as const;
  return (
    <View testID="perfil-cartao" style={estilos.cartao}>
      <View style={estilos.topo}>
        <Avatar nome={perfil.nome_exibicao} temFoto={perfil.tem_avatar} />
        <View style={estilos.quem}>
          <Text style={estilos.nome}>{perfil.nome_exibicao}</Text>
          <Texto fraco>{t.perfil.membroDesde(formatDay(perfil.membro_desde))}</Texto>
        </View>
      </View>
      <View style={estilos.numeros}>
        {numeros.map(([n, rotulo]) => (
          <View key={rotulo} accessible style={estilos.numero}>
            <Text style={estilos.valor}>{n}</Text>
            <Text style={estilos.legenda}>{rotulo}</Text>
          </View>
        ))}
      </View>
      <SwitchRow
        rotulo={t.perfil.publico}
        ligado={publico.ligado}
        desativado={publico.ocupado}
        onChange={publico.mudar}
        testID="perfil-publico"
      />
      {(publico.salvo || publico.falhou) && (
        <Text accessibilityLiveRegion="polite" style={estilos.legenda}>
          {publico.falhou ? t.perfil.naoSalvo : t.perfil.salvo}
        </Text>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  cartao: {
    gap: espaco.m,
    padding: espaco.m,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 12,
    backgroundColor: cores.painel,
  },
  topo: { flexDirection: "row", alignItems: "center", gap: espaco.m },
  quem: { flex: 1 },
  nome: { color: cores.titulo, fontSize: 18, fontWeight: "700" },
  numeros: { flexDirection: "row", gap: espaco.p },
  numero: { flex: 1, alignItems: "center" },
  valor: { color: cores.titulo, fontSize: 20, fontWeight: "700" },
  legenda: { color: cores.textoFraco, fontSize: 12, textAlign: "center" },
});
