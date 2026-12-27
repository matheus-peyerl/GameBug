import { Redirect } from "expo-router";
import { useAuth } from "@/auth/AuthProvider";
import { useServer } from "@/server/ServerProvider";

/** Porta de entrada: servidor (primeira vez), login ou Início. */
export default function Index() {
  const { url } = useServer();
  const { status } = useAuth();
  if (url === null) return <Redirect href="/servidor" />;
  return <Redirect href={status === "logado" ? "/inicio" : "/login"} />;
}
