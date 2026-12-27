/** Um evento do canal (`text/event-stream`). */
export interface SseEvent {
  readonly id: string;
  readonly tipo: string;
  readonly dados: string;
}

/**
 * Leitor de Server-Sent Events, que o React Native não traz. Recebe o texto em pedaços, partidos em qualquer
 * ponto, e chama `aoReceber` a cada evento completo. Comentários (`: ping`) não geram evento.
 */
export function createSseParser(aoReceber: (e: SseEvent) => void): (texto: string) => void {
  let resto = "";
  let id = "";
  let tipo = "message";
  let dados: string[] = [];

  const linha = (l: string) => {
    if (l === "") {
      if (dados.length > 0) aoReceber({ id, tipo, dados: dados.join("\n") });
      id = "";
      tipo = "message";
      dados = [];
      return;
    }
    const corte = l.indexOf(":");
    if (corte === 0) return;
    const campo = corte < 0 ? l : l.slice(0, corte);
    const valor = corte < 0 ? "" : l.slice(corte + 1).replace(/^ /, "");
    if (campo === "id") id = valor;
    else if (campo === "event") tipo = valor;
    else if (campo === "data") dados.push(valor);
  };

  return (texto) => {
    const linhas = (resto + texto).split("\n");
    resto = linhas.pop() ?? "";
    linhas.forEach((l) => linha(l.replace(/\r$/, "")));
  };
}
