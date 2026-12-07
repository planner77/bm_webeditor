FROM node:24.22.3-trixie-slim@sha256:6709bf854652e2d21610e952df82ff9c0b98cc7315acdce75236bbb66bd8aa06 AS build

WORKDIR /opt/bm-webeditor
COPY . .
ARG BM_SOURCE_REVISION
ARG BM_PRODUCT_VERSION
RUN test "$(node --version)" = v24.22.3 && test "$(npm --version)" = 11.19.1 \
    && npm ci --strict-peer-deps --engine-strict --no-audit
RUN --network=none npm run build:hub && npm run build:doc-a && npm run verify:admission
RUN --network=none node --input-type=module <<'JS'
import { appDirectories, buildRevision, expectedBuildInfo, requireReleaseBuildInfo } from './scripts/build-artifact.mjs'
const root = process.cwd()
const revision = buildRevision(root, process.env)
for (const [app, directory] of Object.entries(appDirectories)) {
  requireReleaseBuildInfo(directory + '/dist', expectedBuildInfo(root, app, 'production', revision))
}
JS
RUN --network=none rm -rf node_modules/@typescript node_modules/typescript node_modules/@playwright \
    node_modules/playwright node_modules/playwright-core node_modules/@vitest node_modules/vitest \
    node_modules/lightningcss node_modules/lightningcss-linux-x64-gnu \
    && install -d -m 0700 -o 65532 -g 65532 /release-local /release-local/feedback

FROM cgr.dev/chainguard/glibc-dynamic@sha256:741ce12840cf24c4ac157cb678b6ef8c32b5828d16cd3bd36afdfe28b0038174
WORKDIR /opt/bm-webeditor
ARG BM_SOURCE_REVISION
ARG BM_PRODUCT_VERSION
LABEL org.opencontainers.image.source="https://github.com/planner77/bm_webeditor" \
      org.opencontainers.image.revision="$BM_SOURCE_REVISION" \
      org.opencontainers.image.version="$BM_PRODUCT_VERSION" \
      org.opencontainers.image.description="Local Hub and Tiptap NATIVE/EXTENDED benchmark"
ENV NODE_ENV=production \
    BM_RELEASE_REVISION="$BM_SOURCE_REVISION" \
    BM_RELEASE_PRODUCT_VERSION="$BM_PRODUCT_VERSION"

COPY --from=build /usr/local/bin/node /usr/local/bin/node
COPY --from=build /usr/local/LICENSE /usr/local/share/doc/node/LICENSE
COPY --from=build /opt/bm-webeditor/node_modules ./node_modules
COPY --from=build /opt/bm-webeditor/package.json /opt/bm-webeditor/package-lock.json /opt/bm-webeditor/LICENSE /opt/bm-webeditor/THIRD_PARTY_NOTICES.txt /opt/bm-webeditor/vite.foundation.mjs ./
COPY --from=build /opt/bm-webeditor/apps/benchmark/vite.config.mjs /opt/bm-webeditor/apps/benchmark/package.json ./apps/benchmark/
COPY --from=build /opt/bm-webeditor/apps/benchmark/dist ./apps/benchmark/dist
COPY --from=build /opt/bm-webeditor/apps/doc-tiptap/vite.config.mjs /opt/bm-webeditor/apps/doc-tiptap/package.json ./apps/doc-tiptap/
COPY --from=build /opt/bm-webeditor/apps/doc-tiptap/dist ./apps/doc-tiptap/dist
COPY --from=build /opt/bm-webeditor/packages/contracts/src/feedback.mts ./packages/contracts/src/
COPY --from=build /opt/bm-webeditor/packages/fixtures/data/v1/manifest.json ./packages/fixtures/data/v1/
COPY --from=build /opt/bm-webeditor/packages/fixtures/src/doc-a-native-cases.json ./packages/fixtures/src/
COPY --from=build /opt/bm-webeditor/scripts/local-feedback ./scripts/local-feedback
COPY --from=build /opt/bm-webeditor/scripts/admission-boundary.mjs /opt/bm-webeditor/scripts/container-preview.mjs /opt/bm-webeditor/scripts/build-artifact.mjs /opt/bm-webeditor/scripts/build-info.mjs ./scripts/
COPY --from=build --chown=65532:65532 /release-local ./.local
VOLUME ["/opt/bm-webeditor/.local"]
USER 65532:65532
CMD ["node", "scripts/container-preview.mjs"]
