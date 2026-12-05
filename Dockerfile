FROM node:22-alpine

WORKDIR /app

# Install backend dependencies
COPY backend/package*.json ./backend/
RUN npm --prefix backend ci --omit=dev

# Install & build frontend
COPY frontend/package*.json ./frontend/
RUN npm --prefix frontend ci
COPY frontend ./frontend
RUN npm --prefix frontend run build

# Copy backend source
COPY backend ./backend
RUN mkdir -p /app/backend/data /app/backend/uploads

ENV NODE_ENV=production
ENV PORT=5001

EXPOSE 5001

CMD ["node", "backend/src/server.js"]
