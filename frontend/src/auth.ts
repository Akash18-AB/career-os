export interface UserAccount {
  id: string;
  email: string;
  createdAt: string;
}

interface CsrfResponse {
  headerName: string;
  token: string;
}

const BASE_URL = "/api/v1/auth";

async function getCsrfToken(): Promise<CsrfResponse> {
  const response = await fetch(`${BASE_URL}/csrf`, {
    credentials: "same-origin",
  });

  if (!response.ok) {
    throw new Error("Unable to initialize authentication.");
  }

  return response.json();
}

export async function getCsrfHeaders(): Promise<Record<string, string>> {
  const csrf = await getCsrfToken();
  return { [csrf.headerName]: csrf.token };
}

export async function register(
  email: string,
  password: string
): Promise<UserAccount> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${BASE_URL}/register`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify({ email, password }),
  });

  if (response.status === 409) {
    throw new Error("An account with this email already exists.");
  }

  if (response.status === 400) {
    throw new Error("Please check your email and password.");
  }

  if (!response.ok) {
    throw new Error("Unable to create your account.");
  }

  return response.json();
}

export async function login(
  email: string,
  password: string
): Promise<void> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${BASE_URL}/login`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      [csrf.headerName]: csrf.token,
    },
    body: new URLSearchParams({ email, password }),
  });

  if (response.status === 401) {
    throw new Error("Incorrect email or password.");
  }

  if (!response.ok) {
    throw new Error("Unable to sign in. Please try again.");
  }
}

export async function getCurrentUser(): Promise<UserAccount | null> {
  const response = await fetch(`${BASE_URL}/me`, {
    credentials: "same-origin",
  });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new Error("Unable to retrieve your account.");
  }

  return response.json();
}

export async function logout(): Promise<void> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${BASE_URL}/logout`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      [csrf.headerName]: csrf.token,
    },
  });

  if (!response.ok) {
    throw new Error("Unable to sign out.");
  }
}