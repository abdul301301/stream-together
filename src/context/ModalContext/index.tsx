import React, { createContext, useContext, useState } from "react";

const ModalContext = createContext<any>(null);

export const ModalProvider = ({ children }: any) => {
  const [modal, setModal] = useState<any>(null);
  const value = {
    modal,
    setModal
  }
  return (
    <ModalContext.Provider {...{ value }}>{children}</ModalContext.Provider>
  );
};

const useModal = () => {

  const context = useContext(ModalContext)
  if (context === undefined) {
    throw new Error("useModal should be use within its provider");
  }

  return context;
}
export default useModal;