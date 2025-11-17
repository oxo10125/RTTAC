package com.rttad.plugins.trafficalertservice;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

public class AlarmReceiver extends BroadcastReceiver {

    private static final String TAG = "AlarmReceiver";
    public static final String ACTION_START_SERVICE = "com.rttad.plugins.trafficalertservice.ACTION_START_SERVICE";
    public static final String ACTION_STOP_SERVICE = "com.rttad.plugins.trafficalertservice.ACTION_STOP_SERVICE";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) {
            return;
        }

        String action = intent.getAction();
        Log.d(TAG, "Alarm received with action: " + action);

        Intent serviceIntent = new Intent(context, TrafficAlertService.class);

        if (action.equals(ACTION_START_SERVICE)) {
            // To restart the service, we need to pass the parameters again.
            // A robust implementation would save these parameters in SharedPreferences
            // when the service is first started, and retrieve them here.
            // For now, we will rely on the service's default/last known intent extras if any.
            serviceIntent.setAction("START_FOREGROUND_SERVICE");
            context.startService(serviceIntent);
            Log.d(TAG, "Attempting to start TrafficAlertService via alarm.");
        } else if (action.equals(ACTION_STOP_SERVICE)) {
            // Use stopService for a direct and reliable way to stop the service.
            // This will trigger the service's onDestroy() method.
            context.stopService(serviceIntent);
            Log.d(TAG, "Attempting to stop TrafficAlertService via alarm.");
        }
    }
}
