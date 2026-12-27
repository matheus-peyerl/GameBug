import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { Button } from "@/ui/Button";
import { cores, espaco } from "@/ui/theme";

const DURACAO_MS = 6000;
const MAXIMO = 3;

interface Conteudo {
  readonly titulo: string;
  readonly mensagem?: string;
  /** Interrompe o leitor de tela em vez de esperar a vez. */
  readonly urgente?: boolean;
  /** Vale para qualquer sessão, e não só para a que estava aberta. */
  readonly geral?: boolean;
}
interface Aviso extends Conteudo {
  readonly n: number;
  readonly sessao: string | undefined;
}

const Contexto = createContext<(aviso: Conteudo) => void>(() => undefined);

interface Lista {
  readonly visiveis: readonly Aviso[];
  readonly fechar: (n: number) => void;
}
const Visiveis = createContext<Lista>({ visiveis: [], fechar: () => undefined });

/** Mostra um aviso no topo da tela: some em 6 s, no máximo 3 de cada vez (o mais antigo sai primeiro). */
export const useTopNotice = () => useContext(Contexto);

export function TopNoticesProvider({ children }: { children: ReactNode }) {
  const sessao = useAuth().me?.sessao.id;
  const [avisos, setAvisos] = useState<readonly Aviso[]>([]);
  const seq = useRef(0);
  const relogios = useRef(new Set<ReturnType<typeof setTimeout>>());

  const fechar = (n: number) => setAvisos((l) => l.filter((a) => a.n !== n));
  const mostrar = useCallback(
    (conteudo: Conteudo) => {
      const n = ++seq.current;
      setAvisos((l) => [...l, { ...conteudo, n, sessao }].slice(-MAXIMO));
      const relogio = setTimeout(() => {
        relogios.current.delete(relogio);
        setAvisos((l) => l.filter((a) => a.n !== n));
      }, DURACAO_MS);
      relogios.current.add(relogio);
    },
    [sessao],
  );
  useEffect(() => {
    const pendentes = relogios.current;
    return () => pendentes.forEach(clearTimeout);
  }, []);

  // O aviso é da sessão em que chegou: outra pessoa não o vê.
  const visiveis = avisos.filter((a) => a.geral === true || a.sessao === sessao);
  return (
    <Contexto.Provider value={mostrar}>
      <Visiveis.Provider value={{ visiveis, fechar }}>{children}</Visiveis.Provider>
    </Contexto.Provider>
  );
}

/** Onde os avisos aparecem: por cima das telas e abaixo das faixas fixas. */
export function TopNotices() {
  const { top } = useSafeAreaInsets();
  const { visiveis, fechar } = useContext(Visiveis);
  if (visiveis.length === 0) return null;
  return (
    <View pointerEvents="box-none" style={[estilos.area, { top: top + espaco.p }]}>
      {visiveis.map((a) => (
        <View key={a.n} testID="aviso-topo" style={estilos.aviso}>
          <View accessibilityLiveRegion={a.urgente ? "assertive" : "polite"} style={estilos.texto}>
            <Text style={estilos.titulo}>{a.titulo}</Text>
            {a.mensagem !== undefined && <Text style={estilos.mensagem}>{a.mensagem}</Text>}
          </View>
          <Button tipo="link" rotulo={t.toasts.fechar} onPress={() => fechar(a.n)} />
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  area: { position: "absolute", left: espaco.p, right: espaco.p, gap: espaco.p },
  aviso: {
    flexDirection: "row",
    alignItems: "center",
    gap: espaco.m,
    paddingHorizontal: espaco.m,
    paddingVertical: espaco.p,
    borderWidth: 1,
    borderColor: cores.link,
    borderRadius: 8,
    backgroundColor: cores.painel,
    elevation: 8,
  },
  texto: { flex: 1 },
  titulo: { color: cores.titulo, fontSize: 14, fontWeight: "600" },
  mensagem: { color: cores.texto, fontSize: 14 },
});
