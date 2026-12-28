import React, { useEffect, useRef, useState } from "react";
import useAuth from "context/AuthContext";

const GoogleMark = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
);

const GoogleSignInButton = ({ className = "" }: any) => {
  const { logInWithGoogle, isLoading } = useAuth();
  const loginRef = useRef(logInWithGoogle);
  loginRef.current = logInWithGoogle;
  const tokenClientRef = useRef<any>(null);
  const [note, setNote] = useState<any>("");
  const [requesting, setRequesting] = useState(false);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const busy = requesting || isLoading === "google";

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;

    const init = () => {
      if (
        cancelled ||
        !(window as any).google?.accounts?.oauth2 ||
        tokenClientRef.current
      ) {
        return;
      }
      tokenClientRef.current = (
        window as any
      ).google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: "openid email profile",
        callback: (response: any) => {
          if (response?.access_token) {
            setRequesting(true);
            Promise.resolve(
              loginRef.current({ accessToken: response.access_token })
            ).finally(() => setRequesting(false));
          } else {
            setRequesting(false);
            setNote("Google sign-in was cancelled. Try again.");
          }
        },
        error_callback: () => {
          setRequesting(false);
          setNote("Google sign-in was cancelled or blocked. Try again.");
        },
      });
    };

    const existing = document.getElementById("google-gsi-script");
    if (existing) {
      if ((window as any).google?.accounts?.oauth2) init();
      else existing.addEventListener("load", init);
      return () => {
        cancelled = true;
      };
    }
    const script = document.createElement("script");
    script.id = "google-gsi-script";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = init;
    document.body.appendChild(script);
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  const handleNotConfigured = async () => {
    setNote("");
    const result = await logInWithGoogle(null);
    if (!result.success) {
      setNote(
        "Google login is not set up yet. Add NEXT_PUBLIC_GOOGLE_CLIENT_ID to .env and restart the app."
      );
    }
  };

  const handleClick = () => {
    if (busy) return;
    setNote("");
    if (!clientId) {
      handleNotConfigured();
      return;
    }
    if (!tokenClientRef.current) {
      setNote("Google sign-in is still loading. Please try again in a moment.");
      return;
    }
    setRequesting(true);
    try {
      tokenClientRef.current.requestAccessToken({ prompt: "select_account" });
    } catch (error) {
      setRequesting(false);
      setNote("Could not open Google sign-in. Check popup permissions and try again.");
    }
  };

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        aria-busy={busy}
        className="inline-flex items-center justify-center gap-2.5 rounded-full border border-neutral-300 bg-white px-5 py-2.5 font-semibold text-secondary shadow-sm transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-600 dark:bg-neutral-900 dark:hover:bg-neutral-800"
      >
        {busy ? (
          <span className="w-5 h-5 rounded-full border-2 border-current border-t-transparent animate-spin" />
        ) : (
          <GoogleMark />
        )}
        {busy ? "Signing in..." : "Continue with Google"}
      </button>
      {note && (
        <p className="text-xs text-amber-400 mt-2 max-w-xs text-center leading-relaxed">
          {note}
        </p>
      )}
    </div>
  );
};

export default GoogleSignInButton;
