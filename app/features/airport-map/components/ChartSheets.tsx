import { type ReactNode, useLayoutEffect, useState } from "react";
import { useMap } from "react-leaflet";
import { layChartSheets } from "~/features/airport-map/components/layChartSheets";

type Props = {
  children: ReactNode;
};

export function ChartSheets({ children }: Props) {
  const map = useMap();
  const [isLaid, setIsLaid] = useState(false);

  useLayoutEffect(() => {
    const remove = layChartSheets(map);
    setIsLaid(true);
    return remove;
  }, [map]);

  return isLaid ? children : null;
}
