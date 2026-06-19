FROM node:20-alpine
WORKDIR /app
COPY src/api-consumer/package*.json ./
RUN npm install --production
COPY src/shared/ ./src/shared/
COPY src/api-consumer/ ./src/api-consumer/
WORKDIR /app/src/api-consumer
EXPOSE 3001
ENV REDIS_URL=redis://redis:6379
ENV KAFKA_BROKER=kafka:9092
ENV KAFKA_CLIENT_ID=api-consumer
CMD ["node", "index.js"]
