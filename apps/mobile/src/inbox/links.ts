export interface InternalRoute {
  readonly tela: "confirmar" | "redefinir-senha";
  readonly token: string;
}

/**
 * Tela do app para um link de e-mail de confirmação ou de redefinição de senha; null para os outros.
 * O host é ignorado: ele depende de como o servidor foi chamado quando enviou o e-mail.
 */
export function internalRoute(link: string): InternalRoute | null {
  const m = /^https?:\/\/[^/]+\/(confirmar|redefinir-senha)\?(?:[^#]*&)?token=([^&#]+)/.exec(link);
  if (!m?.[1] || !m[2]) return null;
  try {
    return { tela: m[1] as InternalRoute["tela"], token: decodeURIComponent(m[2]) };
  } catch {
    return null; // Token malformado.
  }
}
