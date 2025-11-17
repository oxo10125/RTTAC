declare module '@capacitor/core' {
  interface PluginRegistry {
    TrafficAlertService: TrafficAlertServicePlugin;
  }
}

export interface TrafficAlertServicePlugin {
  echo(options: { value: string }): Promise<{ value: string }>;
  startForegroundService(options: {
    apiUrl: string;
    intervalSeconds: number;
    notificationTitle: string;
    notificationText: string;
  }): Promise<void>;
  stopForegroundService(): Promise<void>;
  isForegroundServiceRunning(): Promise<{ isRunning: boolean }>;
  setVibrationEnabled(options: { enabled: boolean }): Promise<void>;
  setMuteEnabled(options: { enabled: boolean }): Promise<void>;
  setSleepSchedule(options: {
    enabled: boolean;
    startHour: number;
    startMinute: number;
    endHour: number;
    endMinute: number;
  }): Promise<void>;
}