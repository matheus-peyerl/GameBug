import { CLIENT_HEADER, refreshRequestSchema, type SessionPlatform } from "@gamebug/shared";
import type { Request } from "express";

/** Quem está chamando: o app se identifica pelo cabeçalho; qualquer outro valor é o site. */
export function platformFrom(req: Request): SessionPlatform {
  return req.get(CLIENT_HEADER)?.trim().toLowerCase() === "mobile" ? "mobile" : "web";
}

/** Token de renovação do corpo (só o app usa). Ausente ou fora do formato → undefined. */
export function bodyRefreshToken(req: Request): string | undefined {
  const parsed = refreshRequestSchema.safeParse(req.body);
  return parsed.success ? parsed.data.refresh_token : undefined;
}
