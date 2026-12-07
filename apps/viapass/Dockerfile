FROM node:24-bookworm-slim
WORKDIR /app
COPY apps/viapass/ apps/viapass/
RUN mkdir -p /app/runtime && chown -R node:node /app/runtime
USER node
CMD ["node","apps/viapass/server.mjs"]
