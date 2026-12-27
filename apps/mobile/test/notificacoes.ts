import type { AppNotification, IncidentEvent } from "@gamebug/shared";

export const aviso = (n: number, extra: Partial<AppNotification> = {}): AppNotification => ({
  id: `n${n}`,
  tipo: "pedido_confirmado",
  titulo: `Pedido GB-000${n} confirmado`,
  mensagem: "Seu pagamento foi aprovado.",
  link: `/pedidos/p${n}`,
  criada_em: "2026-01-10T12:00:00.000Z",
  lida: false,
  ...extra,
});
export const evento = (n: number, a = aviso(n)) =>
  `id: ${n}\nevent: notificacao\ndata: ${JSON.stringify(a)}\n\n`;
export const eventoIncidente = (e: Partial<IncidentEvent>) =>
  `event: incidente\ndata: ${JSON.stringify({ tipo: "manutencao", aviso_em: null, inicio: "", fim: "", status: "avisado", ...e })}\n\n`;
