-keep class com.simplecaller.launcher.MainActivity$LauncherBridge { *; }
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
