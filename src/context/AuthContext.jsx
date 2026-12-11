import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  exchangeGoogleCode,
  fetchCurrentUser,
  fetchGoogleAuthUrl,
  loginAccount,
  logoutAccount,
  requestPasswordReset as requestPasswordResetApi,
  signupAccount,
  updateCurrentUser,
  uploadCustomerAvatar,
} from "../api/auth";
import {
  clearStoredSession,
  getStoredSession,
  saveStoredSession,
} from "../api/client";

const RETURN_TO_CHECKOUT_KEY = "minilikha_return_to_checkout";

const AuthContext = createContext({
  customer: null,
  signedIn: false,
  authReady: false,
  oauthJustSignedIn: false,
  oauthReturnToCheckout: false,
  oauthError: "",
  clearOauthFlags: () => {},
  clearOauthError: () => {},
  login: async () => {},
  signup: async () => {},
  logout: async () => {},
  updateProfile: async () => {},
  uploadAvatar: async () => {},
  startGoogleSignIn: async () => {},
  requestPasswordReset: async () => {},
});

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [oauthJustSignedIn, setOauthJustSignedIn] = useState(false);
  const [oauthReturnToCheckout, setOauthReturnToCheckout] = useState(false);
  const [oauthError, setOauthError] = useState("");

  const clearOauthFlags = useCallback(() => {
    setOauthJustSignedIn(false);
    setOauthReturnToCheckout(false);
  }, []);

  const clearOauthError = useCallback(() => {
    setOauthError("");
  }, []);

  useEffect(() => {
    let active = true;

    const bootstrapAuth = async () => {
      try {
        // 0. Check for OAuth error in URL hash or query string
        const hash = window.location.hash || "";
        const searchParams = new URLSearchParams(window.location.search);
        const hashParamsCheck = new URLSearchParams(hash.replace(/^#/, ""));
        const urlErr =
          searchParams.get("error_description") ||
          searchParams.get("error") ||
          hashParamsCheck.get("error_description") ||
          hashParamsCheck.get("error");
        if (urlErr) {
          setOauthError(decodeURIComponent(urlErr.replace(/\+/g, " ")));
          window.history.replaceState({}, document.title, window.location.pathname);
        }

        // 1. Check for Google OAuth implicit callback in URL hash (#access_token=...)
        if (hash.includes("access_token=") && !hash.includes("type=recovery")) {
          const hashParams = new URLSearchParams(hash.replace(/^#/, ""));
          const accessToken = hashParams.get("access_token");
          const refreshToken = hashParams.get("refresh_token") || "";
          const expiresAt = hashParams.get("expires_at")
            ? Number(hashParams.get("expires_at"))
            : null;

          // Clean sensitive tokens from the browser URL bar immediately
          window.history.replaceState({}, document.title, window.location.pathname + window.location.search);

          if (accessToken) {
            saveStoredSession({ accessToken, refreshToken, expiresAt });
            const meData = await fetchCurrentUser();
            if (!active) return;
            if (meData?.user) {
              setCustomer(meData.user);
              setOauthJustSignedIn(true);
              if (sessionStorage.getItem(RETURN_TO_CHECKOUT_KEY) === "1") {
                sessionStorage.removeItem(RETURN_TO_CHECKOUT_KEY);
                setOauthReturnToCheckout(true);
              }
            }
            setAuthReady(true);
            return;
          }
        }

        // 2. Check for PKCE OAuth callback in query string (?code=...)
        const oauthCode = searchParams.get("code");
        if (oauthCode) {
          searchParams.delete("code");
          const cleanQuery = searchParams.toString();
          window.history.replaceState(
            {},
            document.title,
            window.location.pathname + (cleanQuery ? `?${cleanQuery}` : "")
          );

          const data = await exchangeGoogleCode(oauthCode);
          if (!active) return;
          if (data?.session?.accessToken) {
            saveStoredSession(data.session);
          }
          if (data?.user) {
            setCustomer(data.user);
            setOauthJustSignedIn(true);
            if (sessionStorage.getItem(RETURN_TO_CHECKOUT_KEY) === "1") {
              sessionStorage.removeItem(RETURN_TO_CHECKOUT_KEY);
              setOauthReturnToCheckout(true);
            }
          }
          setAuthReady(true);
          return;
        }

        // 3. Restore existing stored session via GET /api/auth/me
        const existingSession = getStoredSession();
        if (existingSession?.accessToken) {
          const meData = await fetchCurrentUser();
          if (!active) return;
          if (meData?.user) {
            setCustomer(meData.user);
          } else {
            clearStoredSession();
          }
        }
      } catch {
        clearStoredSession();
        if (active) setCustomer(null);
      } finally {
        if (active) setAuthReady(true);
      }
    };

    bootstrapAuth();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const data = await loginAccount({ email, password });
    if (data?.session?.accessToken) {
      saveStoredSession(data.session);
    }
    if (data?.user) {
      setCustomer(data.user);
    }
    return data;
  }, []);

  const signup = useCallback(async (payload) => {
    const data = await signupAccount(payload);
    if (data?.session?.accessToken) {
      saveStoredSession(data.session);
      if (data?.user) {
        setCustomer(data.user);
      }
    }
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutAccount();
    } catch {
      // Clear local state even if backend call fails
    } finally {
      clearStoredSession();
      sessionStorage.removeItem(RETURN_TO_CHECKOUT_KEY);
      setCustomer(null);
    }
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const data = await updateCurrentUser(payload);
    if (data?.user) {
      setCustomer(data.user);
    }
    return data?.user;
  }, []);

  const uploadAvatar = useCallback(async (file) => {
    const data = await uploadCustomerAvatar(file);
    if (data?.user) {
      setCustomer(data.user);
    }
    return data;
  }, []);

  const startGoogleSignIn = useCallback(async ({ returnToCheckout = false } = {}) => {
    if (returnToCheckout) {
      sessionStorage.setItem(RETURN_TO_CHECKOUT_KEY, "1");
    } else {
      sessionStorage.removeItem(RETURN_TO_CHECKOUT_KEY);
    }
    const data = await fetchGoogleAuthUrl(window.location.origin);
    if (!data?.url) {
      throw new Error("Unable to start Google sign-in.");
    }
    window.location.assign(data.url);
  }, []);

  const requestPasswordReset = useCallback(async (email) => {
    return requestPasswordResetApi(email);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        customer,
        signedIn: Boolean(customer),
        authReady,
        oauthJustSignedIn,
        oauthReturnToCheckout,
        oauthError,
        clearOauthFlags,
        clearOauthError,
        login,
        signup,
        logout,
        updateProfile,
        uploadAvatar,
        startGoogleSignIn,
        requestPasswordReset,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export default AuthProvider;
