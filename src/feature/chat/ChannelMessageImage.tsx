import React from "react";
import useModal from "context/ModalContext";
import ImageBlob from "components/ImageBlob";
import ImagePlaceholder from "assets/placeholder-image.png";
import { BiSolidDownload } from "react-icons/bi";

const ChannelMessageImage = ({ image }: any) => {
  const { setModal } = useModal();

  if (!image?.url) {
    return (
      <div
        className="h-full w-full bg-neutral-800 flex flex-col items-center justify-center gap-1 text-center p-2"
        style={{
          backgroundImage: `url(${ImagePlaceholder.src})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <BiSolidDownload className="text-2xl" />
        <span className="text-[11px] opacity-80">Uploading...</span>
      </div>
    );
  }

  return (
    <button
      type="button"
      className="block w-full h-full cursor-zoom-in"
      onClick={() => setModal(<ImageBlob blob={image.url} />)}
      title={image.name || "Open image"}
    >
      <img
        src={image.url}
        alt={image.name || "Shared image"}
        className="w-full h-full object-cover"
      />
    </button>
  );
};

export default ChannelMessageImage;
