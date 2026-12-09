# Backend Node/Express de Bichomanía
FROM node:22-slim
WORKDIR /app

# Primero solo las dependencias (se reutiliza la capa si package.json no cambia)
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .
ENV NODE_ENV=production
EXPOSE 3001
CMD ["node", "index.js"]
