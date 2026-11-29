# Copy worker JAR into this directory before build:
#   cp ../backend/target/backend-1.0.0-worker.jar .
FROM eclipse-temurin:21-jre-jammy

# UID/GID pinned so sandbox-runner can mount /work tmpfs as this user.
RUN groupadd -r -g 10001 sandbox \
    && useradd -r -u 10001 -g sandbox -d /opt/worker sandbox

WORKDIR /opt/worker
COPY backend-1.0.0-worker.jar /opt/worker/worker.jar
RUN chown -R sandbox:sandbox /opt/worker

USER sandbox

ENTRYPOINT ["java", "-Xmx64m", "-XX:MaxMetaspaceSize=48m", "-XX:+ExitOnOutOfMemoryError", "-jar", "/opt/worker/worker.jar"]
