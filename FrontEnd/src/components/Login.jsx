import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { hasCookieConsent, persistSession, requestCookieConsent, saveCookieConsent } from "../utils/session";

export default function Login() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      setLoading(true);
      setError("");

      // credentialResponse.credential is the ID token — exactly what the backend expects
      const res = await fetch("http://localhost:5050/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tokenId: credentialResponse.credential }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Authentication failed");
      }

      const data = await res.json();

      if (!hasCookieConsent()) {
        const accepted = requestCookieConsent();
        if (!accepted) {
          throw new Error("Cookie consent is required to store your sign-in session.");
        }
        saveCookieConsent();
      }

      persistSession({
        token: data.token,
        userId: data._id,
        userName: data.name,
        userEmail: data.email,
      });

      if (!data.verificationStatus) {
        navigate("/setup-profile");
      } else {
        navigate("/home");
      }
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#000] text-white px-4">
      <div className="w-full max-w-md">

        {/* Card */}
        <div className="bg-[#12181A] border border-gray-800 p-10 rounded-3xl shadow-2xl">

          {/* Header */}
          <div className="mb-10">
            <h1 className="text-3xl font-bold text-white tracking-tight mb-2">
              Welcome back
            </h1>
            <p className="text-gray-400 text-base font-light">
              Sign in to continue to Immerse.
            </p>
          </div>

          {/* Google Login Button (renders Google's official button) */}
          <div className="flex justify-center mb-6">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => setError("Google sign-in was cancelled or failed.")}
              theme="filled_black"
              size="large"
              shape="rectangular"
              width="380"
              text="continue_with"
            />
          </div>

          {loading && (
            <p className="text-xs text-teal-400 text-center mb-4">Signing you in...</p>
          )}

          {/* Error */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-xl mb-4">
              {error}
            </div>
          )}

          {/* Info text */}
          <p className="text-xs text-gray-600 text-center leading-relaxed">
            By continuing, you agree to Immerse's{" "}
            <span className="text-teal-500 cursor-pointer hover:underline">Terms of Service</span>{" "}
            and{" "}
            <span className="text-teal-500 cursor-pointer hover:underline">Privacy Policy</span>.
          </p>
        </div>

        {/* Footer */}
        <p className="text-sm text-gray-500 text-center mt-6">
          New to Immerse?{" "}
          <span className="text-teal-400 font-medium cursor-pointer hover:underline">
            Google Sign-In handles registration automatically.
          </span>
        </p>

      </div>
    </div>
  );
}
