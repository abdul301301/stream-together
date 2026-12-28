import React, { useEffect, lazy, Suspense } from "react";
import Modal from "./Modal";
import useAuth from "context/AuthContext";
import useUser from "context/UserContext";
import usePage from "context/PageContext";
import useModal from "context/ModalContext";
import Spinner from "./Spinner";
import useError from "hooks/useError";
import Landing from "screens/Landing";

const Home = lazy(() => import("screens/Home"));
const SignUp = lazy(() => import("screens/SignUp"));

const Router = () => {
  const { modal } = useModal();
  const { userId, setIsLoading } = useAuth();
  const { users, error, setError, fetchUser } = useUser();
  const errorComponent = useError(error, () => setError(""));
  const { page, setPage } = usePage();

  useEffect(() => {
    if (userId) {
      fetchUser(userId);
    } else if (userId === "") {
      setPage("landing");
    }
  }, [userId]);

  useEffect(() => {
    const authUser = users[userId];
    if (authUser) {
      Object.values<any>(authUser).length ? setPage("home") : setPage("signup");
      setIsLoading(false);
    }
  }, [users]);

  useEffect(() => {
    if (error) setIsLoading(false);
  }, [error]);

  const renderApp = () => {
    switch (page) {
      case "home":
        return <Home />;
      case "signup":
        return <SignUp />;
      case "landing":
      default:
        return <Landing />;
    }
  };

  return (
    <div className="text-secondary bg-primary h-screen">
      {modal && <Modal>{modal}</Modal>}
      <Suspense
        fallback={
          <div className="flex items-center justify-center h-full">
            <Spinner className="w-14 h-14" />
          </div>
        }
      >
        {renderApp()}
      </Suspense>
      {errorComponent}
    </div>
  );
};

export default Router;
