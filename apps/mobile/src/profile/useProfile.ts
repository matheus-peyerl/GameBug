import type { Profile, UpdateProfile } from "@gamebug/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { NetworkError } from "@/api/client";
import { useAuth } from "@/auth/AuthProvider";

export const PERFIL = ["perfil"] as const;
export const HISTORICO = ["historico"] as const;
export const FOTO = ["foto"] as const;

/** Perfil da sessão e as ações que o mudam. O nome e a foto também aparecem no `me`, que é relido junto. */
export function useProfile() {
  const { api, status, recarregar } = useAuth();
  const client = useQueryClient();
  const q = useQuery({
    queryKey: PERFIL,
    queryFn: () => api.get<Profile>("/profile"),
    enabled: status === "logado",
  });

  const gravar = async (acao: () => Promise<Profile>): Promise<void> => {
    // Uma leitura que começou antes traria o perfil antigo por cima do novo.
    await client.cancelQueries({ queryKey: PERFIL });
    try {
      client.setQueryData(PERFIL, await acao());
      void recarregar();
    } catch (e) {
      // Sem resposta, a ação pode ter valido.
      if (e instanceof NetworkError) void client.invalidateQueries({ queryKey: PERFIL });
      throw e;
    }
  };

  return {
    perfil: q.data,
    erro: q.error,
    reler: q.refetch,
    salvar: async (dados: UpdateProfile) => {
      await gravar(() => api.patch<Profile>("/profile", dados));
      // "Esconder jogos 18+" muda o catálogo.
      if (dados.preferencias?.esconder_18 !== undefined) {
        void client.invalidateQueries({ queryKey: ["jogos"] });
      }
    },
    enviarFoto: async (form: FormData) => {
      await gravar(() => api.upload<Profile>("/profile/avatar", form));
      await client.invalidateQueries({ queryKey: FOTO });
    },
    removerFoto: async () => {
      await gravar(async () => {
        await api.delete("/profile/avatar");
        return api.get<Profile>("/profile");
      });
      client.removeQueries({ queryKey: FOTO });
    },
  };
}
