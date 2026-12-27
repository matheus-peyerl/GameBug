import type { AppNotification } from "@gamebug/shared";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

const CANAL = "avisos";
const PEDIU = "gb_pediu_notificacoes";

// Com o app aberto, o aviso já aparece no topo da tela: aqui ele só entra na barra, sem som.
Notifications.setNotificationHandler({
  handleNotification: () =>
    Promise.resolve({
      shouldShowBanner: false,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
});

export async function temPermissao(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

/** Pede a permissão na primeira vez (o Android não diz se já foi pedida). Devolve se ela está concedida. */
export async function pedirPermissaoUmaVez(): Promise<boolean> {
  const atual = await Notifications.getPermissionsAsync();
  if (atual.granted || !atual.canAskAgain || (await AsyncStorage.getItem(PEDIU)) !== null) {
    return atual.granted;
  }
  await AsyncStorage.setItem(PEDIU, "1");
  // O Android só mostra o pedido de um app que já tem um canal.
  await criarCanal();
  return (await Notifications.requestPermissionsAsync()).granted;
}

const criarCanal = () =>
  Notifications.setNotificationChannelAsync(CANAL, {
    name: "Avisos",
    importance: Notifications.AndroidImportance.DEFAULT,
  });

/** Põe a notificação na barra do Android, se houver permissão. */
export async function mostrarNaBarra(n: AppNotification, sessao: string): Promise<void> {
  if (!(await temPermissao())) return;
  await criarCanal();
  await Notifications.scheduleNotificationAsync({
    content: { title: n.titulo, body: n.mensagem, data: { id: n.id, link: n.link, sessao } },
    trigger: { channelId: CANAL },
  });
}

export const limparBarra = () => Notifications.dismissAllNotificationsAsync();

/** Toque numa notificação da barra, da sessão `sessao`. */
export function aoTocarNaBarra(sessao: string, abrir: (id: string, link: string | null) => void) {
  const tratar = ({ notification }: Notifications.NotificationResponse) => {
    Notifications.clearLastNotificationResponse();
    const d = notification.request.content.data as { id?: string; link?: string | null; sessao?: string };
    if (d.sessao === sessao && d.id !== undefined) abrir(d.id, d.link ?? null);
  };
  // O toque que abriu o app aconteceu antes de haver quem o escutasse.
  const inicial = Notifications.getLastNotificationResponse();
  if (inicial) tratar(inicial);
  return Notifications.addNotificationResponseReceivedListener(tratar);
}
