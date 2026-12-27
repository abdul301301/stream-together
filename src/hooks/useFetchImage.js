import { useQuery } from "react-query";

const fetchImageBlob = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to load image");
  return res.blob();
};

export default function useFetchImage(url) {
  const query = useQuery(["image", url], () => fetchImageBlob(url), {
    enabled: false,
  });
  return query;
}
