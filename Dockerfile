# Verifica la app en un entorno limpio: typecheck, pruebas y build.
# La interfaz (Electron) corre en tu escritorio con `npm run dev`, no en el contenedor.
FROM node:22-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
CMD ["sh", "-c", "npm run check && npm run build"]
