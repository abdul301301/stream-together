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
const AuthContext = createContext(initValue);

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initValue);
  const [isLoading, setIsLoading] = useState(false);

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
    setIsLoading(false);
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
