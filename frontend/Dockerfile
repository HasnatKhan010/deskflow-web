FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ENV API_URL=http://backend:4000
RUN npm run build && chown -R node:node .next
USER node
EXPOSE 3000
CMD ["npx", "next", "start", "-p", "3000"]
