import "~/shared/lib/maplibreSetup";
import maplibreGL from "@maplibre/maplibre-gl-leaflet";
import type L from "leaflet";
import { composeGlobeStyle, type GlobeOverlay, type GlobeStyle } from "~/shared/lib/globeStyle";
import { withTaxiways } from "~/shared/lib/taxiwayBasemapStyle";
import { type BasemapStyles, type BasemapTheme, loadBasemapStyles } from "~/shared/lib/versatilesBasemap";

export type BasemapLook = {
  theme: BasemapTheme;
  overlay: GlobeOverlay;
  labels: boolean;
};

export type VectorBasemap = {
  layer: L.Layer;
  setLook: (look: BasemapLook) => void;
};

function flatStyle(styles: BasemapStyles, { theme, overlay, labels }: BasemapLook): GlobeStyle {
  const style = isRestyled ? withTaxiways(styles[theme], theme) : styles[theme];
  return { ...composeGlobeStyle(style, overlay, { labels }), projection: { type: "mercator" } };
}

let isRestyled = false;
const mounted = new Set<() => void>();

export function restyleTaxiways(next: boolean) {
  isRestyled = next;
  for (const refresh of mounted) refresh();
}

export async function createVectorBasemap(look: BasemapLook): Promise<VectorBasemap> {
  const styles = await loadBasemapStyles();

  if (styles === null) {
    throw new Error("The VersaTiles basemap is unavailable");
  }

  const layer = maplibreGL({ style: flatStyle(styles, look) });

  let current = look;
  const refresh = () => layer.getMaplibreMap()?.setStyle(flatStyle(styles, current));
  mounted.add(refresh);
  layer.on("remove", () => mounted.delete(refresh));

  layer.on("add", () => {
    const glMap = layer.getMaplibreMap();
    glMap.on("moveend", () => glMap.redraw());
  });

  return {
    layer,
    setLook: (next) => {
      current = next;
      refresh();
    },
  };
}
