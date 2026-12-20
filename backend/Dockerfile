# kidoobi API: no npm dependencies, only the server and the DB reader.
FROM node:22-alpine
WORKDIR /app
COPY server.mjs package.json ./
COPY boardtree/canon.mjs boardtree/format.mjs boardtree/lib.mjs boardtree/
USER node
ENV PORT=8080 BOARDTREE_DIR=/data/boardtrees
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/api/health || exit 1
CMD ["node", "server.mjs"]
