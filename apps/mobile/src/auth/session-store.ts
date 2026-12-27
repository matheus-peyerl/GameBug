import * as SecureStore from "expo-secure-store";

/** Sessão guardada no aparelho, sempre amarrada ao servidor que a criou. */
export interface StoredSession {
  readonly servidor: string;
  readonly access: string;
  readonly refresh: string;
}

const CHAVE = "gb_sessao";

function valida(v: unknown): v is StoredSession {
  const s = v as Partial<Record<keyof StoredSession, unknown>> | null;
  return typeof s?.servidor === "string" && typeof s.access === "string" && typeof s.refresh === "string";
}

/** Armazenamento seguro do Android (cifrado com o Keystore). */
export const sessionStore = {
  /** A sessão deste servidor, ou null (inclusive se a guardada for de outro). Nunca apaga nada. */
  async ler(servidor: string): Promise<StoredSession | null> {
    try {
      const v: unknown = JSON.parse((await SecureStore.getItemAsync(CHAVE)) ?? "null");
      if (valida(v) && v.servidor === servidor) return v;
    } catch {
      // Conteúdo corrompido ou chave do Android perdida: como se não houvesse sessão.
    }
    return null;
  },
  async gravar(s: StoredSession): Promise<void> {
    await SecureStore.setItemAsync(CHAVE, JSON.stringify(s));
  },
  async apagar(): Promise<void> {
    await SecureStore.deleteItemAsync(CHAVE);
  },
};
