FROM node:24-alpine

ENV NODE_ENV=production \
    PORT=8888 \
    PORTAL_HOST=0.0.0.0 \
    PORTAL_DATA_DIR=/data \
    PORTAL_OPEN=0

WORKDIR /app
COPY --chown=node:node . .
RUN mkdir -p /data && chown node:node /data

USER node
VOLUME ["/data"]
EXPOSE 8888

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8888/api/auth/status || exit 1

CMD ["node", "server.js"]
