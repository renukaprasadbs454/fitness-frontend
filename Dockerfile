# Stage 1: Build Expo Web bundle
FROM node:20-slim AS builder

WORKDIR /app

# Copy dependency manifests
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy application source files
COPY . .

# Pass API base URL for Expo build
ARG EXPO_PUBLIC_API_BASE_URL=https://api-fitnerve.kwiko.org/api/v1
ENV EXPO_PUBLIC_API_BASE_URL=${EXPO_PUBLIC_API_BASE_URL}

# Export web application
RUN npx expo export -p web

# Stage 2: Serve using Nginx
FROM nginx:alpine

# Copy static build to Nginx public directory
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

