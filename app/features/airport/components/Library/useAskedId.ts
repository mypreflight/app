import { useLocation } from "react-router";

type AskedId = {
  id: string;
  key: string;
};

/** The ATIS or NOTAM named after the # of the page's address, new each time a link leads to it. */
export function useAskedId(): AskedId | null {
  const { hash, key } = useLocation();

  return hash.length < 2 ? null : { id: decodeURIComponent(hash.slice(1)), key };
}
