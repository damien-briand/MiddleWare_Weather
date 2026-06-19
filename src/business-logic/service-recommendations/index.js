const express = require('express');
const { createKafka, startConsumerWithRetry } = require('../../shared/kafka-config');
const { createRequestStore } = require('../../shared/request-store');
const { processRecommendations } = require('./processor');

const app = express();
const PORT = 3004;

const KAFKA_CLIENT_ID = process.env.KAFKA_CLIENT_ID || 'service-recommendations';
const KAFKA_GROUP_ID = process.env.KAFKA_GROUP_ID || 'recommendations-group';

const kafka = createKafka(KAFKA_CLIENT_ID);
const store = createRequestStore();
let consumer;

app.get('/recommendations/:requestId', (req, res) => {
  const { requestId } = req.params;
  const result = store.get(requestId);

  if (result) {
    return res.json({ requestId, ...result });
  }

  if (store.isPending(requestId) || store.has(requestId)) {
    return res.status(202).json({ status: 'pending' });
  }

  return res.status(404).json({ error: 'not found' });
});

async function start() {
  try {
    consumer = await startConsumerWithRetry(kafka, KAFKA_GROUP_ID, async ({ message }) => {
      try {
        const payload = JSON.parse(message.value.toString());
        const { requestId, weatherData } = payload;

        store.markPending(requestId);
        const result = processRecommendations(weatherData);
        store.set(requestId, result);
      } catch (err) {
        console.error('[Kafka] Message processing error:', err.message);
      }
    });
    console.log(`[Kafka] Consumer connected (group: ${KAFKA_GROUP_ID})`);
  } catch (err) {
    console.error('[Kafka] Consumer connection failed:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`Recommendations service started on http://localhost:${PORT}`);
  });
}

async function shutdown() {
  if (consumer) {
    await consumer.disconnect().catch(() => {});
  }
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

start();
