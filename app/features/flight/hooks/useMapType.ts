import { useLocalStorage } from "~/shared/hooks/useLocalStorage";

export type MapType = "basic" | "professional";

const STORAGE_KEY = "map-type.tracking";

export function useMapType(): [MapType, (type: MapType) => void] {
  const [stored, setStored] = useLocalStorage<unknown>(STORAGE_KEY, "basic");

  return [stored === "professional" ? "professional" : "basic", setStored];
}
