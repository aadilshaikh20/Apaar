FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY src ./src
COPY scripts ./scripts
RUN mkdir -p logs && chown -R node:node /app
USER node
EXPOSE 5000
CMD ["node", "src/server.js"]
