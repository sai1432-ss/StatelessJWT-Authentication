# Use Node.js 20 LTS as the base image
FROM node:20-slim

# Install system dependencies: openssl (for keys), curl (for healthchecks), and jq (for testing)
RUN apt-get update && apt-get install -y \
    openssl \
    curl \
    jq \
    && rm -rf /var/lib/apt/lists/*

# Set the working directory
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# Copy the rest of the application code
COPY . .

# Ensure scripts are executable
RUN chmod +x generate-keys.sh
RUN chmod +x test-auth-flow.sh

# Expose the API port
EXPOSE 8080

# Start the application using server.js
CMD ["sh", "-c", "./generate-keys.sh && node server.js"]