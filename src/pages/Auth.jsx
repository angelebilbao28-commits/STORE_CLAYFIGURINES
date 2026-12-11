import { useEffect, useState } from "react";
import hero from "../assets/hero-pexels.jpg";
import logo from "../assets/minilikha-logo.png";
import Icon from "../components/Icon";
import PhilippineAddressFields from "../components/PhilippineAddressFields";
import { useAuth } from "../context/AuthContext";
import { useCatalog } from "../context/CatalogContext";

export default function Auth({
  onSignedIn,
  initialCreate = false,
  returnToCheckout = false,
}) {
  const { products } = useCatalog();
  const { login, signup, startGoogleSignIn, requestPasswordReset, oauthError, clearOauthError } = useAuth();
  const [create, setCreate] = useState(initialCreate);
  const [emailInput, setEmailInput] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authNotice, setAuthNotice] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [regAddress, setRegAddress] = useState({
    province: "",
    provinceCode: "",
    city: "",
    cityCode: "",
    barangay: "",
    houseLotNumber: "",
    street: "",
    deliveryAddress: "",
    postalCode: "",
    deliveryInstructions: "",
  });

  useEffect(() => {
    setCreate(initialCreate);
  }, [initialCreate]);

  useEffect(() => {
    if (oauthError) {
      const lower = oauthError.toLowerCase();
      if (lower.includes("redirect_uri_mismatch")) {
        setAuthNotice(
          "Google Sign-In redirect URI is not authorized in Google Cloud Console yet. Add https://adbwgkasyypnjyivwgej.supabase.co/auth/v1/callback to Authorized redirect URIs and http://localhost:5173 to Supabase Redirect URLs."
        );
      } else if (lower.includes("access_denied")) {
        setAuthNotice("Google Sign-In was cancelled or denied. You can try again or sign in with email.");
      } else {
        setAuthNotice(oauthError);
      }
      clearOauthError();
    }
  }, [oauthError, clearOauthError]);

  const submitAccount = async (event) => {
    event.preventDefault();
    setAuthNotice("");
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") || "")
      .trim()
      .toLowerCase();
    const password = String(data.get("password") || "");

    setAuthLoading(true);
    try {
      if (create) {
        if (password !== String(data.get("confirmPassword") || "")) {
          setAuthNotice("Passwords do not match. Please try again.");
          return;
        }
        const firstName = String(data.get("firstName") || "").trim();
        const lastName = String(data.get("lastName") || "").trim();
        const fullName = `${firstName} ${lastName}`.trim();
        const mobile = String(data.get("mobile") || "").trim();
        const birthday = String(data.get("birthday") || "").trim();

        const result = await signup({
          firstName,
          lastName,
          fullName,
          email,
          mobile,
          birthday,
          savedAddress: regAddress.province ? regAddress : undefined,
          password,
        });

        if (result?.session && result?.user) {
          onSignedIn(result.user);
        } else {
          setCreate(false);
          setAuthNotice(
            result?.message ||
              "Account created. Check your email to confirm your address, then log in."
          );
        }
        return;
      }

      const result = await login({ email, password });
      if (result?.user) {
        onSignedIn(result.user);
      }
    } catch (error) {
      setAuthNotice(error?.message || "Authentication failed. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  };

  const continueWithGoogle = async () => {
    setAuthLoading(true);
    setAuthNotice("");
    try {
      await startGoogleSignIn({ returnToCheckout });
    } catch (error) {
      setAuthLoading(false);
      setAuthNotice(error?.message || "Unable to connect with Google.");
    }
  };

  const handleForgotPassword = async () => {
    if (!emailInput.trim()) {
      setAuthNotice(
        "Enter your email address above first, then click Forgot Password."
      );
      return;
    }
    setAuthLoading(true);
    setAuthNotice("");
    try {
      const result = await requestPasswordReset(emailInput.trim());
      setAuthNotice(
        result?.message ||
          "If an account exists for that email, a password reset link has been sent."
      );
    } catch (error) {
      setAuthNotice(error?.message || "Unable to send password reset email.");
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-art">
        <img
          src={products[12]?.image || hero}
          alt="Handmade miniature polymer clay figure"
        />
        <div>
          <span>HANDMADE FOR YOU</span>
          <h2>Keep your favorite little moments close.</h2>
          <p>
            Save customizations, follow orders, and make every visit feel a
            little more personal.
          </p>
        </div>
      </div>

      <div className="auth-card">
        <img src={logo} alt="Minilikha" />
        <span className="eyebrow">
          {create ? "JOIN THE CLAY CLUB" : "NICE TO SEE YOU AGAIN"}
        </span>
        <h1>{create ? "Create Your Account" : "Welcome Back!"}</h1>
        <p>
          {create
            ? "A lovely little place for your orders and favorites."
            : "Sign in using an account you previously created."}
        </p>

        <form onSubmit={submitAccount}>
          {create && (
            <div className="form-grid">
              <label>
                First Name *
                <input name="firstName" required placeholder="First name" />
              </label>
              <label>
                Last Name *
                <input name="lastName" required placeholder="Last name" />
              </label>
            </div>
          )}
          <label>
            Email Address *
            <input
              name="email"
              required
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="you@example.com"
            />
          </label>
          {create && (
            <div className="form-grid">
              <label>
                Contact Number *
                <input name="mobile" required placeholder="+63 900 000 0000" />
              </label>
              <label>
                Birthday (Optional)
                <input name="birthday" type="date" />
              </label>
            </div>
          )}
          {create && (
            <details style={{ border: "1px solid var(--border, #f5cfdd)", borderRadius: "10px", padding: "10px 12px" }} open>
              <summary style={{ cursor: "pointer", fontWeight: 600, fontSize: "13px", marginBottom: "8px" }}>
                Delivery Address (Philippines · Optional during signup)
              </summary>
              <PhilippineAddressFields
                value={regAddress}
                onChange={setRegAddress}
                required={false}
                showInstructions
              />
            </details>
          )}
          <label>
            Password
            <div className="password-field">
              <input
                name="password"
                required
                minLength={8}
                type={showPassword ? "text" : "password"}
                placeholder="At least 8 characters"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(!showPassword)}
              >
                <Icon name={showPassword ? "eyeOff" : "eye"} size={19} />
              </button>
            </div>
          </label>
          {create && (
            <label>
              Confirm Password
              <div className="password-field">
                <input
                  name="confirmPassword"
                  required
                  minLength={8}
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Repeat your password"
                />
                <button
                  type="button"
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  <Icon
                    name={showConfirmPassword ? "eyeOff" : "eye"}
                    size={19}
                  />
                </button>
              </div>
            </label>
          )}
          {!create && (
            <button
              type="button"
              className="forgot"
              onClick={handleForgotPassword}
            >
              Forgot Password?
            </button>
          )}
          <button className="btn primary wide" disabled={authLoading}>
            {authLoading
              ? "Please wait…"
              : create
                ? "Create Account"
                : "Log In"}
          </button>
        </form>

        {authNotice && <p className="inline-notice">{authNotice}</p>}

        <div className="or">
          <span>or</span>
        </div>

        <button
          className="google"
          type="button"
          disabled={authLoading}
          onClick={continueWithGoogle}
        >
          <span className="google-mark">G</span>
          {authLoading ? "Connecting…" : "Continue with Google"}
        </button>

        <p className="auth-switch">
          {create ? "Already have an account?" : "New to Clay Figurines?"}{" "}
          <button
            type="button"
            onClick={() => {
              setCreate(!create);
              setAuthNotice("");
              setShowPassword(false);
              setShowConfirmPassword(false);
            }}
          >
            {create ? "Log In" : "Create Account"}
          </button>
        </p>
      </div>
    </main>
  );
}
