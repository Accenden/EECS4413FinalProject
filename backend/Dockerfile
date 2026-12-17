FROM eclipse-temurin:21-jdk AS build
WORKDIR /source
COPY .mvn .mvn
COPY mvnw pom.xml ./
COPY src/main src/main
RUN sh mvnw -B -Dmaven.test.skip=true package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /source/target/*.jar /app/store.jar
USER 10001
EXPOSE 8080
ENTRYPOINT ["java","-jar","/app/store.jar"]
