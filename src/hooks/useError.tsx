import React, { useEffect, useRef } from "react";
import ErrorBanner from "components/ErrorBanner";

const useError = (error, dismissError) => {
  const dismissRef = useRef(dismissError);
  dismissRef.current = dismissError;

  useEffect(() => {
    if (!error) return;
    const timeout = setTimeout(() => dismissRef.current(), 4500);
    return () => clearTimeout(timeout);
  }, [error]);

  return error && <ErrorBanner error={error} />;
};

export default useError;
