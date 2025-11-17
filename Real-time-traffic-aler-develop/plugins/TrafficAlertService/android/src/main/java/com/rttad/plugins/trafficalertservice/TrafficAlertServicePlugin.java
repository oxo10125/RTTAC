package com.rttad.plugins.trafficalertservice;

import android.app.ActivityManager;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Calendar;

@CapacitorPlugin(name = "TrafficAlertService")
public class TrafficAlertServicePlugin extends Plugin {

    private static final String TAG = "TrafficAlertServicePlugin";
    private static TrafficAlertService trafficAlertServiceInstance;

    public static final int START_REQ_CODE = 1001;
    public static final int STOP_REQ_CODE = 1002;

    @Override
    public void load() {
        super.load();
    }

    @PluginMethod
    public void startForegroundService(PluginCall call) {
        String apiUrl = call.getString("apiUrl");
        Integer intervalSeconds = call.getInt("intervalSeconds", 10);
        String notificationTitle = call.getString("notificationTitle", "Traffic Alert Service");
        String notificationText = call.getString("notificationText", "Monitoring for high-risk intersections.");

        if (apiUrl == null) {
            call.reject("API URL is required.");
            return;
        }

        Intent serviceIntent = new Intent(getContext(), TrafficAlertService.class);
        serviceIntent.setAction("START_FOREGROUND_SERVICE");
        serviceIntent.putExtra("apiUrl", apiUrl);
        serviceIntent.putExtra("intervalSeconds", intervalSeconds);
        serviceIntent.putExtra("notificationTitle", notificationTitle);
        serviceIntent.putExtra("notificationText", notificationText);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            getContext().startForegroundService(serviceIntent);
        } else {
            getContext().startService(serviceIntent);
        }
        call.resolve();
        Log.d(TAG, "Foreground service started.");
    }

    @PluginMethod
    public void stopForegroundService(PluginCall call) {
        Intent serviceIntent = new Intent(getContext(), TrafficAlertService.class);
        // serviceIntent.setAction("STOP_FOREGROUND_SERVICE"); // This is handled by stopService
        getContext().stopService(serviceIntent);
        call.resolve();
        Log.d(TAG, "Foreground service stopped.");
    }

    @PluginMethod
    public void isForegroundServiceRunning(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("isRunning", isServiceRunning(TrafficAlertService.class));
        call.resolve(ret);
    }

    @PluginMethod
    public void setVibrationEnabled(PluginCall call) {
        boolean enabled = call.getBoolean("enabled", true);
        if (trafficAlertServiceInstance != null) {
            trafficAlertServiceInstance.setVibrationEnabled(enabled);
            call.resolve();
        } else {
            call.reject("Service not running.");
        }
    }

    @PluginMethod
    public void setMuteEnabled(PluginCall call) {
        boolean enabled = call.getBoolean("enabled", false);
        if (trafficAlertServiceInstance != null) {
            trafficAlertServiceInstance.setMuteEnabled(enabled);
            call.resolve();
        } else {
            call.reject("Service not running.");
        }
    }

    @PluginMethod
    public void setSleepSchedule(PluginCall call) {
        boolean enabled = call.getBoolean("enabled", false);
        Integer startHour = call.getInt("startHour", 23);
        Integer startMinute = call.getInt("startMinute", 0);
        Integer endHour = call.getInt("endHour", 6);
        Integer endMinute = call.getInt("endMinute", 0);

        Context context = getContext();
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);

        // Create intents for the AlarmReceiver
        Intent stopIntent = new Intent(context, AlarmReceiver.class);
        stopIntent.setAction(AlarmReceiver.ACTION_STOP_SERVICE);
        PendingIntent stopPendingIntent = PendingIntent.getBroadcast(context, STOP_REQ_CODE, stopIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Intent startIntent = new Intent(context, AlarmReceiver.class);
        startIntent.setAction(AlarmReceiver.ACTION_START_SERVICE);
        PendingIntent startPendingIntent = PendingIntent.getBroadcast(context, START_REQ_CODE, startIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        // Always cancel previous alarms before setting new ones
        alarmManager.cancel(stopPendingIntent);
        alarmManager.cancel(startPendingIntent);
        Log.d(TAG, "Cancelled existing sleep schedule alarms.");

        if (enabled) {
            Log.d(TAG, "Setting new sleep schedule: Stop at " + startHour + ":" + startMinute + ", Start at " + endHour + ":" + endMinute);

            // Schedule the stop alarm
            Calendar stopCalendar = Calendar.getInstance();
            stopCalendar.set(Calendar.HOUR_OF_DAY, startHour);
            stopCalendar.set(Calendar.MINUTE, startMinute);
            stopCalendar.set(Calendar.SECOND, 0);
            if (stopCalendar.before(Calendar.getInstance())) {
                stopCalendar.add(Calendar.DATE, 1);
            }
            alarmManager.setRepeating(AlarmManager.RTC_WAKEUP, stopCalendar.getTimeInMillis(), AlarmManager.INTERVAL_DAY, stopPendingIntent);

            // Schedule the start alarm
            Calendar startCalendar = Calendar.getInstance();
            startCalendar.set(Calendar.HOUR_OF_DAY, endHour);
            startCalendar.set(Calendar.MINUTE, endMinute);
            startCalendar.set(Calendar.SECOND, 0);
            if (startCalendar.before(Calendar.getInstance())) {
                startCalendar.add(Calendar.DATE, 1);
            }
            alarmManager.setRepeating(AlarmManager.RTC_WAKEUP, startCalendar.getTimeInMillis(), AlarmManager.INTERVAL_DAY, startPendingIntent);

            Log.d(TAG, "Alarms set successfully.");
        } else {
            Log.d(TAG, "Sleep schedule disabled.");
        }

        call.resolve();
    }

    private boolean isServiceRunning(Class<?> serviceClass) {
        ActivityManager manager = (ActivityManager) getContext().getSystemService(Context.ACTIVITY_SERVICE);
        for (ActivityManager.RunningServiceInfo service : manager.getRunningServices(Integer.MAX_VALUE)) {
            if (serviceClass.getName().equals(service.service.getClassName())) {
                return true;
            }
        }
        return false;
    }

    public static void setServiceInstance(TrafficAlertService service) {
        trafficAlertServiceInstance = service;
    }
}
