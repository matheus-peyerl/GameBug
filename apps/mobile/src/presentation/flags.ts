import AsyncStorage from "@react-native-async-storage/async-storage";
import { CryptoDigestAlgorithm, digestStringAsync } from "expo-crypto";

/** Configuração de apresentação da sessão (`GET /api/session/flags`): um nonce e 32 tokens opacos. */
export interface PresentationFlags {
  readonly nonce: string;
  readonly tokens: readonly string[];
}

const CHAVE = "gb_apresentacao";

export async function saveFlags(flags: PresentationFlags): Promise<void> {
  await AsyncStorage.setItem(CHAVE, JSON.stringify({ nonce: flags.nonce, tokens: flags.tokens }));
}

export async function clearFlags(): Promise<void> {
  await AsyncStorage.removeItem(CHAVE);
}

/** true se a variação de apresentação `id` está ligada para a sessão das flags guardadas. */
export async function hasVariant(id: string): Promise<boolean> {
  const texto = await AsyncStorage.getItem(CHAVE);
  if (!texto) return false;
  const flags = JSON.parse(texto) as PresentationFlags;
  const hash = await digestStringAsync(CryptoDigestAlgorithm.SHA256, `${flags.nonce}:${id}`);
  return flags.tokens.includes(hash.slice(0, 16));
}
