# Bridge image: Node + the document readers used by POST /inspect (PDF text layer and OCR for Arabic and English).
FROM node:22-alpine
RUN apk add --no-cache poppler-utils tesseract-ocr tesseract-ocr-data-ara tesseract-ocr-data-eng
WORKDIR /app
COPY server.mjs package.json ./
USER node
CMD ["node", "server.mjs"]
