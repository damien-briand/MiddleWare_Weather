FROM node:20-alpine
WORKDIR /app
COPY src/business-logic/service-scoring/package*.json ./
RUN npm install --production
COPY src/shared/ ./src/shared/
COPY src/business-logic/service-scoring/ ./src/business-logic/service-scoring/
WORKDIR /app/src/business-logic/service-scoring
EXPOSE 3002
ENV KAFKA_BROKER=kafka:9092
ENV KAFKA_CLIENT_ID=service-scoring
ENV KAFKA_GROUP_ID=scoring-group
CMD ["node", "index.js"]
