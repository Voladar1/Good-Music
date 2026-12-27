const API_BASE_URL = "http://localhost:5000";

async function parseResponse(response) {
  const payload = await response.json();

  if (!response.ok || !payload.ok) {
    const requestError = new Error(payload.message || "Request failed.");
    requestError.status = response.status;
    requestError.payload = payload;
    throw requestError;
  }

  return payload;
}

export async function loginRequest(login, password) {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ login, password })
  });

  return parseResponse(response);
}

export async function setTrackLikeRequest(token, trackId, liked) {
  const response = await fetch(`${API_BASE_URL}/api/tracks/${trackId}/like`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ liked })
  });

  return parseResponse(response);
}

export async function registerRequest(username, email, password) {
  const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ username, email, password })
  });

  return parseResponse(response);
}

export async function meRequest(token) {
  const response = await fetch(`${API_BASE_URL}/api/me`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  return parseResponse(response);
}

export async function tracksRequest(token) {
  const response = await fetch(`${API_BASE_URL}/api/tracks`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  return parseResponse(response);
}

export async function createAdminTrackRequest(token, payload) {
  const response = await fetch(`${API_BASE_URL}/api/admin/tracks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });

  return parseResponse(response);
}

export async function deleteAdminTracksRequest(token, trackIds) {
  const response = await fetch(`${API_BASE_URL}/api/admin/tracks`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ trackIds })
  });

  return parseResponse(response);
}
