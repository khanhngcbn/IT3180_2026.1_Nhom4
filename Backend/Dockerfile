# Backend Spring Boot (Java 17). Dùng cho Render và cho docker compose ở thư mục gốc.
FROM maven:3.10.2-eclipse-temurin-27 AS build
WORKDIR /app
# Tải thư viện trước để lần build sau dùng lại cache khi chỉ đổi mã nguồn
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B clean package -DskipTests

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 9090
ENTRYPOINT ["java", "-jar", "app.jar"]
