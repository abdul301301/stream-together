import React, {
  createContext,
  useReducer,
  useContext,
  useEffect,
  useState,
} from "react";
import authReducer from "./authReducer";
import { v4 as uuidv4 } from "uuid";

const STORAGE_KEY = "stream_together_user_id";

const initValue = { userId: null, error: "" };
const AuthContext = createContext<any>(initValue);

export const AuthProvider = ({ children }: any) => {
  const [state, dispatch] = useReducer(authReducer, initValue);
  const [isLoading, setIsLoading] = useState<any>(false);

  useEffect(() => {
    const savedId = window.localStorage.getItem(STORAGE_KEY);
    if (savedId) {
      dispatch({ type: "LOG_IN", payload: { userId: savedId } });
    } else {
      dispatch({ type: "LOG_OUT" });
    }
    setIsLoading(false);
  }, []);

  // ACTIONS
  const logInAnonymous = async () => {
    setIsLoading("anon");
    const userId = uuidv4();
    window.localStorage.setItem(STORAGE_KEY, userId);
    dispatch({ type: "LOG_IN", payload: { userId } });
  };

  const logInWithGoogle = async (credential) => {
    setIsLoading("google");
    try {
      const body =
        credential && typeof credential === "object"
          ? credential
          : { credential };
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Google sign-in failed");
      window.localStorage.setItem(STORAGE_KEY, data.userId);
      dispatch({ type: "LOG_IN", payload: { userId: data.userId } });
      return { success: true };
    } catch (err) {
      const message = err.message || "Google sign-in failed";
      dispatch({ type: "AUTH_ERROR", payload: { code: message } });
      return { success: false, error: message };
    } finally {
      setIsLoading(false);
    }
  };

  const logOut = async () => {
    setIsLoading(true);
    window.localStorage.removeItem(STORAGE_KEY);
    dispatch({ type: "LOG_OUT" });
    setIsLoading(false);
  };

  const dismissError = () => {
    dispatch({ type: "AUTH_ERROR_DISMISS" });
  };

  const value = {
    ...state,
    logInAnonymous,
    logInWithGoogle,
    logOut,
    dismissError,
    isLoading,
    setIsLoading,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth should be use within its provider");
  }

  return context;
};

export default useAuth;
