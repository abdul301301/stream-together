import React, { useEffect } from "react";
import { overrideTailwindClasses } from "tailwind-override";

const DropDown = ({
  children,
  position = "bottom-end",
  className = "",
  dropdown,
  setDropdown,
  dropdownRef,
}: any) => {
  useEffect(() => {
    if (!dropdown) return;
    const handleClick = (event) => {
      if (dropdownRef && !dropdownRef.contains(event.target)) {
        setDropdown(false);
      }
    };
    document.body.addEventListener("click", handleClick);
    return () => document.body.removeEventListener("click", handleClick);
  }, [dropdown, dropdownRef, setDropdown]);

  const side = position === "bottom-start" ? "left-0" : "right-0";

  return (
    <div
      className={overrideTailwindClasses(
        `absolute top-full ${side} mt-1 z-50 shadow-md shadow-primary bg-neutral-800 w-40 text-center rounded ${
          dropdown ? "" : "hidden"
        } ${className}`
      )}
    >
      {children}
    </div>
  );
};

export default DropDown;
