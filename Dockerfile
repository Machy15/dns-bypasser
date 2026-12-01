FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=optional
COPY . .
ENV PORT=3030
EXPOSE 3030
CMD ["node", "server.js"]
