FROM node:20-alpine
WORKDIR /app
COPY src/business-logic/service-recommendations/package*.json ./
RUN npm install --production
COPY src/shared/ ./src/shared/
COPY src/business-logic/service-recommendations/ ./src/business-logic/service-recommendations/
WORKDIR /app/src/business-logic/service-recommendations
EXPOSE 3004
ENV KAFKA_BROKER=kafka:9092
ENV KAFKA_CLIENT_ID=service-recommendations
ENV KAFKA_GROUP_ID=recommendations-group
CMD ["node", "index.js"]
