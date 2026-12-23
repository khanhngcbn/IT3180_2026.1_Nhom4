# Giao diện React: build bằng Node rồi phục vụ file tĩnh bằng Nginx.
FROM node:20-alpine AS build
WORKDIR /app

# Địa chỉ backend được gắn vào bản build (React chỉ đọc biến REACT_APP_* lúc build)
ARG REACT_APP_API_BASE_URL=http://localhost:9090
ENV REACT_APP_API_BASE_URL=$REACT_APP_API_BASE_URL
ENV CI=false

# Cài đúng phiên bản trong package-lock.json; --ignore-scripts bỏ qua preinstall npm-force-resolutions
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps --ignore-scripts

COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
