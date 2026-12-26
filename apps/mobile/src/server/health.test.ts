import { checkServer } from "./health";

const URL = "http://10.0.2.2:8180";
const SEM_RESPOSTA = "Não foi possível falar com o servidor. Verifique sua conexão e tente de novo.";
const fetchMock = jest.fn();
const resposta = (status: number, corpo: string) => ({
  status,
  ok: status < 400,
  text: () => Promise.resolve(corpo),
});

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock;
});
afterEach(() => jest.useRealTimers());

describe("checkServer", () => {
  test("GameBug no ar", async () => {
    fetchMock.mockResolvedValue(resposta(200, '{"status":"ok","database":"ok"}'));
    expect(await checkServer(URL)).toEqual({ ok: true, url: URL });
    expect(fetchMock.mock.calls[0][0]).toBe(`${URL}/api/health`);
  });

  test.each(["<html></html>", '{"status":"ok"}', "null"])("outra coisa responde 200 (%s)", async (corpo) => {
    fetchMock.mockResolvedValue(resposta(200, corpo));
    expect(await checkServer(URL)).toEqual({
      ok: false,
      mensagem: "Este endereço não parece ser um GameBug.",
    });
  });

  test("servidor que redireciona para https: devolve o endereço final", async () => {
    fetchMock.mockResolvedValue({
      ...resposta(200, '{"status":"ok","database":"ok"}'),
      url: "https://gamebug.exemplo.com/api/health",
    });
    expect(await checkServer("http://gamebug.exemplo.com")).toEqual({
      ok: true,
      url: "https://gamebug.exemplo.com",
    });
  });

  test("banco fora", async () => {
    fetchMock.mockResolvedValue(resposta(503, '{"status":"degraded","database":"error"}'));
    expect(await checkServer(URL)).toEqual({
      ok: false,
      mensagem: "O servidor respondeu, mas o banco de dados está fora do ar.",
    });
  });

  test("502 do proxy e falha de rede: sem resposta", async () => {
    fetchMock.mockResolvedValueOnce(resposta(502, "<html></html>"));
    expect(await checkServer(URL)).toEqual({ ok: false, mensagem: SEM_RESPOSTA });
    fetchMock.mockRejectedValueOnce(new TypeError("Network request failed"));
    expect(await checkServer(URL)).toEqual({ ok: false, mensagem: SEM_RESPOSTA });
  });

  test("servidor que nunca responde: desiste em 10 s", async () => {
    jest.useFakeTimers();
    fetchMock.mockImplementation(() => new Promise(() => undefined));
    const pronto = jest.fn();
    void checkServer(URL).then(pronto);
    await jest.advanceTimersByTimeAsync(9_900);
    expect(pronto).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(200);
    expect(pronto).toHaveBeenCalledWith({ ok: false, mensagem: SEM_RESPOSTA });
  });
});
