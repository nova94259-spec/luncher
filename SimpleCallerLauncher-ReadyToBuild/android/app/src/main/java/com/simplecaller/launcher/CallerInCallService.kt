package com.simplecaller.launcher

import android.content.Intent
import android.os.Build
import android.telecom.Call
import android.telecom.InCallService
import androidx.annotation.RequiresApi

@RequiresApi(Build.VERSION_CODES.M)
class CallerInCallService : InCallService() {

    override fun onCreate() {
        super.onCreate()
        CallController.attachService(this)
    }

    override fun onDestroy() {
        CallController.attachService(null)
        super.onDestroy()
    }

    override fun onCallAdded(call: Call) {
        super.onCallAdded(call)
        CallController.attachService(this)
        CallController.onCallAdded(applicationContext, call)

        // Bring Simple Caller UI to front immediately for both incoming & outgoing calls
        val launchIntent = Intent(this, MainActivity::class.java).apply {
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                    Intent.FLAG_ACTIVITY_SINGLE_TOP
            )
        }
        runCatching { startActivity(launchIntent) }
    }

    override fun onCallRemoved(call: Call) {
        super.onCallRemoved(call)
        CallController.onCallRemoved(applicationContext, call)
    }
}
