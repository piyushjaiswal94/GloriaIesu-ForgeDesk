plugins { id("com.android.application") }
android {
    namespace = "com.piyushjaiswal94.forgedesk"
    compileSdk = 36
    defaultConfig {
        applicationId = "com.piyushjaiswal94.forgedesk"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "0.1.0-beta.1"
    }
    sourceSets["main"].assets.srcDir("../../shared")
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
