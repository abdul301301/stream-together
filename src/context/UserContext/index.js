import React, { createContext, useReducer, useContext, useState } from "react";
import useAuth from "context/AuthContext";
import userReducer from "./userReducer";
import { createUser as dbCreateUser, fetchUser as dbFetchUser, searchUser as dbSearchUser } from "db/api";

const initValue = {};
const UserContext = createContext(initValue);

export const UserProvider = ({ children }) => {
  const [state, dispatch] = useReducer(userReducer, initValue);
  const [error, setError] = useState("");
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
      const data = await dbFetchUser(id);
      if (data) {
        dispatch({ type: "FETCH_USER", payload: data });
      } else {
        dispatch({ type: "USER_NOT_FOUND", payload: id });
      }
    } catch (err) {
      setError(err.message || "Failed to load user");
    }
  };

  const setUsers = (payload) => {
    dispatch({ type: "FETCH_USERS", payload });
  };

  const searchUser = async (searchString) => {
    try {
      await dbSearchUser(searchString);
    } catch (err) {
      setError(err.message || "Search failed");
    }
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
    searchUser,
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
