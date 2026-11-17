@echo off
setlocal

echo ===================================================
echo   FitNerve - Local Android APK Build
echo ===================================================
echo.

set "PROJECT_DIR=%~dp0"
set "ANDROID_DIR=%PROJECT_DIR%android"
set "GRADLE_USER_HOME=%USERPROFILE%\.gradle"
set "GRADLE_8143=%GRADLE_USER_HOME%\wrapper\dists\gradle-8.14.3-bin\cv11ve7ro1n3o1j4so8xd9n66\gradle-8.14.3\bin\gradle.bat"

echo [*] Regenerating the Android project and launcher icon from app.json...
pushd "%PROJECT_DIR%"
call npx expo prebuild --platform android --clean --no-install
if errorlevel 1 (
    echo [!] Expo prebuild failed.
    popd
    exit /b 1
)
popd

rem Ensure gradle memory and ARM-only architectures to prevent LLVM/clang OOM crash on Windows
powershell -Command "(Get-Content '%ANDROID_DIR%\gradle.properties') -replace 'reactNativeArchitectures=.*', 'reactNativeArchitectures=arm64-v8a,armeabi-v7a' -replace 'org.gradle.jvmargs=.*', 'org.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=1024m' | Set-Content '%ANDROID_DIR%\gradle.properties'"

if not exist "%ANDROID_DIR%\gradlew.bat" (
    echo [!] android\gradlew.bat was not found.
    exit /b 1
)

pushd "%ANDROID_DIR%"

set "GRADLE_ARGS=-PreactNativeArchitectures=arm64-v8a,armeabi-v7a -Dorg.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=1024m"

echo [*] Building release APK with the project's Gradle wrapper...
call gradlew.bat assembleRelease %GRADLE_ARGS%
if not errorlevel 1 goto release_success

if exist "%GRADLE_8143%" (
    echo [*] Wrapper failed. Trying cached Gradle 8.14.3 for release...
    call "%GRADLE_8143%" --no-daemon assembleRelease %GRADLE_ARGS%
    if not errorlevel 1 goto release_success
)

echo [*] Release build failed. Trying debug APK with the Gradle wrapper...
call gradlew.bat assembleDebug %GRADLE_ARGS%
if not errorlevel 1 goto debug_success

if exist "%GRADLE_8143%" (
    echo [*] Wrapper failed. Trying cached Gradle 8.14.3 for debug...
    call "%GRADLE_8143%" --no-daemon assembleDebug %GRADLE_ARGS%
    if not errorlevel 1 goto debug_success
)

popd
echo [!] APK build failed. Check Android Studio SDK/JDK configuration and Gradle network access.
exit /b 1

:release_success
set "APK_PATH=%ANDROID_DIR%\app\build\outputs\apk\release\app-release.apk"
set "BUILD_TYPE=Release"
goto verify_apk

:debug_success
set "APK_PATH=%ANDROID_DIR%\app\build\outputs\apk\debug\app-debug.apk"
set "BUILD_TYPE=Debug"

:verify_apk
popd
if not exist "%APK_PATH%" (
    echo [!] Gradle reported success, but the expected APK was not found:
    echo     %APK_PATH%
    exit /b 1
)

echo.
echo ===================================================
echo   Build successful: %BUILD_TYPE% APK
echo ===================================================
echo APK: %APK_PATH%
for %%F in ("%APK_PATH%") do echo Size: %%~zF bytes
echo.
exit /b 0
