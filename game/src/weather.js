// Weather rolls once per day from the garden's seed. Rain waters every bed,
// sun dries the soil faster, and tomorrow's forecast is always visible so
// planting and watering decisions can be planned a day ahead.
import { makeRng } from './rng.js';

export const WEATHERS = {
  sunny: { id: 'sunny', name: 'Sunny', icon: 'sun' },
  cloudy: { id: 'cloudy', name: 'Cloudy', icon: 'cloud' },
  rain: { id: 'rain', name: 'Rain', icon: 'rain' },
};

export function weatherForDay(seed, day) {
  const rng = makeRng((seed * 2654435761 + day * 97) >>> 0);
  const r = rng();
  if (r < 0.2) return WEATHERS.rain;
  if (r < 0.45) return WEATHERS.cloudy;
  return WEATHERS.sunny;
}
