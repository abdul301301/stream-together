import SoundWaveAnimated from "assets/SoundWaveAnimated";
import { overrideTailwindClasses } from "tailwind-override";
import { memberColorStyle } from "helpers/memberColor";

export const Avatar = ({
  src,
  showListening,
  className = "",
  color = null,
  name = "",
}: any) => {
  const style = color ? memberColorStyle(color) : undefined;
  return (
    <div
      className={overrideTailwindClasses(
        `shrink-0 mt-2 relative w-10 ${className}`
      )}
      style={style}
    >
      {src ? (
        <img
          className={`w-full ${color ? "member-avatar" : ""}`}
          src={src}
          alt={name ? `${name} avatar` : "avatar"}
        />
      ) : (
        <span
          className={`w-full aspect-square flex items-center justify-center text-sm font-bold ${
            color ? "member-avatar-fallback member-color" : "bg-neutral-700"
          }`}
          aria-label={name ? `${name} avatar` : "avatar"}
        >
          {(name || "?").slice(0, 1).toUpperCase()}
        </span>
      )}
      {showListening && (
        <div className="grid items-center justify-center absolute translate-y-1/2 bottom-0 -right-1  bg-opacity-90 rounded-full">
          <SoundWaveAnimated />
        </div>
      )}
    </div>
  );
};
