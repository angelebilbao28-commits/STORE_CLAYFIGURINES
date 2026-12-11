import { Router } from "express";
import { createAuthClient, mapCustomer, supabaseAdmin } from "../lib/supabase.js";
import { extractBearerToken, requireAuth } from "../middleware/auth.js";
import { cleanString, isValidEmail, isValidMobile } from "../utils/validation.js";

const router = Router();

function formatSession(session) {
  if (!session?.access_token) return null;
  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token || "",
    expiresAt: session.expires_at || null,
  };
}

function getAllowedFrontendOrigin() {
  const configured = (process.env.FRONTEND_URL || "http://localhost:5173").trim();
  try {
    return new URL(configured).origin;
  } catch {
    return "http://localhost:5173";
  }
}

function resolveSafeRedirect(candidate) {
  const defaultOrigin = getAllowedFrontendOrigin();
  if (!candidate || typeof candidate !== "string") return defaultOrigin;
  try {
    const parsed = new URL(candidate);
    const isLocalhost =
      parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    if (parsed.origin === defaultOrigin || isLocalhost) {
      return parsed.origin;
    }
  } catch {
    // Fall back to default origin
  }
  return defaultOrigin;
}

// POST /api/auth/signup
router.post("/signup", async (req, res, next) => {
  try {
    const fullName = cleanString(req.body?.fullName, 120);
    const email = cleanString(req.body?.email, 160).toLowerCase();
    const mobile = cleanString(req.body?.mobile, 30);
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!fullName || fullName.length < 2) {
      return res.status(400).json({ error: "Please enter your full name." });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (!isValidMobile(mobile)) {
      return res.status(400).json({ error: "Please enter a valid mobile number." });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters." });
    }

    const authClient = createAuthClient();
    const { data, error } = await authClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          email,
          mobile,
        },
      },
    });

    if (error) {
      return res.status(400).json({ error: error.message || "Unable to create account." });
    }

    const session = formatSession(data.session);
    const user = mapCustomer(data.user);

    return res.status(201).json({
      user,
      session,
      needsEmailConfirmation: !session,
      message: session
        ? "Account created successfully."
        : "Account created. Check your email to confirm your address, then log in.",
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/login
router.post("/login", async (req, res, next) => {
  try {
    const email = cleanString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ error: "Please enter your email and password." });
    }

    const authClient = createAuthClient();
    const { data, error } = await authClient.auth.signInWithPassword({ email, password });

    if (error || !data?.user || !data?.session) {
      return res.status(401).json({ error: error?.message || "Invalid email or password." });
    }

    return res.json({
      user: mapCustomer(data.user),
      session: formatSession(data.session),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/logout
router.post("/logout", async (req, res) => {
  const token = extractBearerToken(req);
  if (token) {
    try {
      await supabaseAdmin.auth.admin.signOut(token);
    } catch {
      // Ignore if session is already expired or revoked
    }
  }
  return res.json({ ok: true });
});

// GET /api/auth/me
router.get("/me", requireAuth, (req, res) => {
  return res.json({ user: req.customer });
});

// PUT /api/auth/me — update customer's profile details (name & mobile)
router.put("/me", requireAuth, async (req, res, next) => {
  try {
    const fullName = cleanString(req.body?.fullName, 120);
    const mobile = cleanString(req.body?.mobile, 30);

    if (!fullName || fullName.length < 2) {
      return res.status(400).json({ error: "Full name must be at least 2 characters." });
    }
    if (mobile && !isValidMobile(mobile)) {
      return res.status(400).json({ error: "Please enter a valid mobile number." });
    }

    const { data, error } = await supabaseAdmin.auth.admin.updateUserById(req.user.id, {
      user_metadata: {
        ...(req.user.user_metadata || {}),
        full_name: fullName,
        mobile,
      },
    });

    if (error || !data?.user) {
      return res.status(400).json({ error: error?.message || "Unable to update profile." });
    }

    return res.json({ user: mapCustomer(data.user) });
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/google — returns the Supabase Google OAuth URL for redirect
router.get("/google", async (req, res, next) => {
  try {
    const redirectTo = resolveSafeRedirect(req.query.redirectTo);
    const authClient = createAuthClient();
    const { data, error } = await authClient.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        skipBrowserRedirect: true,
      },
    });

    if (error || !data?.url) {
      return res.status(400).json({ error: error?.message || "Unable to start Google sign-in." });
    }

    return res.json({ url: data.url });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/google/exchange — fallback for PKCE OAuth callbacks (?code=...)
router.post("/google/exchange", async (req, res, next) => {
  try {
    const code = cleanString(req.body?.code, 500);
    if (!code) {
      return res.status(400).json({ error: "Missing OAuth authorization code." });
    }

    const authClient = createAuthClient();
    const { data, error } = await authClient.auth.exchangeCodeForSession(code);
    if (error || !data?.user || !data?.session) {
      return res.status(401).json({ error: error?.message || "Unable to complete Google sign-in." });
    }

    return res.json({
      user: mapCustomer(data.user),
      session: formatSession(data.session),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/refresh — refreshes an expiring access token
router.post("/refresh", async (req, res, next) => {
  try {
    const refreshToken = cleanString(req.body?.refreshToken, 1000);
    if (!refreshToken) {
      return res.status(400).json({ error: "Missing refresh token." });
    }

    const authClient = createAuthClient();
    const { data, error } = await authClient.auth.refreshSession({ refresh_token: refreshToken });
    if (error || !data?.user || !data?.session) {
      return res.status(401).json({ error: "Session expired. Please sign in again." });
    }

    return res.json({
      user: mapCustomer(data.user),
      session: formatSession(data.session),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/forgot-password
router.post("/forgot-password", async (req, res, next) => {
  try {
    const email = cleanString(req.body?.email, 160).toLowerCase();
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: "Please enter your email address first so we can send a reset link." });
    }

    const authClient = createAuthClient();
    const { error } = await authClient.auth.resetPasswordForEmail(email, {
      redirectTo: getAllowedFrontendOrigin(),
    });

    if (error) {
      return res.status(400).json({ error: error.message || "Unable to send password reset email." });
    }

    return res.json({
      ok: true,
      message: "If an account exists for that email, a password reset link has been sent.",
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
