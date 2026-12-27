import MessageBanner from "components/MessageBanner";
import useMessage from "context/MessageContext";
import { decodeHtml, getStreamThumbnail } from "helpers";
import { BiVideo } from "react-icons/bi";

const ChannelMessageInputVideo = ({ track }: any) => {
  const { setTrack } = useMessage();
  const thumbnail = getStreamThumbnail(track.track_id, track);

  return (
    <MessageBanner
      title={decodeHtml(track.title)}
      image={
        thumbnail ? (
          <img alt="stream thumbnail" src={thumbnail} />
        ) : (
          <div className="w-full h-full bg-neutral-800 flex items-center justify-center text-2xl">
            <BiVideo />
          </div>
        )
      }
      onClose={() => setTrack(null)}
    />
  );
};

export default ChannelMessageInputVideo;
