// Встав сюди ПУБЛІЧНЕ посилання зі своєї банки mono, не API-токен і не номер картки.
export const MONO_JAR_URL = 'https://send.monobank.ua/jar/3ywnHxEkFg';

/** Only allow a genuine HTTPS monobank jar URL. No credentials, alternate hosts or fake jars. */
export function safeMonoJar(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (url.origin !== 'https://send.monobank.ua' ||
        url.username || url.password ||
        !/^\/jar\/[A-Za-z0-9]+\/?$/.test(url.pathname) ||
        /\/XXXXXXXXXX\/?$/i.test(url.pathname)) return null;
    return url.href;
  } catch {
    return null;
  }
}
