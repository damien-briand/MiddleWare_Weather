const { computeRecommendations, extractWeatherMetrics } = require('../../shared/logic');

function processRecommendations(weatherData) {
  const { raw } = weatherData;
  const { temp, feels, humidity, wind, code } = extractWeatherMetrics(raw);
  const recommendations = computeRecommendations(temp, feels, code, wind, humidity);

  return { recommendations };
}

module.exports = { processRecommendations };
