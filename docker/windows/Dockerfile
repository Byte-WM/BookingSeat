# escape=`
# Cinema as a Windows container, for a Windows Server host (Server 2025 = ltsc2025).
# Don't run `docker build` on this file directly: docker/windows/build.ps1 builds the site
# first and hands Docker a folder with only the built output, then builds this image.
ARG WINDOWS_TAG=ltsc2025
FROM mcr.microsoft.com/windows/servercore:${WINDOWS_TAG}

SHELL ["powershell", "-NoProfile", "-Command", "$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue';"]

# Node.js: the newest release of this major line, from nodejs.org.
ARG NODE_MAJOR=22
RUN $v = ((Invoke-RestMethod https://nodejs.org/dist/index.json) | Where-Object { $_.version -like ('v' + $env:NODE_MAJOR + '.*') } | Select-Object -First 1).version; `
    Write-Host "Installing Node.js $v"; `
    Invoke-WebRequest "https://nodejs.org/dist/$v/node-$v-win-x64.zip" -OutFile C:\node.zip; `
    Expand-Archive C:\node.zip C:\; `
    Rename-Item "C:\node-$v-win-x64" C:\nodejs; `
    Remove-Item C:\node.zip

ENV PATH="C:\nodejs;C:\Windows\system32;C:\Windows;C:\Windows\System32\WindowsPowerShell\v1.0" `
    NODE_ENV=production `
    NEXT_TELEMETRY_DISABLED=1 `
    PORT=3000 `
    HOSTNAME=0.0.0.0

# The Next.js standalone server, its static files and public/ (assembled by build.ps1).
WORKDIR C:\app
COPY . .

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 `
  CMD powershell -NoProfile -Command "try { Invoke-WebRequest http://127.0.0.1:3000/ -UseBasicParsing -TimeoutSec 8 | Out-Null; exit 0 } catch { exit 1 }"
CMD ["node.exe", "server.js"]
