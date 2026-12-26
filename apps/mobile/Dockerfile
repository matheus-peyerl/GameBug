# syntax=docker/dockerfile:1
# Gera o .apk do app GameBug sem instalar Java nem Android SDK na máquina.
# Contexto de build: raiz do repositório. Uso: corepack pnpm mobile:apk

FROM node:22-bookworm-slim AS sdk
# Versões de react-native 0.88.2, em gradle/libs.versions.toml. Ao atualizar o Expo, confira de novo.
ARG COMPILE_SDK=android-37.0
ARG BUILD_TOOLS=37.0.0
ARG NDK=27.1.12297006
# CMake padrão do Android Gradle Plugin.
ARG CMAKE=3.22.1
# Android command-line tools: número e SHA-256 de https://developer.android.com/studio
ARG CMDLINE_TOOLS=17093898
ARG CMDLINE_TOOLS_SHA256=c71a5ad028f8cd0ed744b0876beb0007f93d082a7ba3e215685bb2b6420da9d3
ENV ANDROID_HOME=/opt/android-sdk
ENV PATH=$PATH:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl git openjdk-17-jdk-headless unzip \
 && rm -rf /var/lib/apt/lists/*
RUN curl -fsSL --retry 5 -o /tmp/tools.zip "https://dl.google.com/android/repository/commandlinetools-linux-${CMDLINE_TOOLS}_latest.zip" \
 && echo "${CMDLINE_TOOLS_SHA256}  /tmp/tools.zip" | sha256sum -c - \
 && mkdir -p "$ANDROID_HOME/cmdline-tools" \
 && unzip -q /tmp/tools.zip -d "$ANDROID_HOME/cmdline-tools" \
 && mv "$ANDROID_HOME/cmdline-tools/cmdline-tools" "$ANDROID_HOME/cmdline-tools/latest" \
 && rm /tmp/tools.zip
RUN yes | sdkmanager --licenses > /dev/null \
 && sdkmanager --install "platform-tools" "platforms;${COMPILE_SDK}" "build-tools;${BUILD_TOOLS}" "cmake;${CMAKE}" "ndk;${NDK}" > /dev/null

FROM sdk AS build
RUN corepack enable
WORKDIR /repo
ENV CI=1 EXPO_NO_TELEMETRY=1 NODE_ENV=production
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/mobile/package.json apps/mobile/
RUN --mount=type=cache,target=/pnpm-store \
    pnpm install --frozen-lockfile --prod=false --filter "mobile..." --store-dir /pnpm-store --package-import-method copy
COPY packages/shared packages/shared
COPY apps/mobile apps/mobile
RUN pnpm --filter @gamebug/shared build
WORKDIR /repo/apps/mobile
RUN pnpm exec expo prebuild --platform android --no-install
# x86_64: emulador; arm64-v8a: celulares. Assinado com a chave pública de debug do Expo (não vai para loja).
RUN --mount=type=cache,target=/root/.gradle \
    cd android \
 && ./gradlew assembleRelease --no-daemon --console=plain -PreactNativeArchitectures=x86_64,arm64-v8a \
 && cp app/build/outputs/apk/release/app-release.apk /gamebug.apk \
 && "$ANDROID_HOME/build-tools/${BUILD_TOOLS:-37.0.0}/apksigner" verify --print-certs /gamebug.apk \
 && unzip -l /gamebug.apk | grep assets/index.android.bundle

FROM scratch AS apk
COPY --from=build /gamebug.apk /gamebug.apk
