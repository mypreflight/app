import { useEffect, useState } from "react";
import { LuCheck, LuExternalLink, LuLink } from "react-icons/lu";
import { IconSwap } from "~/shared/ui/Display/IconSwap";
import { MapControlButton, MapControlGroup } from "~/shared/ui/Map/MapControl";

const COPIED_FEEDBACK_MS = 2000;

type Props = {
  flightId: string;
};

/** The flight's public page: opened beside this one, or copied to send to someone. */
export function MapShareLinks({ flightId }: Props) {
  const [copied, setCopied] = useState(false);
  const publicPath = `/map/${flightId}`;

  useEffect(() => {
    if (!copied) return;

    const reset = window.setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    return () => window.clearTimeout(reset);
  }, [copied]);

  const copy = () => {
    navigator.clipboard.writeText(`${window.location.origin}${publicPath}`).then(() => setCopied(true));
  };

  const openLabel = "Open full-screen tracking in new tab";
  const copyLabel = copied ? "Tracking link copied" : "Copy tracking link to clipboard";

  return (
    <MapControlGroup label="Share this flight">
      <MapControlButton
        aria-label={openLabel}
        title={openLabel}
        icon={<LuExternalLink aria-hidden={true} />}
        onClick={() => window.open(publicPath, "_blank", "noopener")}
      />
      <MapControlButton
        aria-label={copyLabel}
        title={copyLabel}
        icon={<IconSwap current={copied ? "copied" : "idle"} icons={{ idle: <LuLink />, copied: <LuCheck /> }} />}
        onClick={copy}
      />
      <span role="status" className="sr-only">
        {copied ? "Tracking link copied" : ""}
      </span>
    </MapControlGroup>
  );
}
