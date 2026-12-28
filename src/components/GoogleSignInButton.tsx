import React, { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import useAuth from "context/AuthContext";

const GSI_SCRIPT_ID = "google-gsi-script";
const GSI_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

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
  const waitersRef = useRef<Array<(client: any) => void>>([]);
  const [note, setNote] = useState<any>("");
  const [requesting, setRequesting] = useState(false);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const busy = requesting || isLoading === "google";

  const showGoogleError = (message: string) => {
    setRequesting(false);
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    setNote(
      `${message}${
        origin
          ? ` If Google showed "origin_mismatch", add ${origin} to Authorized JavaScript origins in Google Cloud Console.`
          : ""
      }`
    );
  };

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;

    const resolveWaiters = (client: any) => {
      const waiters = waitersRef.current.splice(0);
      waiters.forEach((resolve) => resolve(client));
    };

    const init = () => {
      if (cancelled) return;
      const oauth2 = (window as any).google?.accounts?.oauth2;
      if (!oauth2) return;
      if (!tokenClientRef.current) {
        try {
          tokenClientRef.current = oauth2.initTokenClient({
            client_id: clientId,
            scope: "openid email profile",
            ux_mode: "popup",
            callback: (response: any) => {
              if (response?.access_token) {
                setRequesting(true);
                Promise.resolve(
                  loginRef.current({ accessToken: response.access_token })
                )
                  .then((result: any) => {
                    if (result && result.success === false) {
                      setNote(result.error || "Google sign-in failed. Try again.");
                    }
                  })
                  .finally(() => setRequesting(false));
              } else {
                showGoogleError("Google did not return a sign-in token. Try again.");
              }
            },
            error_callback: (error: any) => {
              const type = error?.type || "";
              if (type === "popup_failed_to_open") {
                showGoogleError(
                  "Your browser blocked the Google sign-in popup. Allow popups for this site and try again."
                );
              } else if (type === "popup_closed") {
                showGoogleError("Google sign-in was cancelled or closed.");
              } else {
                showGoogleError(
                  "Google sign-in could not start. Check your connection and OAuth client setup."
                );
              }
            },
          });
        } catch (error) {
          showGoogleError(
            "Google sign-in could not start. Check the OAuth client setup."
          );
        }
      }
      resolveWaiters(tokenClientRef.current || null);
    };

    const existing = document.getElementById(
      GSI_SCRIPT_ID
    ) as HTMLScriptElement | null;
    if (existing) {
      if ((window as any).google?.accounts?.oauth2) init();
      else {
        existing.addEventListener("load", init);
        existing.addEventListener("error", () => resolveWaiters(null));
      }
      return () => {
        cancelled = true;
      };
    }

    const script = document.createElement("script");
    script.id = GSI_SCRIPT_ID;
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = init;
    script.onerror = () => resolveWaiters(null);
    document.body.appendChild(script);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  const waitForTokenClient = () =>
    new Promise<any>((resolve) => {
      if (tokenClientRef.current) {
        resolve(tokenClientRef.current);
        return;
      }
      let settled = false;
      const finish = (client: any) => {
        if (settled) return;
        settled = true;
        resolve(client);
      };
      waitersRef.current.push(finish);
      window.setTimeout(() => finish(tokenClientRef.current || null), 6000);
    });

  const handleNotConfigured = () => {
    setNote(
      "Google login is not set up yet. Add NEXT_PUBLIC_GOOGLE_CLIENT_ID to .env and restart the app."
    );
  };

  const handleClick = async () => {
    if (busy) return;
    setNote("");
    if (!clientId) {
      handleNotConfigured();
      return;
    }

    // Show the loading state immediately, before the Google popup takes focus.
    flushSync(() => setRequesting(true));

    let tokenClient = tokenClientRef.current;
    if (!tokenClient) {
      tokenClient = await waitForTokenClient();
    }
    if (!tokenClient) {
      setRequesting(false);
      setNote(
        "Google sign-in did not load. Check your internet connection or disable ad blockers, then try again."
      );
      return;
    }

    try {
      tokenClient.requestAccessToken({ prompt: "select_account" });
    } catch (error) {
      showGoogleError(
        "Could not open Google sign-in. Check popup permissions and try again."
      );
    }
  };

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        aria-busy={busy}
        className="google-signin-btn"
      >
        {busy ? (
          <span
            className="google-signin-spinner animate-spin"
            aria-hidden="true"
          />
        ) : (
          <GoogleMark />
        )}
        {busy ? "Signing in..." : "Continue with Google"}
      </button>
      {note && (
        <p
          role="status"
          className="text-xs text-amber-400 mt-2 max-w-xs text-center leading-relaxed"
        >
          {note}
        </p>
      )}
    </div>
  );
};

export default GoogleSignInButton;
