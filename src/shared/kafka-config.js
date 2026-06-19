const { Kafka } = require('kafkajs');

const WEATHER_RAW_TOPIC = 'weather.raw';

function createKafka(clientId) {
  const broker = process.env.KAFKA_BROKER || 'localhost:9092';

  return new Kafka({
    clientId,
    brokers: [broker],
    retry: {
      initialRetryTime: 300,
      retries: 10
    }
  });
}

async function ensureTopic(kafka, topic = WEATHER_RAW_TOPIC) {
  const admin = kafka.admin();
  await admin.connect();
  try {
    const existing = await admin.listTopics();
    if (!existing.includes(topic)) {
      await admin.createTopics({
        topics: [{ topic, numPartitions: 1, replicationFactor: 1 }],
        waitForLeaders: true
      });
    }
  } finally {
    await admin.disconnect();
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function startConsumerWithRetry(kafka, groupId, eachMessageHandler, maxAttempts = 15) {
  const consumer = kafka.consumer({ groupId });

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await ensureTopic(kafka);
      await consumer.connect();
      await consumer.subscribe({ topic: WEATHER_RAW_TOPIC, fromBeginning: false });
      await consumer.run({ eachMessage: eachMessageHandler });
      return consumer;
    } catch (err) {
      console.warn(`[Kafka] Attempt ${attempt}/${maxAttempts} failed:`, err.message);
      await consumer.disconnect().catch(() => {});
      if (attempt === maxAttempts) {
        throw err;
      }
      await sleep(Math.min(attempt * 1000, 5000));
    }
  }

  return consumer;
}

module.exports = {
  createKafka,
  ensureTopic,
  startConsumerWithRetry,
  sleep,
  WEATHER_RAW_TOPIC
};
