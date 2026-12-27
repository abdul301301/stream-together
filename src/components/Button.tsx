import React from "react";
import { overrideTailwindClasses } from "tailwind-override";

const Button = ({
  type,
  className,
  children,
  disabled,
  loading = false,
  onClick,
}: any) => {
  const defaultClasses = "rounded-lg py-2 px-4 disabled:opacity-50";

  const buttonStyle = () => {
    if (type === "cta") {
      return "bg-cta text-primary";
    }
    if (type === "primary") {
      return "border-neutral-500 text-secondary";
    }
    if (type === "secondary") {
      return "bg-neutral-200 text-neutral-900";
    }
    if (type === "danger") {
      return "bg-neutral-800 text-red-500";
    }
    if (type === "outlined") {
      return "text-cta border-[1px] border-cta";
    }
  };

  return (
    <button
      {...{ onClick }}
      disabled={disabled || loading}
      className={overrideTailwindClasses(
        `${defaultClasses} ${buttonStyle()} ${className}`
      )}
    >
      {loading && (
        <span
          className="inline-block w-4 h-4 mr-2 align-[-2px] border-2 border-current border-t-transparent rounded-full animate-spin"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
};

export default Button;
