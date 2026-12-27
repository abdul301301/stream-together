import { useRef, useCallback, useEffect } from "react";

const useEventCallback = (fn: any, dependencies: any[] = []) => {
  const ref = useRef<any>(() => {
    throw new Error("Cannot call an event handler while rendering.");
  });

  useEffect(() => {
    ref.current = fn;
  }, [fn, ...dependencies]);

  return useCallback(
    (...arg: any[]) => {
      const eventFn = ref.current;
      return eventFn(...arg);
    },
    [ref]
  );
};

export default useEventCallback;
