import { registerPlugin } from '@capacitor/core';

import { TrafficAlertServicePlugin } from './definitions';

const TrafficAlertService = registerPlugin<TrafficAlertServicePlugin>('TrafficAlertService', {
  web: () => import('./web').then(m => new m.TrafficAlertServiceWeb()),
});

export * from './definitions';
export { TrafficAlertService };