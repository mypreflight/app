import L from "leaflet";

const DRAWN_MARGIN = 0.5;
const REDRAW_MARGIN = 0.1;

type PathRenderer = {
  _map: L.Map;
  _bounds?: L.Bounds;
  _zoom?: number;
  _drawnSize?: L.Point;
  _update: () => void;
};

type RendererEvents = Record<string, () => void>;

const drawSvg = L.SVG.prototype as unknown as { _update: () => void; getEvents: () => RendererEvents };
const updateSvg = drawSvg._update;
const svgEvents = drawSvg.getEvents;

function hasRoomToMove({ _map: map, _bounds: drawn, _zoom, _drawnSize }: PathRenderer): boolean {
  const size = map.getSize();
  if (drawn === undefined || _zoom !== map.getZoom() || _drawnSize === undefined || !size.equals(_drawnSize)) {
    return false;
  }
  const margin = size.multiplyBy(REDRAW_MARGIN);
  const topLeft = map.containerPointToLayerPoint([0, 0]);
  return drawn.contains(L.bounds(topLeft.subtract(margin), topLeft.add(size).add(margin)));
}

L.SVG.mergeOptions({ padding: DRAWN_MARGIN });
L.SVG.include({
  _update(this: PathRenderer) {
    updateSvg.call(this);
    this._drawnSize = this._map.getSize().clone();
  },
  getEvents(this: PathRenderer) {
    return {
      ...svgEvents.call(this),
      move: () => {
        if (this._zoom === this._map.getZoom() && !hasRoomToMove(this)) this._update();
      },
      moveend: () => {
        if (!hasRoomToMove(this)) this._update();
      },
    };
  },
});
