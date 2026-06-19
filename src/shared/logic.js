/**
 * Shared business logic — scoring, alerts, recommendations.
 */

function weatherLabel(code) {
  if (code === 0) return 'Clear sky';
  if (code <= 2) return 'Partly cloudy';
  if (code <= 3) return 'Overcast';
  if (code <= 48) return 'Fog';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Showers';
  if (code <= 99) return 'Thunderstorm';
  return 'Unknown';
}

function windDirection(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

function computeScore(temp, code, wind, humidity) {
  let score = 10;
  if (code === 0) score += 40;
  else if (code <= 2) score += 30;
  else if (code <= 3) score += 20;
  else if (code <= 48) score += 10;
  else if (code <= 82) score += 0;
  else score -= 10;
  if (temp >= 18 && temp <= 27) score += 30;
  else if (temp >= 10) score += 20;
  else if (temp >= 0) score += 10;
  if (wind < 20) score += 20;
  else if (wind < 40) score += 10;
  if (humidity < 70) score += 10;
  return Math.max(0, Math.min(100, score));
}

function computeAlert(temp, code, wind) {
  if (code >= 95) return { level: 'high', message: 'Thunderstorm in progress — limit travel.' };
  if (code >= 51 && code <= 82) return { level: 'medium', message: 'Rain detected — bring a raincoat.' };
  if (temp >= 35) return { level: 'high', message: 'Heat wave — stay hydrated and avoid the heat.' };
  if (temp <= 0) return { level: 'high', message: 'Below-freezing temperatures — risk of black ice.' };
  if (wind > 60) return { level: 'medium', message: 'Strong winds — avoid outdoor activities.' };
  if (temp >= 25 && code === 0) return { level: 'low', message: 'Beautiful sunny day — perfect for going out!' };
  return { level: 'low', message: 'Favorable weather conditions.' };
}

function computeRecommendations(temp, feels, code, wind, humidity) {
  const recos = [];

  if (temp > 25) recos.push('Light clothing recommended (T-shirt, shorts).');
  else if (temp > 15) recos.push('Light jacket or sweater advised.');
  else if (temp > 5) recos.push('Coat required.');
  else recos.push('Very cold — dress warmly (scarf, gloves).');

  if (code >= 51 && code <= 82) recos.push('Umbrella essential — precipitation in progress.');
  else if (code === 0 && temp > 20) recos.push('Sunglasses and sunscreen recommended.');

  if (wind > 50) recos.push(`Strong wind (${wind} km/h) — avoid outdoor activities.`);
  else if (wind > 30) recos.push(`Moderate wind (${wind} km/h) — be careful when cycling.`);

  if (humidity > 80 && temp > 20) recos.push('High humidity — muggy conditions possible.');

  const diff = Math.abs(temp - feels);
  if (diff >= 3) recos.push(`Wind chill effect: feels ${diff}°C different from the actual temperature.`);

  return recos;
}

function extractWeatherMetrics(raw) {
  return {
    temp: Math.round(raw.temperature_2m),
    feels: Math.round(raw.apparent_temperature),
    humidity: Math.round(raw.relative_humidity_2m),
    wind: Math.round(raw.wind_speed_10m),
    code: raw.weather_code
  };
}

module.exports = {
  weatherLabel,
  windDirection,
  computeScore,
  computeAlert,
  computeRecommendations,
  extractWeatherMetrics
};
