FROM docker.io/library/node:24-alpine AS builder

WORKDIR /app

COPY src/package.json src/package-lock.json ./

RUN npm ci --omit=dev

COPY src/index.js ./

FROM docker.io/library/alpine:3.24

ARG NODE_VERSION=24

RUN apk add --no-cache \
    nodejs~=${NODE_VERSION} \
    curl~=8

WORKDIR /app

COPY --from=builder /app /app

RUN chgrp -R 0 /app && \
    chmod -R g+rwX /app

USER 1031

EXPOSE 3000
CMD ["node", "index.js"]
