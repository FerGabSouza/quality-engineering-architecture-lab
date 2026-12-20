# Build context is the repository root so the workspace lockfile is used.
FROM node:22-alpine AS build
WORKDIR /repo
COPY package.json package-lock.json ./
COPY apps/shop-api/package.json apps/shop-api/
# Optional corporate/proxy CA: docker build --secret id=extra_ca,src=/path/ca.crt ...
RUN --mount=type=secret,id=extra_ca,required=false \
    NODE_EXTRA_CA_CERTS=/run/secrets/extra_ca \
    npm ci --workspace apps/shop-api --include-workspace-root=false --ignore-scripts
COPY apps/shop-api apps/shop-api
# npm nests a dependency under the workspace when its version clashes with a hoisted one;
# the folder is created either way so the COPY below never fails.
RUN npm run build --workspace apps/shop-api && npm prune --omit=dev --workspace apps/shop-api \
    && mkdir -p apps/shop-api/node_modules

FROM node:22-alpine
ENV NODE_ENV=production STOREFRONT_DIR=/app/storefront
WORKDIR /app/apps/shop-api
COPY --from=build /repo/node_modules /app/node_modules
COPY --from=build /repo/apps/shop-api/node_modules ./node_modules
COPY --from=build /repo/apps/shop-api/dist ./dist
COPY --from=build /repo/apps/shop-api/openapi.yaml /repo/apps/shop-api/package.json ./
COPY apps/storefront/src /app/storefront
USER node
EXPOSE 3000
HEALTHCHECK --interval=5s --timeout=3s --retries=12 CMD wget -qO- http://127.0.0.1:3000/health || exit 1
CMD ["node", "dist/server.js"]
