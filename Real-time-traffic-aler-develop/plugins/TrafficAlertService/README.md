# traffic-alert-service

A foreground service for real-time traffic alerts

## Install

```bash
npm install traffic-alert-service
npx cap sync
```

## API

<docgen-index>

* [`echo(...)`](#echo)
* [`startForegroundService(...)`](#startforegroundservice)
* [`stopForegroundService()`](#stopforegroundservice)
* [`isForegroundServiceRunning()`](#isforegroundservicerunning)
* [`setVibrationEnabled(...)`](#setvibrationenabled)
* [`setMuteEnabled(...)`](#setmuteenabled)

</docgen-index>

<docgen-api>
<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

### echo(...)

```typescript
echo(options: { value: string; }) => Promise<{ value: string; }>
```

| Param         | Type                            |
| ------------- | ------------------------------- |
| **`options`** | <code>{ value: string; }</code> |

**Returns:** <code>Promise&lt;{ value: string; }&gt;</code>

--------------------


### startForegroundService(...)

```typescript
startForegroundService(options: { apiUrl: string; intervalSeconds: number; notificationTitle: string; notificationText: string; }) => Promise<void>
```

| Param         | Type                                                                                                           |
| ------------- | -------------------------------------------------------------------------------------------------------------- |
| **`options`** | <code>{ apiUrl: string; intervalSeconds: number; notificationTitle: string; notificationText: string; }</code> |

--------------------


### stopForegroundService()

```typescript
stopForegroundService() => Promise<void>
```

--------------------


### isForegroundServiceRunning()

```typescript
isForegroundServiceRunning() => Promise<{ isRunning: boolean; }>
```

**Returns:** <code>Promise&lt;{ isRunning: boolean; }&gt;</code>

--------------------


### setVibrationEnabled(...)

```typescript
setVibrationEnabled(options: { enabled: boolean; }) => Promise<void>
```

| Param         | Type                               |
| ------------- | ---------------------------------- |
| **`options`** | <code>{ enabled: boolean; }</code> |

--------------------


### setMuteEnabled(...)

```typescript
setMuteEnabled(options: { enabled: boolean; }) => Promise<void>
```

| Param         | Type                               |
| ------------- | ---------------------------------- |
| **`options`** | <code>{ enabled: boolean; }</code> |

--------------------

</docgen-api>
