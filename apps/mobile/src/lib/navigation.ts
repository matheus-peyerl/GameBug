import { type Href, router } from "expo-router";

/** Volta uma tela; aberta direto (sem histórico), vai para a primeira. */
export function goBack(): void {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

/** Fecha as telas empilhadas e deixa só `destino`: Voltar não retorna a um fluxo já concluído. */
export function restartAt(destino: Href): void {
  if (router.canDismiss()) router.dismissAll();
  router.replace(destino);
}
