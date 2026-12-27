import { goBack, restartAt } from "@/lib/navigation";
import { useServer } from "@/server/ServerProvider";
import { ServerScreen } from "@/server/ServerScreen";

export default function Servidor() {
  const { url } = useServer();
  return <ServerScreen aoGuardar={() => restartAt("/")} aoVoltar={url === null ? undefined : goBack} />;
}
