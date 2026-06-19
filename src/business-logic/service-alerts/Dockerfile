FROM node:20-alpine
WORKDIR /app
COPY src/business-logic/service-alerts/package*.json ./
RUN npm install --production
COPY src/shared/ ./src/shared/
COPY src/business-logic/service-alerts/ ./src/business-logic/service-alerts/
WORKDIR /app/src/business-logic/service-alerts
EXPOSE 3003
ENV KAFKA_BROKER=kafka:9092
ENV KAFKA_CLIENT_ID=service-alerts
ENV KAFKA_GROUP_ID=alerts-group
CMD ["node", "index.js"]
