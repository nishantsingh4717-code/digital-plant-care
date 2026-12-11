import { useEffect, useRef, useState } from "react";
import API_URL from "../services/api";

function GoogleSignIn({ onSuccess, onError }) {
  const buttonRef = useRef(null);
  const successRef = useRef(onSuccess);
  const errorRef = useRef(onError);
  successRef.current = onSuccess;
  errorRef.current = onError;
  const [ready, setReady] = useState(false);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  console.log("Google Client ID available:", !!clientId);

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;

    const initialize = () => {
      if (cancelled || !window.google?.accounts?.id || !buttonRef.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          try {
            const response = await fetch(`${API_URL}/auth/google`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ credential }),
            });
            const data = await response.json();
            if (!response.ok || !data.token) {
              throw new Error(data.message || "Google login failed.");
            }
            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(data.user));
            window.dispatchEvent(new Event("userUpdated"));
            successRef.current?.();
          } catch (error) {
            errorRef.current?.(error.message);
          }
        },
      });
      buttonRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: "outline",
        size: "large",
        shape: "pill",
        text: "continue_with",
        width: Math.min(buttonRef.current.parentElement?.clientWidth || 320, 360),
      });
      setReady(true);
    };

    if (window.google?.accounts?.id) {
      initialize();
    } else {
      let script = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
      if (!script) {
        script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", initialize);
      return () => {
        cancelled = true;
        script.removeEventListener("load", initialize);
      };
    }
    return () => { cancelled = true; };
  }, [clientId]);

  if (!clientId) {
    return <p className="google-config-note">Google sign-in setup required: configure VITE_GOOGLE_CLIENT_ID.</p>;
  }

  return <div className="google-signin-wrap">
    <div ref={buttonRef} />
    {!ready && <span className="google-config-note">Loading Google sign-in…</span>}
  </div>;
}

export default GoogleSignIn;
