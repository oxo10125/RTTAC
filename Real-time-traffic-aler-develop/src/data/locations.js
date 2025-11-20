// 模擬的高風險路口資料
// IMPORTANT: 這只是用於開發的假資料，請在未來替換為真實的資料來源 (例如 API)。

export const highRiskLocations = [
  {
    id: 'gaocui_173',
    name: '高翠路173巷口',
    // NOTE: These are placeholder coordinates.
    // The backend script uses this ID, so it must exist here for the frontend to listen.
    latitude: 24.795,
    longitude: 120.99,
    radius: 30, // 警示半徑 (公尺)
  },
  {
    id: 'taipei-main-station',
    name: '台北車站周邊',
    latitude: 25.047924,
    longitude: 121.517082,
    radius: 25, // 警示半徑 (公尺)
  },
  {
    id: 'national-palace-museum',
    name: '故宮博物院周邊',
    latitude: 25.102290,
    longitude: 121.548426,
    radius: 25,
  },
];
