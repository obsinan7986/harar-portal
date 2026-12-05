export type MapPlaceType = "attraction" | "facility";

export type MapPlaceItem = {
  id: number;
  name: string;
  slug: string | null;
  category: string;
  latitude: number;
  longitude: number;
  type: MapPlaceType;
};
