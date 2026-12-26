import { type Option, PLAN_NAME, PLANS } from "@gamebug/shared";
import Slider from "@react-native-community/slider";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { errorMessage } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { BottomSheet } from "@/ui/BottomSheet";
import { Button } from "@/ui/Button";
import { Checkbox } from "@/ui/Checkbox";
import { Notice } from "@/ui/Notice";
import { Select } from "@/ui/Select";
import { cores } from "@/ui/theme";
import { type Filtros, FILTROS_PADRAO, PRECO_MAX } from "./api";

type Escolhas = Pick<Filtros, "genero" | "plataforma" | "plano" | "precoMax">;
const TODAS = "";
const OPCOES_PLANO = [
  { valor: TODAS, rotulo: t.jogos.todosPlanos },
  ...PLANS.map((p) => ({ valor: p, rotulo: PLAN_NAME[p] })),
];

interface Props {
  readonly filtros: Escolhas;
  readonly aoAplicar: (e: Escolhas) => void;
  readonly aoFechar: () => void;
}

/** Painel de filtros. As escolhas são um rascunho até "Aplicar". */
export function FiltersSheet({ filtros, aoAplicar, aoFechar }: Props) {
  const { api } = useAuth();
  const [genero, setGenero] = useState(filtros.genero);
  const [plataforma, setPlataforma] = useState(filtros.plataforma);
  const [plano, setPlano] = useState(filtros.plano);
  const [precoMax, setPrecoMax] = useState(filtros.precoMax);
  const generos = useQuery({
    queryKey: ["generos"],
    queryFn: () => api.get<Option[]>("/genres"),
    staleTime: Infinity,
  });
  const plataformas = useQuery({
    queryKey: ["plataformas"],
    queryFn: () => api.get<Option[]>("/platforms"),
    staleTime: Infinity,
  });
  const erro = generos.error ?? plataformas.error;

  return (
    <BottomSheet titulo={t.jogos.filtros} aoFechar={aoFechar}>
      {erro !== null && (
        <>
          <Notice tipo="erro" texto={errorMessage(erro)} />
          <Button
            tipo="link"
            rotulo={t.jogos.tentarNovamente}
            onPress={() => {
              void generos.refetch();
              void plataformas.refetch();
            }}
          />
        </>
      )}
      <View>
        <Text style={estilos.rotulo}>{t.jogos.genero}</Text>
        {(generos.data ?? []).map((g) => (
          <Checkbox
            key={g.id}
            rotulo={g.nome}
            marcado={genero.includes(g.id)}
            onChange={(sim) => setGenero((v) => (sim ? [...v, g.id] : v.filter((id) => id !== g.id)))}
          />
        ))}
      </View>
      <Select
        rotulo={t.jogos.plataforma}
        valor={plataforma ?? TODAS}
        opcoes={[
          { valor: TODAS, rotulo: t.jogos.todasPlataformas },
          ...(plataformas.data ?? []).map((p) => ({ valor: p.id, rotulo: p.nome })),
        ]}
        onChange={(v) => setPlataforma(v === TODAS ? null : v)}
      />
      <Select
        rotulo={t.jogos.plano}
        valor={plano ?? TODAS}
        opcoes={OPCOES_PLANO}
        onChange={(v) => setPlano(PLANS.find((p) => p === v) ?? null)}
      />
      <View>
        <Text style={estilos.rotulo}>{t.jogos.precoAteValor(precoMax)}</Text>
        <Slider
          accessibilityLabel={t.jogos.precoAte}
          minimumValue={0}
          maximumValue={PRECO_MAX}
          step={10}
          value={precoMax}
          onValueChange={setPrecoMax}
          minimumTrackTintColor={cores.destaque}
          maximumTrackTintColor={cores.textoFraco}
          thumbTintColor={cores.link}
          style={estilos.controle}
        />
      </View>
      <Button rotulo={t.jogos.aplicar} onPress={() => aoAplicar({ genero, plataforma, plano, precoMax })} />
      <Button
        tipo="link"
        rotulo={t.jogos.limpar}
        onPress={() => {
          setGenero(FILTROS_PADRAO.genero);
          setPlataforma(FILTROS_PADRAO.plataforma);
          setPlano(FILTROS_PADRAO.plano);
          setPrecoMax(FILTROS_PADRAO.precoMax);
        }}
      />
    </BottomSheet>
  );
}

const estilos = StyleSheet.create({
  rotulo: { color: cores.texto, fontSize: 14, fontWeight: "500" },
  controle: { height: 48 },
});
