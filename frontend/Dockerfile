# Frontend React de Bichomanía: se compila con Node y se sirve con nginx
FROM node:22-slim AS compilacion
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG REACT_APP_API_URL=http://localhost:8001
ENV REACT_APP_API_URL=$REACT_APP_API_URL
ENV CI=false
RUN npm run build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=compilacion /app/build /usr/share/nginx/html
EXPOSE 80
