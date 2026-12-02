# Dashboard Solavi Group : un conteneur qui tourne en continu (SPEC §9).
# Image officielle Playwright : Node.js et le Chromium de la même version que la dépendance
# « playwright » (package.json), avec les bibliothèques système nécessaires au rendu PDF.
# À la mise à jour de playwright, mettre la même version ici.
FROM mcr.microsoft.com/playwright:v1.65.2-noble

WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

# Dépendances (outils de build compris), mises en cache tant que le lockfile ne change pas.
COPY package.json package-lock.json ./
RUN npm ci --include=dev

# Build, puis retrait des dépendances de développement.
COPY . .
RUN npm run build && npm prune --omit=dev && chown -R pwuser:pwuser /app

ENV NODE_ENV=production \
    PORT=3000
USER pwuser
EXPOSE 3000

# Les variables (SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY, SITE_URL)
# sont lues au démarrage : elles se règlent dans l'hébergeur, pas dans l'image.
CMD ["npx", "next", "start", "-H", "0.0.0.0"]
