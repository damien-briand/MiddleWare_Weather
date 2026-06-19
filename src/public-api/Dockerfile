FROM node:20-alpine
WORKDIR /app
COPY src/public-api/package*.json ./
RUN npm install --production
COPY src/public-api/ ./src/public-api/
WORKDIR /app/src/public-api
EXPOSE 3005
ENV API_CONSUMER_URL=http://api-consumer:3001
ENV SCORING_URL=http://service-scoring:3002
ENV ALERTS_URL=http://service-alerts:3003
ENV RECOMMENDATIONS_URL=http://service-recommendations:3004
CMD ["node", "index.js"]
