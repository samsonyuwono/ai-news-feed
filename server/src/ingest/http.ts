async function fetchOk(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`GET ${url} failed with status ${response.status}`);
  }
  return response;
}

export async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetchOk(url);
  return response.json() as Promise<T>;
}

export async function fetchText(url: string): Promise<string> {
  const response = await fetchOk(url);
  return response.text();
}
