import { useQuery } from "@tanstack/react-query";
import { Image, StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { cores } from "@/ui/theme";
import { FOTO } from "./useProfile";

/** Primeira letra da primeira e da última palavra, em maiúsculas; vazio vira "?". */
export function initials(nome: string): string {
  const palavras = nome.trim().split(/\s+/).filter(Boolean);
  const primeira = palavras[0];
  const ultima = palavras.at(-1);
  if (!primeira || !ultima) return "?";
  const letra = (p: string) => (Array.from(p)[0] ?? "").toLocaleUpperCase("pt-BR");
  return palavras.length === 1 ? letra(primeira) : letra(primeira) + letra(ultima);
}

/** Foto de perfil ou, sem ela (ou enquanto carrega), as iniciais do nome. */
export function Avatar({ nome, temFoto }: { readonly nome: string; readonly temFoto: boolean }) {
  const { api } = useAuth();
  const { data } = useQuery({
    queryKey: FOTO,
    queryFn: () => api.image("/profile/avatar"),
    enabled: temFoto,
  });
  if (temFoto && data !== undefined) {
    return (
      <Image
        accessible
        accessibilityRole="image"
        accessibilityLabel={t.perfil.fotoAlt}
        source={{ uri: data }}
        style={estilos.foto}
      />
    );
  }
  return (
    <View style={[estilos.foto, estilos.iniciais]}>
      <Text style={estilos.letras}>{initials(nome)}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  foto: { width: 64, height: 64, borderRadius: 32 },
  iniciais: { alignItems: "center", justifyContent: "center", backgroundColor: "#6d28d9" },
  letras: { color: cores.titulo, fontSize: 24, fontWeight: "600" },
});
