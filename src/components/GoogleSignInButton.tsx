import React, { useEffect, useRef, useState } from "react";
import useAuth from "context/AuthContext";
import { BiLogoGoogle } from "react-icons/bi";

const GoogleSignInButton = ({ className = "" }: any) => {
  const { logInWithGoogle, isLoading } = useAuth();
  const containerRef = useRef<any>(null);
  const loginRef = useRef(logInWithGoogle);
  loginRef.current = logInWithGoogle;
  const [note, setNote] = useState<any>("");
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;

    const init = () => {
      if (cancelled || !(window as any).google?.accounts?.id || !containerRef.current) {
        return;
      }
      (window as any).google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          loginRef.current(response.credential);
        },
      });
      containerRef.current.innerHTML = "";
      (window as any).google.accounts.id.renderButton(containerRef.current, {
        theme: "filled_black",
        size: "large",
        shape: "pill",
        text: "continue_with",
        width: 280,
      });
    };

    const existing = document.getElementById("google-gsi-script");
    if (existing) {
      if ((window as any).google?.accounts?.id) init();
      else existing.addEventListener("load", init);
      return () => cancelled = true;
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

  return (
    <div className={`flex flex-col items-center ${className}`}>
      {clientId ? (
        <div className="relative min-h-[44px] flex items-center justify-center">
          <div ref={containerRef} />
          {isLoading === "google" && (
            <span className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center">
              <span className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
            </span>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={handleNotConfigured}
          className="flex items-center justify-center gap-2 rounded-full border border-neutral-600 bg-neutral-900 hover:bg-neutral-800 px-5 py-2.5 font-semibold text-secondary disabled:opacity-60"
          disabled={isLoading === "google"}
        >
          {isLoading === "google" ? (
            <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
          ) : (
            <BiLogoGoogle className="text-xl" />
          )}
          Continue with Google
        </button>
      )}
      {note && (
        <p className="text-xs text-amber-400 mt-2 max-w-xs text-center leading-relaxed">
          {note}
        </p>
      )}
    </div>
  );
};

export default GoogleSignInButton;
