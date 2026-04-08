FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY server.js .
RUN mkdir -p /data/logos
ENV PORT=3001
ENV FILES_DIR=/data/logos
ENV API_KEY=matcon-logos-2024
EXPOSE 3001
CMD ["node", "server.js"]
