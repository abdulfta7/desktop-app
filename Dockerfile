FROM node:20-alpine

WORKDIR /app

# نسخ ملفات المشروع
COPY package*.json ./
COPY tsconfig.json ./
COPY next.config.ts ./
COPY tailwind.config.ts ./
COPY postcss.config.mjs ./
COPY eslint.config.mjs ./

# تثبيت الحزم
RUN npm install --legacy-peer-deps

# نسخ باقي الملفات
COPY . .

# بناء المشروع
RUN npm run build

# تشغيل المشروع
EXPOSE 3000
CMD ["npm", "start"]