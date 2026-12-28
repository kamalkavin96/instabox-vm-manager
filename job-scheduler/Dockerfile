FROM eclipse-temurin:25-jre-noble

WORKDIR /app

COPY target/job-scheduler.jar /app/app.jar

USER 1000:1000

ENV SCHEDULER_BIND_ADDRESS=0.0.0.0 SERVER_PORT=7860

EXPOSE 7860

ENTRYPOINT ["java", "-jar", "/app/app.jar"]