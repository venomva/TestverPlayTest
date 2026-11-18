# TestverQA Playground — public practice site (playground.testver.com)
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY src ./src
COPY downloads ./downloads
RUN mkdir -p uploads && chown node:node uploads
USER node
ENV PORT=8080
EXPOSE 8080
CMD ["node", "src/server/index.js"]
