import type { Cart } from "@gamebug/shared";
import { useState } from "react";
import { View } from "react-native";
import { errorMessage } from "@/api/errors";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { Button } from "@/ui/Button";
import { Field } from "@/ui/Field";
import { Texto } from "@/ui/Texto";

interface Props {
  readonly aplicado: string | null;
  readonly aplicar: (codigo: string) => Promise<Cart>;
  readonly remover: () => Promise<Cart>;
  readonly aoMudar: (cart: Cart) => void;
}

export function CouponBox({ aplicado, aplicar, remover, aoMudar }: Props) {
  const [codigo, setCodigo] = useState("");
  const aplicacao = useAction(async () => {
    aoMudar(await aplicar(codigo));
    setCodigo("");
  });
  const remocao = useAction(async () => aoMudar(await remover()));
  const erro = aplicacao.erro ?? remocao.erro;

  return (
    <View style={{ gap: 8 }}>
      {aplicado !== null && (
        <>
          <Texto>{t.carrinho.cupomAplicado(aplicado)}</Texto>
          <Button
            tipo="link"
            rotulo={t.carrinho.removerCupomRotulo}
            testID="carrinho-cupom-remover"
            ocupado={remocao.ocupado}
            onPress={() => void remocao.executar()}
          />
        </>
      )}
      <Field
        rotulo={t.carrinho.cupom}
        testID="carrinho-cupom"
        value={codigo}
        onChangeText={setCodigo}
        erro={erro === null ? undefined : errorMessage(erro)}
      />
      <Button
        rotulo={aplicacao.ocupado ? t.carrinho.aplicando : t.carrinho.aplicar}
        testID="carrinho-cupom-aplicar"
        ocupado={aplicacao.ocupado}
        onPress={() => void aplicacao.executar()}
      />
    </View>
  );
}
