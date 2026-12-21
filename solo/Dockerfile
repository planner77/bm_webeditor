# 저장소 루트에서 docker build --platform linux/amd64 -f solo/Dockerfile ...
FROM node:24.24.0-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS build
WORKDIR /build
COPY solo/package*.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY solo/*.mjs solo/app.jsx solo/index.html solo/style.css ./
COPY solo/document ./document
COPY solo/editor ./editor
RUN --network=none npm run build && node --test test.mjs
RUN install -d -m 0700 /volumes/data /volumes/backups

# Keep the signed APK package inventory with the minimal runtime.
FROM alpine:3.25@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e AS libs
RUN apk --no-cache --root /runtime --initdb --keys-dir /etc/apk/keys --repositories-file /etc/apk/repositories add \
    ca-certificates-bundle=20261020-r0 musl=1.2.6-r7 libgcc=15.2.0-r9 libstdc++=15.2.0-r9

FROM scratch
COPY --from=libs /runtime/ /
COPY --from=libs /usr/lib/os-release /etc/os-release
COPY --from=build /usr/local/bin/node /usr/local/bin/node
COPY --from=build /usr/local/LICENSE /usr/local/share/doc/node/LICENSE
COPY --from=build --chown=1000:1000 /volumes/ /
WORKDIR /app
COPY --chmod=0644 LICENSE ./
COPY --from=build /build/dist ./dist
COPY --from=build --chmod=0644 /build/server.mjs /build/database.mjs /build/store.mjs /build/content.mjs /build/extensions.mjs /build/schema.mjs /build/protocol.mjs /build/ai.mjs /build/budget.mjs /build/tool-schema.mjs /build/tools.mjs /build/related.mjs /build/profiles.mjs /build/context.mjs /build/backup.mjs /build/images.mjs /build/index.html /build/style.css ./
ENV PATH=/usr/local/bin NODE_ENV=production BIND=0.0.0.0 PORT=8310 DATA_DIR=/data
USER 1000:1000
EXPOSE 8310
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 CMD ["node","-e","fetch('http://127.0.0.1:8310/readyz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node","server.mjs"]
