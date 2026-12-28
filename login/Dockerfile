FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY server.mjs node.mjs page.mjs store.mjs ./
COPY assets assets/
COPY demo demo/
RUN mkdir /data && chown node:node /data
USER node
ENV PORT=8090 DATA_DIR=/data NODE_OPTIONS=--disable-warning=ExperimentalWarning
VOLUME /data
EXPOSE 8090
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8090/health || exit 1
CMD ["node", "server.mjs"]
