const API_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");

if (!API_URL) {
  throw new Error("Falta configurar la variable VITE_API_URL.");
}

let accessToken = null;
let refreshPromise = null;

export const setAccessToken = (token) => {
  accessToken = token;
};

const getCookie = (name) => {
  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${name}=`));

  return cookie
    ? decodeURIComponent(cookie.split("=").slice(1).join("="))
    : null;
};

const createHeaders = (options, path) => {
  const headers = new Headers(options.headers);

  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (accessToken && path !== "/auth/refresh") {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  if (path === "/auth/refresh" || path === "/auth/logout") {
    const csrfToken = getCookie("csrf_token");

    if (csrfToken) {
      headers.set("X-CSRF-Token", csrfToken);
    }
  }

  return headers;
};

const fetchRequest = async (path, options = {}) => {
  try {
    return await fetch(`${API_URL}${path}`, {
      ...options,
      credentials: "include",
      headers: createHeaders(options, path),
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }

    throw new Error("No se pudo conectar con el servidor", {
      cause: error,
    });
  }
};

const parseResponse = async (response) => {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(data?.message || "Ocurrió un error inesperado");

    error.status = response.status;

    throw error;
  }

  return data;
};

const requestRefreshSession = () => {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const response = await fetchRequest("/auth/refresh", {
        method: "POST",
      });

      const data = await parseResponse(response);

      accessToken = data.data.accessToken;

      return data;
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
};

const refreshAccessToken = async () => {
  try {
    await requestRefreshSession();
    return true;
  } catch {
    accessToken = null;
    return false;
  }
};

export const apiRequest = async (path, options = {}) => {
  if (path === "/auth/refresh") {
    return requestRefreshSession();
  }

  let response = await fetchRequest(path, options);

  const excludedPaths = ["/auth/login", "/auth/logout"];

  if (response.status === 401 && !excludedPaths.includes(path)) {
    const refreshed = await refreshAccessToken();

    if (refreshed) {
      response = await fetchRequest(path, options);
    }
  }

  return parseResponse(response);
};
