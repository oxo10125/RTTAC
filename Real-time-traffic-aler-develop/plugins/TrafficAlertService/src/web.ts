import { WebPlugin } from '@capacitor/core';

import { TrafficAlertServicePlugin } from './definitions';

export class TrafficAlertServiceWeb extends WebPlugin implements TrafficAlertServicePlugin {
  constructor() {
    super();
  }

  async echo(options: { value: string }): Promise<{ value: string }> {
    console.log('ECHO from web', options);
    return options;
  }

  async startForegroundService(options: {
    apiUrl: string;
    intervalSeconds: number;
    notificationTitle: string;
    notificationText: string;
  }): Promise<void> {
    console.warn('startForegroundService is not available on web.', options);
    return Promise.resolve();
  }

  async stopForegroundService(): Promise<void> {
    console.warn('stopForegroundService is not available on web.');
    return Promise.resolve();
  }

  async isForegroundServiceRunning(): Promise<{ isRunning: boolean }> {
    console.warn('isForegroundServiceRunning is not available on web.');
    return Promise.resolve({ isRunning: false });
  }

  async setVibrationEnabled(options: { enabled: boolean }): Promise<void> {
    console.warn('setVibrationEnabled is not available on web.', options);
    return Promise.resolve();
  }

  async setMuteEnabled(options: { enabled: boolean }): Promise<void> {
    console.warn('setMuteEnabled is not available on web.', options);
    return Promise.resolve();
  }

  async setSleepSchedule(options: {
    enabled: boolean;
    startHour: number;
    startMinute: number;
    endHour: number;
    endMinute: number;
  }): Promise<void> {
    console.warn('setSleepSchedule is not available on web.', options);
    return Promise.resolve();
  }
}