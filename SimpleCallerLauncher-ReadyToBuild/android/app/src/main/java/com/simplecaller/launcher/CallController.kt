package com.simplecaller.launcher

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Build
import android.os.PowerManager
import android.telecom.Call
import android.telecom.CallAudioState
import android.telecom.InCallService
import android.telecom.VideoProfile
import java.lang.ref.WeakReference

object CallController {

    interface Listener {
        fun onCallStateUpdated(state: String, phoneNumber: String, isIncoming: Boolean)
        fun onPowerAttemptDuringCall()
    }

    private var inCallServiceRef: WeakReference<InCallService>? = null
    private var currentCall: Call? = null
    private var listenerRef: WeakReference<Listener>? = null
    private var wakeLock: PowerManager.WakeLock? = null

    @Volatile
    var isCallActive: Boolean = false
        private set

    fun setListener(listener: Listener?) {
        listenerRef = if (listener != null) WeakReference(listener) else null
    }

    fun attachService(service: InCallService?) {
        inCallServiceRef = if (service != null) WeakReference(service) else null
    }

    fun onCallAdded(context: Context, call: Call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return
        currentCall = call
        isCallActive = true
        acquireCallWakeLock(context)
        forceMaxCallVolume(context)
        setSpeaker(context, true)

        call.registerCallback(object : Call.Callback() {
            override fun onStateChanged(call: Call, state: Int) {
                notifyCallState(context, call, state)
                if (state == Call.STATE_DISCONNECTED) {
                    cleanupCall(context)
                }
            }
        })

        notifyCallState(context, call, call.state)
    }

    fun onCallRemoved(context: Context, call: Call) {
        if (currentCall === call) {
            cleanupCall(context)
            listenerRef?.get()?.onCallStateUpdated("DISCONNECTED", "", false)
        }
    }

    private fun notifyCallState(context: Context, call: Call, state: Int) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return
        val number = call.details?.handle?.schemeSpecificPart ?: ""
        val isIncoming = state == Call.STATE_RINGING
        val mapped = when (state) {
            Call.STATE_RINGING -> "RINGING"
            Call.STATE_DIALING, Call.STATE_CONNECTING -> "DIALING"
            Call.STATE_ACTIVE -> "ACTIVE"
            Call.STATE_DISCONNECTED, Call.STATE_DISCONNECTING -> "DISCONNECTED"
            else -> "ACTIVE"
        }
        isCallActive = mapped != "DISCONNECTED"
        if (isCallActive) {
            forceMaxCallVolume(context)
        }
        listenerRef?.get()?.onCallStateUpdated(mapped, number, isIncoming)
    }

    fun answerCall(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            currentCall?.answer(VideoProfile.STATE_AUDIO_ONLY)
            forceMaxCallVolume(context)
            setSpeaker(context, true)
        }
    }

    fun disconnectCall(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            currentCall?.disconnect()
        }
        // Fallback for older Android (API 21-22) via ITelephony reflection
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
            try {
                val tm = context.getSystemService(Context.TELEPHONY_SERVICE)
                val getITelephony = tm.javaClass.getDeclaredMethod("getITelephony")
                getITelephony.isAccessible = true
                val telephonyInterface = getITelephony.invoke(tm)
                val endCallMethod = telephonyInterface.javaClass.getDeclaredMethod("endCall")
                endCallMethod.invoke(telephonyInterface)
            } catch (_: Throwable) {
                // Best effort on pre-M devices
            }
        }
        cleanupCall(context)
        listenerRef?.get()?.onCallStateUpdated("DISCONNECTED", "", false)
    }

    fun setMuted(muted: Boolean) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            inCallServiceRef?.get()?.setMuted(muted)
        }
    }

    fun setSpeaker(context: Context, enabled: Boolean) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            val route = if (enabled) CallAudioState.ROUTE_SPEAKER else CallAudioState.ROUTE_EARPIECE
            inCallServiceRef?.get()?.setAudioRoute(route)
        }
        runCatching {
            val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            @Suppress("DEPRECATION")
            audioManager.isSpeakerphoneOn = enabled
        }
    }

    fun markSimulatedCallActive(context: Context, active: Boolean) {
        isCallActive = active
        if (active) {
            acquireCallWakeLock(context)
            forceMaxCallVolume(context)
        } else {
            releaseCallWakeLock()
        }
    }

    fun forceMaxCallVolume(context: Context) {
        runCatching {
            val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val maxVoice = audioManager.getStreamMaxVolume(AudioManager.STREAM_VOICE_CALL)
            val currentVoice = audioManager.getStreamVolume(AudioManager.STREAM_VOICE_CALL)
            if (currentVoice < maxVoice) {
                audioManager.setStreamVolume(AudioManager.STREAM_VOICE_CALL, maxVoice, 0)
            }

            val maxRing = audioManager.getStreamMaxVolume(AudioManager.STREAM_RING)
            if (audioManager.getStreamVolume(AudioManager.STREAM_RING) < maxRing) {
                audioManager.setStreamVolume(AudioManager.STREAM_RING, maxRing, 0)
            }
        }
    }

    fun handlePowerOrScreenOffAttempt(context: Context) {
        if (!isCallActive) return
        wakeScreenImmediately(context)
        playLoudWarningAlarm(context)
        listenerRef?.get()?.onPowerAttemptDuringCall()
    }

    fun playLoudWarningAlarm(context: Context) {
        runCatching {
            val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val maxAlarm = audioManager.getStreamMaxVolume(AudioManager.STREAM_ALARM)
            audioManager.setStreamVolume(AudioManager.STREAM_ALARM, maxAlarm, 0)

            val toneGen = ToneGenerator(AudioManager.STREAM_ALARM, 100)
            toneGen.startTone(ToneGenerator.TONE_CDMA_EMERGENCY_RINGBACK, 900)
            android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({
                runCatching { toneGen.release() }
            }, 1000)
        }
    }

    @Suppress("DEPRECATION")
    private fun acquireCallWakeLock(context: Context) {
        runCatching {
            if (wakeLock?.isHeld == true) return
            val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
            wakeLock = pm.newWakeLock(
                PowerManager.SCREEN_BRIGHT_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP,
                "SimpleCaller:ActiveCallWakeLock"
            ).apply {
                setReferenceCounted(false)
                acquire(60 * 60 * 1000L) // Up to 1 hour max safety
            }
        }
    }

    @Suppress("DEPRECATION")
    private fun wakeScreenImmediately(context: Context) {
        runCatching {
            val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
            val tempLock = pm.newWakeLock(
                PowerManager.FULL_WAKE_LOCK or
                    PowerManager.ACQUIRE_CAUSES_WAKEUP or
                    PowerManager.ON_AFTER_RELEASE,
                "SimpleCaller:PowerWarnWake"
            )
            tempLock.acquire(5000L)
        }
    }

    private fun releaseCallWakeLock() {
        runCatching {
            if (wakeLock?.isHeld == true) {
                wakeLock?.release()
            }
            wakeLock = null
        }
    }

    private fun cleanupCall(context: Context) {
        currentCall = null
        isCallActive = false
        releaseCallWakeLock()
        runCatching {
            val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            @Suppress("DEPRECATION")
            audioManager.isSpeakerphoneOn = false
        }
    }
}
