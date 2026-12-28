import ImageBlob from "components/ImageBlob";
import ImagePlaceholder from "assets/placeholder-image.png";

export default function ChannelMessageReplyImage({ image }: any) {
  if (!image?.url)
    return (
      <img
        src={ImagePlaceholder.src}
        alt="Attachment placeholder"
        className="w-full h-full object-cover"
      />
    );
  return <img src={image.url} alt={image.name || "Attachment"} className="w-full h-full object-cover" />;
}
