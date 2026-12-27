import type { GameDetail } from "@gamebug/shared";
import { errorMessage } from "@/api/errors";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { useWishlistToggle } from "./useWishlist";

/** Põe ou tira o jogo da lista de desejos, no detalhe. */
export function WishlistButton({ jogo }: { readonly jogo: GameDetail }) {
  const gravar = useAction(useWishlistToggle(jogo));
  const naLista = jogo.na_lista_desejos;
  return (
    <>
      <Button
        tipo="link"
        rotulo={naLista ? t.desejos.naLista : t.desejos.adicionar}
        ocupado={gravar.ocupado}
        onPress={() => void gravar.executar(!naLista)}
      />
      {gravar.erro !== null && <Notice tipo="erro" texto={errorMessage(gravar.erro)} />}
    </>
  );
}
