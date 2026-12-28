FROM node:26-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

EXPOSE 5000

CMD ["sh", "-c", "set -eu; STORAGE_PATH=\"${MUSIC_STORAGE_PATH:-/app/storage/music}\"; SEED_PATH=\"${MUSIC_SEED_PATH:-}\"; mkdir -p \"$STORAGE_PATH\"; if [ -n \"$SEED_PATH\" ] && [ -d \"$SEED_PATH\" ]; then STORAGE_HAS_FILES=\"$(find \"$STORAGE_PATH\" -mindepth 1 -print -quit 2>/dev/null || true)\"; SEED_HAS_FILES=\"$(find \"$SEED_PATH\" -mindepth 1 -print -quit 2>/dev/null || true)\"; if [ -z \"$STORAGE_HAS_FILES\" ] && [ -n \"$SEED_HAS_FILES\" ]; then cp -a \"$SEED_PATH\"/. \"$STORAGE_PATH\"/; echo \"[startup] Seeded music storage from $SEED_PATH\"; fi; fi; exec npm start"]
