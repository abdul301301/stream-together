import { overrideTailwindClasses } from "tailwind-override";

export default function ImageBlob({ blob, className = "", alt = "" }: any) {
  const src =
    typeof blob === "string"
      ? blob
      : blob?.src || URL.createObjectURL(blob);
  return (
    <img
      draggable="false"
      className={overrideTailwindClasses(
        `w-full h-full object-cover ${className}`
      )}
      src={src}
      alt={alt}
    />
  );
}
