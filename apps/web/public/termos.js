/* global document, window */
// Dentro do app Android, "Li e entendi" avisa o app, que fecha a tela; num navegador, só confirma.
document.getElementById("entendi").addEventListener("click", () => {
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage("entendi");
  else document.getElementById("aviso").textContent = "Obrigado! Pode fechar esta página.";
});
