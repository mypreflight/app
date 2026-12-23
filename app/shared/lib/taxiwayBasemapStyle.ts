import type { ExpressionSpecification, LayerSpecification } from "maplibre-gl";
import type { GlobeStyle } from "~/shared/lib/globeStyle";
import type { BasemapTheme } from "~/shared/lib/versatilesBasemap";

const PALETTES = {
  light: { surface: "#7e9aa8", casing: "#c1cfd8", text: "#ffd83d", halo: "#2f414c" },
  dark: { surface: "#536b78", casing: "#2a363f", text: "#ffd83d", halo: "#2f414c" },
};

function groundWidth(metres: number, extra: number): ExpressionSpecification {
  const at = (zoom: number) => Math.max(1, (metres * 2 ** (zoom + 9)) / 24_578_000) + extra;
  return ["interpolate", ["exponential", 2], ["zoom"], 12, at(12), 20, at(20)];
}

export function withTaxiways(style: GlobeStyle, theme: BasemapTheme): GlobeStyle {
  const palette = PALETTES[theme];
  const restyle = (layer: LayerSpecification): LayerSpecification => {
    if (layer.type !== "line") return layer;
    if (layer.id === "airport-taxiway:outline") {
      return {
        ...layer,
        minzoom: 11,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": palette.casing, "line-width": groundWidth(51, 0) },
      };
    }
    if (layer.id === "airport-taxiway") {
      return {
        ...layer,
        minzoom: 11,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": palette.surface, "line-width": groundWidth(23, 0) },
      };
    }
    return layer;
  };

  return {
    ...style,
    layers: [
      ...style.layers.map(restyle),
      {
        id: "airport-taxiway-name",
        type: "symbol",
        source: "versatiles-shortbread",
        "source-layer": "street_labels",
        filter: ["==", ["get", "kind"], "taxiway"],
        minzoom: 13,
        layout: {
          "text-field": ["get", "ref"],
          "text-font": ["noto_sans_bold"],
          "text-size": 12,
          "symbol-placement": "line-center",
          "text-rotation-alignment": "viewport",
        },
        paint: { "text-color": palette.text, "text-halo-color": palette.halo, "text-halo-width": 2 },
      },
    ],
  };
}
