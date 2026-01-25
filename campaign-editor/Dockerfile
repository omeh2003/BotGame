# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Build client
RUN npm run build

# Build server
RUN npm run build:server

# Production stage
FROM node:20-alpine AS production

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install production dependencies only
RUN npm install --omit=dev

# Copy built files from builder
COPY --from=builder /app/dist ./dist

# Create campaigns directory (will be mounted as volume)
RUN mkdir -p /app/campaigns

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000
ENV CAMPAIGNS_PATH=/app/campaigns

# Expose port
EXPOSE 3000

# Start server
CMD ["node", "dist/server/index.js"]
