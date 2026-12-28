import React, { createContext, useReducer, useContext, useState } from "react";
import useAuth from "context/AuthContext";
import userReducer from "./userReducer";
import { createUser as dbCreateUser, fetchUser as dbFetchUser } from "db/api";

const initValue = {};
const UserContext = createContext<any>(initValue);

export const UserProvider = ({ children }: any) => {
  const [state, dispatch] = useReducer(userReducer, initValue);
  const [error, setError] = useState<any>("");
  const [status, setStatus] = useState("idle");
  const { userId } = useAuth();

  // ACTIONS
  const createUser = async (name, avatar) => {
    const userData = { id: userId, name, avatar };
    setStatus("loading");
    try {
      const data = await dbCreateUser({ id: userId, name, avatar });
      if (data && data.status === "success") {
        dispatch({
          type: "CREATE_USER",
          payload: { ...userData, username: data.username },
        });
        setStatus("idle");
      } else {
        setStatus("failed");
      }
    } catch (err) {
      setError(err.message || "Failed to create user");
      setStatus("failed");
    }
  };

  const fetchUser = async (id) => {
    try {
      const data = await Promise.race([
        dbFetchUser(id),
        new Promise((_, reject) =>
          setTimeout(
            () =>
              reject(
                new Error(
                  "Could not connect to the database. Check your internet connection and the Turso URL and token."
                )
              ),
            12000
          )
        ),
      ]);
      if (data) {
        dispatch({ type: "FETCH_USER", payload: data });
      } else {
        dispatch({ type: "USER_NOT_FOUND", payload: id });
      }
    } catch (err) {
      const message = err?.message || "Failed to load user";
      setError(
        message === "fetch failed"
          ? "Could not connect to the database. Check your internet connection and the Turso URL and token."
          : message
      );
    }
  };

  const setUsers = (payload) => {
    dispatch({ type: "FETCH_USERS", payload });
  };

  // STORE
  const value = {
    users: state,
    status,
    error,
    setError,
    createUser,
    fetchUser,
    setUsers,
  };
  return <UserContext.Provider {...{ value }}>{children}</UserContext.Provider>;
};

const useUser = () => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useAuth should be use within its provider");
  }

  return context;
};

export default useUser;
