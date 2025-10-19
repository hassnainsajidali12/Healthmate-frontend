const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

// token (optional; abhi auth nahi, par future-ready)
export function getToken() {
  return localStorage.getItem("token") || "";
}

export async function postJSON(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
