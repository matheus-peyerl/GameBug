import { useCallback, useRef, useState } from "react";

/**
 * Ação de um botão que fala com o servidor: um toque durante a execução é ignorado (nem um toque duplo
 * rápido faz dois pedidos) e a falha fica em `erro` até a próxima tentativa.
 */
export function useAction<A extends unknown[]>(acao: (...args: A) => Promise<void>) {
  const rodando = useRef(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<unknown>(null);
  const executar = useCallback(
    async (...args: A) => {
      if (rodando.current) return;
      rodando.current = true;
      setOcupado(true);
      setErro(null);
      try {
        await acao(...args);
      } catch (e) {
        setErro(e);
      } finally {
        rodando.current = false;
        setOcupado(false);
      }
    },
    [acao],
  );
  const limpar = useCallback(() => setErro(null), []);
  return { executar, ocupado, erro, limpar };
}
