const { computeAlert, extractWeatherMetrics } = require('../../shared/logic');

function processAlerts(weatherData) {
  const { raw } = weatherData;
  const { temp, wind, code } = extractWeatherMetrics(raw);
  const alert = computeAlert(temp, code, wind);

  return {
    alerts: [alert]
  };
}

module.exports = { processAlerts };
