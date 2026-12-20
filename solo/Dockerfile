# 저장소 루트에서 docker build --platform linux/amd64 -f solo/Dockerfile ...
FROM node:24.22.3-trixie-slim@sha256:6709bf854652e2d21610e952df82ff9c0b98cc7315acdce75236bbb66bd8aa06 AS build
WORKDIR /build
COPY solo/package*.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY solo/*.mjs solo/app.jsx solo/index.html solo/style.css ./
RUN --network=none npm run build && node --test test.mjs

FROM node:24.22.3-trixie-slim@sha256:6709bf854652e2d21610e952df82ff9c0b98cc7315acdce75236bbb66bd8aa06
WORKDIR /app
COPY --chmod=0644 LICENSE ./
COPY --from=build /build/dist ./dist
COPY --from=build --chmod=0644 /build/server.mjs /build/database.mjs /build/store.mjs /build/ai.mjs /build/context.mjs /build/backup.mjs /build/index.html /build/style.css ./
RUN install -d -m 0700 -o 1000 -g 1000 /data /backups
ENV NODE_ENV=production BIND=0.0.0.0 PORT=8310 DATA_DIR=/data
USER 1000:1000
EXPOSE 8310
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 CMD ["node","-e","fetch('http://127.0.0.1:8310/readyz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node","server.mjs"]
