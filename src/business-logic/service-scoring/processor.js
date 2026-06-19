const {
  computeScore,
  weatherLabel,
  windDirection,
  extractWeatherMetrics
} = require('../../shared/logic');

function processScoring(weatherData) {
  const { raw } = weatherData;
  const { temp, feels, humidity, wind, code } = extractWeatherMetrics(raw);

  return {
    score: computeScore(temp, code, wind, humidity),
    details: {
      temperature: temp,
      feels_like: feels,
      humidity,
      wind_speed: wind,
      wind_direction: windDirection(raw.wind_direction_10m),
      condition: weatherLabel(code),
      wmo_code: code,
      precipitation_mm: parseFloat(raw.precipitation.toFixed(1))
    }
  };
}

module.exports = { processScoring };
