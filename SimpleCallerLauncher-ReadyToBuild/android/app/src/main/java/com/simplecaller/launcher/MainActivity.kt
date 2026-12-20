package com.simplecaller.launcher

import android.Manifest
import android.annotation.SuppressLint
import android.app.role.RoleManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.database.ContentObserver
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.telecom.TelecomManager
import android.view.KeyEvent
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat

class MainActivity : AppCompatActivity(), CallController.Listener {

    private lateinit var webView: WebView
    private var pendingPhoneCall: String? = null
    private var pendingWebPermissionRequest: PermissionRequest? = null
    private var volumeObserver: ContentObserver? = null
    private var screenReceiverRegistered = false

    private val screenAndPowerReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent?) {
            val action = intent?.action ?: return
            if (!CallController.isCallActive) return

            if (action == Intent.ACTION_SCREEN_OFF) {
                CallController.handlePowerOrScreenOffAttempt(this@MainActivity)
            } else if (action == "android.intent.action.CLOSE_SYSTEM_DIALOGS") {
                val reason = intent.getStringExtra("reason")
                if (reason == "globalactions") {
                    CallController.handlePowerOrScreenOffAttempt(this@MainActivity)
                }
            }
        }
    }

    private val callPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            val number = pendingPhoneCall
            pendingPhoneCall = null
            if (!number.isNullOrBlank()) {
                launchCallIntent(number, directCall = granted)
            }
        }

    private val micPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            val request = pendingWebPermissionRequest
            pendingWebPermissionRequest = null
            if (request != null) {
                if (granted) {
                    request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                } else {
                    request.deny()
                }
            }
        }

    private val homeRoleLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
            notifyDefaultStates()
        }

    private val dialerRoleLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
            notifyDefaultStates()
        }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        CallController.setListener(this)

        webView = WebView(this)
        setContentView(webView)

        configureFullscreenLauncherWindow()
        setupWebView()
        setupLauncherBackLock()
        registerPowerAndVolumeGuards()

        // Ensure voice call volume starts at maximum on launch
        volumeControlStream = AudioManager.STREAM_VOICE_CALL
        CallController.forceMaxCallVolume(this)

        webView.loadUrl("file:///android_asset/web/index.html")
        handleIncomingTelIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIncomingTelIntent(intent)
    }

    override fun onResume() {
        super.onResume()
        CallController.setListener(this)
        configureFullscreenLauncherWindow()
        CallController.forceMaxCallVolume(this)
        updateScreenAwakeFlags(CallController.isCallActive)
        notifyDefaultStates()
    }

    override fun onDestroy() {
        CallController.setListener(null)
        unregisterPowerAndVolumeGuards()
        super.onDestroy()
    }

    private fun handleIncomingTelIntent(intent: Intent?) {
        val data = intent?.data ?: return
        if (data.scheme == "tel") {
            val number = Uri.decode(data.schemeSpecificPart ?: "")
            if (number.isNotBlank()) {
                placePhoneCall(number)
            }
        }
    }

    private fun configureFullscreenLauncherWindow() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false)
            window.insetsController?.let { controller ->
                controller.hide(WindowInsets.Type.navigationBars())
                controller.systemBarsBehavior =
                    WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            }
        } else {
            @Suppress("DEPRECATION")
            window.decorView.systemUiVisibility = (
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                )
        }
    }

    private fun updateScreenAwakeFlags(keepAwake: Boolean) {
        runOnUiThread {
            if (keepAwake) {
                window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                    setShowWhenLocked(true)
                    setTurnScreenOn(true)
                } else {
                    @Suppress("DEPRECATION")
                    window.addFlags(
                        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                            WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
                            WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
                    )
                }
            } else {
                window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebView() {
        // Hardware layer keeps scrolling and touch feedback smooth on low-end/older Android phones
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = true
            mediaPlaybackRequiresUserGesture = false
            cacheMode = WebSettings.LOAD_DEFAULT
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                safeBrowsingEnabled = false
            }
        }

        // Disable long-press text selection/context menu inside launcher
        webView.isLongClickable = false
        webView.setOnLongClickListener { true }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val url = request?.url?.toString() ?: return true
                if (url.startsWith("file:///android_asset/")) {
                    return false
                }
                if (url.startsWith("tel:")) {
                    val number = Uri.decode(url.removePrefix("tel:"))
                    placePhoneCall(number)
                    return true
                }
                return true
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest?) {
                if (request == null) return
                val wantsMic = request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
                if (!wantsMic) {
                    request.deny()
                    return
                }
                val hasMic = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.RECORD_AUDIO
                ) == PackageManager.PERMISSION_GRANTED

                if (hasMic) {
                    request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                } else {
                    pendingWebPermissionRequest = request
                    micPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
                }
            }
        }

        webView.addJavascriptInterface(LauncherBridge(), "AndroidCaller")
    }

    private fun setupLauncherBackLock() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('android-launcher-back'));",
                    null
                )
            }
        })
    }

    private fun registerPowerAndVolumeGuards() {
        val filter = IntentFilter().apply {
            addAction(Intent.ACTION_SCREEN_OFF)
            @Suppress("DEPRECATION")
            addAction("android.intent.action.CLOSE_SYSTEM_DIALOGS")
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(screenAndPowerReceiver, filter, Context.RECEIVER_EXPORTED)
        } else {
            registerReceiver(screenAndPowerReceiver, filter)
        }
        screenReceiverRegistered = true

        volumeObserver = object : ContentObserver(Handler(Looper.getMainLooper())) {
            override fun onChange(selfChange: Boolean) {
                super.onChange(selfChange)
                // Always lock call volume to maximum; never allow lowering it
                CallController.forceMaxCallVolume(this@MainActivity)
            }
        }
        contentResolver.registerContentObserver(
            Settings.System.CONTENT_URI,
            true,
            volumeObserver!!
        )
    }

    private fun unregisterPowerAndVolumeGuards() {
        if (screenReceiverRegistered) {
            runCatching { unregisterReceiver(screenAndPowerReceiver) }
            screenReceiverRegistered = false
        }
        volumeObserver?.let {
            runCatching { contentResolver.unregisterContentObserver(it) }
            volumeObserver = null
        }
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        when (event.keyCode) {
            KeyEvent.KEYCODE_VOLUME_DOWN,
            KeyEvent.KEYCODE_VOLUME_MUTE -> {
                // Block lowering or muting system call volume and snap back to max
                CallController.forceMaxCallVolume(this)
                return true
            }
            KeyEvent.KEYCODE_POWER -> {
                if (CallController.isCallActive && event.action == KeyEvent.ACTION_DOWN) {
                    CallController.handlePowerOrScreenOffAttempt(this)
                    return true
                }
            }
        }
        return super.dispatchKeyEvent(event)
    }

    override fun onCallStateUpdated(state: String, phoneNumber: String, isIncoming: Boolean) {
        updateScreenAwakeFlags(state != "DISCONNECTED")
        val safeNumber = phoneNumber.replace("'", "")
        webView.post {
            webView.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('android-call-state', { detail: { state: '$state', phone: '$safeNumber', isIncoming: $isIncoming } }));",
                null
            )
        }
    }

    override fun onPowerAttemptDuringCall() {
        webView.post {
            webView.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('android-power-warning'));",
                null
            )
        }
    }

    private fun placePhoneCall(rawNumber: String) {
        val cleanNumber = rawNumber.replace(Regex("[^0-9+*#]"), "")
        if (cleanNumber.isBlank()) return

        CallController.forceMaxCallVolume(this)
        updateScreenAwakeFlags(true)

        val hasCallPermission = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.CALL_PHONE
        ) == PackageManager.PERMISSION_GRANTED

        if (hasCallPermission) {
            launchCallIntent(cleanNumber, directCall = true)
        } else {
            pendingPhoneCall = cleanNumber
            callPermissionLauncher.launch(Manifest.permission.CALL_PHONE)
        }
    }

    private fun launchCallIntent(number: String, directCall: Boolean) {
        if (directCall && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && isDefaultDialerApp()) {
            val telecom = getSystemService(Context.TELECOM_SERVICE) as? TelecomManager
            if (telecom != null) {
                runCatching {
                    telecom.placeCall(Uri.fromParts("tel", number, null), Bundle())
                    return
                }
            }
        }
        val action = if (directCall) Intent.ACTION_CALL else Intent.ACTION_DIAL
        val intent = Intent(action).apply {
            data = Uri.parse("tel:${Uri.encode(number)}")
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        runCatching { startActivity(intent) }
    }

    private fun isDefaultHomeLauncher(): Boolean {
        val intent = Intent(Intent.ACTION_MAIN).apply {
            addCategory(Intent.CATEGORY_HOME)
        }
        val resolveInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            packageManager.resolveActivity(
                intent,
                PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_DEFAULT_ONLY.toLong())
            )
        } else {
            @Suppress("DEPRECATION")
            packageManager.resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY)
        }
        return resolveInfo?.activityInfo?.packageName == packageName
    }

    private fun isDefaultDialerApp(): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true
        val telecom = getSystemService(Context.TELECOM_SERVICE) as? TelecomManager ?: return false
        return telecom.defaultDialerPackage == packageName
    }

    private fun openDefaultLauncherChooser() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = getSystemService(RoleManager::class.java)
            if (roleManager != null && roleManager.isRoleAvailable(RoleManager.ROLE_HOME)) {
                if (!roleManager.isRoleHeld(RoleManager.ROLE_HOME)) {
                    homeRoleLauncher.launch(roleManager.createRequestRoleIntent(RoleManager.ROLE_HOME))
                    return
                }
            }
        }
        val settingsIntent = Intent(Settings.ACTION_HOME_SETTINGS)
        runCatching { startActivity(settingsIntent) }
    }

    private fun openDefaultDialerChooser() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = getSystemService(RoleManager::class.java)
            if (roleManager != null && roleManager.isRoleAvailable(RoleManager.ROLE_DIALER)) {
                if (!roleManager.isRoleHeld(RoleManager.ROLE_DIALER)) {
                    dialerRoleLauncher.launch(roleManager.createRequestRoleIntent(RoleManager.ROLE_DIALER))
                    return
                }
            }
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            val intent = Intent(TelecomManager.ACTION_CHANGE_DEFAULT_DIALER).apply {
                putExtra(TelecomManager.EXTRA_CHANGE_DEFAULT_DIALER_PACKAGE_NAME, packageName)
            }
            runCatching { startActivity(intent) }
        }
    }

    private fun notifyDefaultStates() {
        val isHome = isDefaultHomeLauncher()
        val isDialer = isDefaultDialerApp()
        webView.post {
            webView.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('android-default-launcher-changed', { detail: { isDefault: $isHome, isDialer: $isDialer } }));",
                null
            )
        }
    }

    inner class LauncherBridge {
        @JavascriptInterface
        fun isAndroidLauncher(): Boolean = true

        @JavascriptInterface
        fun isDefaultLauncher(): Boolean = isDefaultHomeLauncher()

        @JavascriptInterface
        fun isDefaultDialer(): Boolean = isDefaultDialerApp()

        @JavascriptInterface
        fun requestDefaultLauncher() {
            runOnUiThread { openDefaultLauncherChooser() }
        }

        @JavascriptInterface
        fun requestDefaultDialer() {
            runOnUiThread { openDefaultDialerChooser() }
        }

        @JavascriptInterface
        fun dialNumber(phone: String) {
            runOnUiThread { placePhoneCall(phone) }
        }

        @JavascriptInterface
        fun answerCall() {
            runOnUiThread { CallController.answerCall(this@MainActivity) }
        }

        @JavascriptInterface
        fun endCall() {
            runOnUiThread { CallController.disconnectCall(this@MainActivity) }
        }

        @JavascriptInterface
        fun setCallMuted(muted: Boolean) {
            runOnUiThread { CallController.setMuted(muted) }
        }

        @JavascriptInterface
        fun setCallSpeaker(speaker: Boolean) {
            runOnUiThread {
                CallController.setSpeaker(this@MainActivity, speaker)
                CallController.forceMaxCallVolume(this@MainActivity)
            }
        }

        @JavascriptInterface
        fun setCallActiveState(active: Boolean) {
            runOnUiThread {
                CallController.markSimulatedCallActive(this@MainActivity, active)
                updateScreenAwakeFlags(active)
            }
        }

        @JavascriptInterface
        fun forceMaxVolume() {
            runOnUiThread { CallController.forceMaxCallVolume(this@MainActivity) }
        }

        @JavascriptInterface
        fun triggerPowerWarningAlert() {
            runOnUiThread { CallController.handlePowerOrScreenOffAttempt(this@MainActivity) }
        }

        @JavascriptInterface
        fun setKioskLock(enabled: Boolean) {
            runOnUiThread {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    runCatching {
                        if (enabled) startLockTask() else stopLockTask()
                    }
                }
            }
        }
    }
}
