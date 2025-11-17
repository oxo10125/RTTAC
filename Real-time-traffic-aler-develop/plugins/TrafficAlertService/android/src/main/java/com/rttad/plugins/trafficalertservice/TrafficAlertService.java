package com.rttad.plugins.trafficalertservice;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Location;
import android.os.Build;
import android.os.IBinder;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;

import com.google.android.gms.location.FusedLocationProviderClient;
import com.google.android.gms.location.LocationCallback;
import com.google.android.gms.location.LocationRequest;
import com.google.android.gms.location.LocationResult;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.Priority;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class TrafficAlertService extends Service {

    public static final String CHANNEL_ID = "TrafficAlertServiceChannel";
    public static final int NOTIFICATION_ID = 101;
    private static final String TAG = "TrafficAlertService";

    private ExecutorService executorService;
    private FusedLocationProviderClient fusedLocationProviderClient;
    private LocationCallback locationCallback;

    private String apiUrl; // This will now be the base URL, e.g., "http://placeholder-api.com/api"
    private int intervalSeconds;
    private String notificationTitle;
    private String notificationText;

    private boolean isVibrationEnabled = true;
    private boolean isMuteEnabled = false;

    private long lastAlertTimestamp = 0;
    private static final long ALERT_COOLDOWN_MILLIS = 5 * 60 * 1000; // 5 minutes cooldown

    public void setVibrationEnabled(boolean enabled) {
        this.isVibrationEnabled = enabled;
        Log.d(TAG, "Vibration enabled: " + enabled);
    }

    public void setMuteEnabled(boolean enabled) {
        this.isMuteEnabled = enabled;
        Log.d(TAG, "Mute enabled: " + enabled);
    }

    @Override
    public void onCreate() {
        super.onCreate();
        Log.d(TAG, "Service onCreate");
        TrafficAlertServicePlugin.setServiceInstance(this);
        executorService = Executors.newSingleThreadExecutor();
        fusedLocationProviderClient = LocationServices.getFusedLocationProviderClient(this);
        createNotificationChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Log.d(TAG, "Service onStartCommand");

        if (intent != null && intent.getAction() != null) {
            if (intent.getAction().equals("START_FOREGROUND_SERVICE")) {
                // Using a placeholder URL as requested. The actual URL will be passed from JS.
                apiUrl = intent.getStringExtra("apiUrl");
                if (apiUrl == null || apiUrl.isEmpty()) {
                    apiUrl = "http://placeholder-api.com/api"; // Default placeholder
                }
                intervalSeconds = intent.getIntExtra("intervalSeconds", 10);
                notificationTitle = intent.getStringExtra("notificationTitle");
                notificationText = intent.getStringExtra("notificationText");

                Log.d(TAG, "Starting with API base: " + apiUrl + ", Interval: " + intervalSeconds);

                Notification notification = buildNotification(notificationTitle, notificationText);
                startForeground(NOTIFICATION_ID, notification);

                startLocationMonitoring();
            } else if (intent.getAction().equals("STOP_FOREGROUND_SERVICE")) {
                stopSelf();
            }
        }
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        Log.d(TAG, "Service onDestroy");
        stopLocationMonitoring();
        if (executorService != null) {
            executorService.shutdownNow();
        }
        stopForeground(true);
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel serviceChannel = new NotificationChannel(
                    CHANNEL_ID,
                    "Traffic Alert Service Channel",
                    NotificationManager.IMPORTANCE_HIGH
            );
            NotificationManager manager = getSystemService(NotificationManager.class);
            manager.createNotificationChannel(serviceChannel);
        }
    }

    private Notification buildNotification(String title, String text) {
        Intent notificationIntent = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent pendingIntent = PendingIntent.getActivity(this,
                0, notificationIntent, PendingIntent.FLAG_IMMUTABLE);

        return new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle(title)
                .setContentText(text)
                .setSmallIcon(android.R.drawable.ic_dialog_alert)
                .setContentIntent(pendingIntent)
                .setOngoing(true)
                .build();
    }

    private void startLocationMonitoring() {
        LocationRequest locationRequest = new LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, intervalSeconds * 1000)
                .setWaitForAccurateLocation(false)
                .setMinUpdateIntervalMillis(intervalSeconds * 1000 / 2)
                .setMaxUpdateDelayMillis(intervalSeconds * 1000)
                .build();

        locationCallback = new LocationCallback() {
            @Override
            public void onLocationResult(LocationResult locationResult) {
                if (locationResult == null) {
                    return;
                }
                for (Location location : locationResult.getLocations()) {
                    if (location != null) {
                        Log.d(TAG, "Current location: " + location.getLatitude() + ", " + location.getLongitude());
                        executorService.execute(() -> {
                            List<HighRiskLocation> nearbyLocations = fetchNearbyHighRiskLocations(location);
                            if (nearbyLocations != null && !nearbyLocations.isEmpty()) {
                                checkAndAlert(location, nearbyLocations);
                            }
                        });
                    }
                }
            }
        };

        if (ActivityCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED && ActivityCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            Log.e(TAG, "Location permission not granted. Cannot start location updates.");
            return;
        }

        fusedLocationProviderClient.requestLocationUpdates(locationRequest, locationCallback, Looper.getMainLooper());
        Log.d(TAG, "Location updates started.");
    }

    private void stopLocationMonitoring() {
        if (fusedLocationProviderClient != null && locationCallback != null) {
            fusedLocationProviderClient.removeLocationUpdates(locationCallback);
            Log.d(TAG, "Location updates stopped.");
        }
    }

    private List<HighRiskLocation> fetchNearbyHighRiskLocations(Location currentLocation) {
        // Construct the URL with query parameters for lat/lon
        String urlString = apiUrl + "/nearby?lat=" + currentLocation.getLatitude() + "&lon=" + currentLocation.getLongitude();
        Log.d(TAG, "Fetching nearby locations from: " + urlString);

        List<HighRiskLocation> locations = new ArrayList<>();
        try {
            URL url = new URL(urlString);
            HttpURLConnection urlConnection = (HttpURLConnection) url.openConnection();
            urlConnection.setRequestMethod("GET");
            urlConnection.setConnectTimeout(5000);
            urlConnection.setReadTimeout(5000);

            int responseCode = urlConnection.getResponseCode();
            if (responseCode == HttpURLConnection.HTTP_OK) {
                BufferedReader in = new BufferedReader(new InputStreamReader(urlConnection.getInputStream()));
                String inputLine;
                StringBuilder content = new StringBuilder();
                while ((inputLine = in.readLine()) != null) {
                    content.append(inputLine);
                }
                in.close();
                urlConnection.disconnect();

                JSONArray jsonArray = new JSONArray(content.toString());
                for (int i = 0; i < jsonArray.length(); i++) {
                    JSONObject jsonObject = jsonArray.getJSONObject(i);
                    String id = jsonObject.getString("id");
                    String name = jsonObject.getString("name");
                    double latitude = jsonObject.getDouble("latitude");
                    double longitude = jsonObject.getDouble("longitude");
                    int radius = jsonObject.getInt("radius");
                    locations.add(new HighRiskLocation(id, name, latitude, longitude, radius));
                }
            } else {
                Log.e(TAG, "HTTP error fetching nearby locations: " + responseCode);
            }
        } catch (Exception e) {
            Log.e(TAG, "Network error fetching nearby locations: " + e.getMessage());
        }
        return locations;
    }

    private void checkAndAlert(Location currentLocation, List<HighRiskLocation> nearbyLocations) {
        long now = System.currentTimeMillis();
        if (now - lastAlertTimestamp < ALERT_COOLDOWN_MILLIS) {
            Log.d(TAG, "Alert on cooldown. Skipping.");
            return;
        }

        for (HighRiskLocation location : nearbyLocations) {
            float[] results = new float[1];
            Location.distanceBetween(currentLocation.getLatitude(), currentLocation.getLongitude(),
                    location.getLatitude(), location.getLongitude(), results);
            float distance = results[0];

            Log.d(TAG, "Distance to " + location.getName() + ": " + distance + "m");

            if (distance < location.getRadius()) {
                Log.d(TAG, "Entering high-risk zone: " + location.getName());
                lastAlertTimestamp = now;

                if (isVibrationEnabled) {
                    Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        v.vibrate(VibrationEffect.createOneShot(500, VibrationEffect.DEFAULT_AMPLITUDE));
                    } else {
                        v.vibrate(500);
                    }
                }

                if (!isMuteEnabled) {
                    NotificationManager notificationManager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                    NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
                            .setSmallIcon(android.R.drawable.ic_dialog_alert)
                            .setContentTitle("高風險路口警示")
                            .setContentText("注意：您已進入 " + location.getName() + " 範圍")
                            .setPriority(NotificationCompat.PRIORITY_HIGH)
                            .setCategory(NotificationCompat.CATEGORY_ALARM)
                            .setAutoCancel(true);

                    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
                        builder.setDefaults(Notification.DEFAULT_SOUND);
                    }
                    notificationManager.notify((int) System.currentTimeMillis(), builder.build());
                }
                break; // Alert for the first location found and then break
            }
        }
    }

    private static class HighRiskLocation {
        String id;
        String name;
        double latitude;
        double longitude;
        int radius;

        public HighRiskLocation(String id, String name, double latitude, double longitude, int radius) {
            this.id = id;
            this.name = name;
            this.latitude = latitude;
            this.longitude = longitude;
            this.radius = radius;
        }

        public String getName() { return name; }
        public double getLatitude() { return latitude; }
        public double getLongitude() { return longitude; }
        public int getRadius() { return radius; }
    }
}