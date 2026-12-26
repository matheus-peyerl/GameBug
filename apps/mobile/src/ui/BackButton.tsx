import { t } from "@/i18n/pt-BR";
import { goBack } from "@/lib/navigation";
import { Button } from "./Button";

export const BackButton = () => <Button tipo="link" rotulo={t.voltar} onPress={goBack} />;
