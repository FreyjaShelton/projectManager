// Calls the API and returns the parsed reply. Throws if the request fails, with the
// server's explanation as the message when it gave one.
export async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const reply = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(reply?.error ?? `${method} ${url} failed with ${res.status}`);
  }
  // 204 means success with nothing to return, as after a delete.
  return (res.status === 204 ? undefined : await res.json()) as T;
}
