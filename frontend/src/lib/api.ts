export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api/v1";

export function formatBDT(paisa: number, withDecimals = false): string {
  const bdt = paisa / 100;
  return withDecimals
    ? `৳${bdt.toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : `৳${bdt.toLocaleString("en-BD", { maximumFractionDigits: 0 })}`;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `API error (${res.status})`);
  }
  return data as T;
}
