import type { LoginResponse, MeResponse } from "@gamebug/shared";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { type Api, createApi } from "@/api/client";
import { clearFlags, type PresentationFlags, saveFlags } from "@/presentation/flags";
import { useServer } from "@/server/ServerProvider";
import { SERVIDOR_PADRAO } from "@/server/url";
import { sessionStore } from "./session-store";

export interface AuthValue {
  /** `carregando` só na abertura do app, enquanto se confere a sessão guardada. */
  readonly status: "carregando" | "logado" | "anonimo";
  readonly me: MeResponse | null;
  /** Por que a última sessão acabou. */
  readonly motivo: "saiu" | "expirou" | null;
  /** Falha ao conferir a sessão guardada na abertura (ela continua guardada). */
  readonly erroAbertura: unknown;
  readonly api: Api;
  readonly login: (usuario: string, senha: string, seed?: string) => Promise<void>;
  readonly logout: () => Promise<void>;
  /** Lê `/auth/me` de novo. */
  readonly recarregar: () => Promise<void>;
}

const Contexto = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const v = useContext(Contexto);
  if (!v) throw new Error("useAuth fora do AuthProvider");
  return v;
}

type Estado = Pick<AuthValue, "status" | "me" | "motivo" | "erroAbertura">;
const anonimo = (motivo: AuthValue["motivo"]): Estado => ({
  status: "anonimo",
  me: null,
  motivo,
  erroAbertura: null,
});

/** Sessão do app no servidor escolhido: confere a guardada na abertura, faz login e logout. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { carregando, url } = useServer();
  const servidor = url ?? SERVIDOR_PADRAO;
  const [estado, setEstado] = useState<Estado>({ ...anonimo(null), status: "carregando" });

  const api = useMemo(
    () => createApi({ servidor, aoExpirar: () => setEstado(anonimo("expirou")) }),
    [servidor],
  );

  const recarregar = useCallback(async () => {
    try {
      const me = await api.get<MeResponse>("/auth/me");
      setEstado({ status: "logado", me, motivo: null, erroAbertura: null });
    } catch (e) {
      // Se a sessão acabou, o `aoExpirar` já trocou o estado; senão, ela continua guardada.
      setEstado((s) => (s.status === "carregando" ? { ...s, erroAbertura: e } : s));
    }
  }, [api]);

  useEffect(() => {
    if (carregando) return;
    let ativo = true;
    void sessionStore.ler(servidor).then(async (guardada) => {
      if (!ativo) return;
      if (guardada) return recarregar();
      // Sem sessão neste servidor: a que houver é do anterior e não serve mais.
      await Promise.all([sessionStore.apagar(), clearFlags()]);
      if (ativo) setEstado(anonimo(null));
    });
    return () => {
      ativo = false;
    };
  }, [carregando, servidor, recarregar]);

  const login = useCallback(
    async (usuario: string, senha: string, seed?: string) => {
      const r = await api.post<LoginResponse>("/auth/login", { usuario, senha, ...(seed ? { seed } : {}) });
      await sessionStore.gravar({ servidor, access: r.access_token, refresh: r.refresh_token ?? "" });
      try {
        await saveFlags(await api.get<PresentationFlags>("/session/flags"));
        const me = await api.get<MeResponse>("/auth/me");
        setEstado({ status: "logado", me, motivo: null, erroAbertura: null });
      } catch (e) {
        await Promise.all([sessionStore.apagar(), clearFlags()]);
        throw e;
      }
    },
    [api, servidor],
  );

  const logout = useCallback(async () => {
    const guardada = await sessionStore.ler(servidor);
    // Primeiro o aparelho: sair funciona mesmo que o servidor demore ou não responda.
    await Promise.all([sessionStore.apagar(), clearFlags()]);
    setEstado(anonimo("saiu"));
    if (guardada) {
      void api.post("/auth/logout", { refresh_token: guardada.refresh }).catch(() => undefined);
    }
  }, [api, servidor]);

  const valor = useMemo<AuthValue>(
    () => ({ ...estado, api, login, logout, recarregar }),
    [estado, api, login, logout, recarregar],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
