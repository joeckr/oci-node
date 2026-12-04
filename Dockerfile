FROM public.ecr.aws/awsguru/aws-lambda-adapter:1.1.0 AS lambda-adapter

FROM docker.io/library/node:26-alpine AS builder

WORKDIR /app

COPY src/package.json src/package-lock.json ./

RUN npm ci --omit=dev

COPY src/index.js ./

FROM docker.io/library/alpine:3.25

ARG NODE_VERSION=26

RUN apk add --no-cache \
    nodejs~=${NODE_VERSION} \
    curl~=8

COPY --from=lambda-adapter /lambda-adapter /opt/extensions/lambda-adapter

WORKDIR /app

COPY --from=builder /app /app

RUN chgrp -R 0 /app && \
    chmod -R g+rwX /app

USER 1031

ENV AWS_LWA_PORT=3000
EXPOSE 3000
CMD ["node", "index.js"]
