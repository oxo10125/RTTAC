import React, { useState, useEffect } from 'react';
import { Preferences } from '@capacitor/preferences';
// import { TrafficAlertService } from 'traffic-alert-service'; // Removed: Plugin uninstalled
import LogPanel from '../components/LogPanel';
import './SettingsPage.css';

function SettingsPage({ logs }) {
  const [isSleepEnabled, setIsSleepEnabled] = useState(false);
  const [sleepStart, setSleepStart] = useState('23:00');
  const [sleepEnd, setSleepEnd] = useState('06:00');

  // Load saved settings on component mount
  useEffect(() => {
    const loadSettings = async () => {
      const { value: enabled } = await Preferences.get({ key: 'sleepEnabled' });
      setIsSleepEnabled(enabled === 'true');

      const { value: start } = await Preferences.get({ key: 'sleepStart' });
      if (start) setSleepStart(start);

      const { value: end } = await Preferences.get({ key: 'sleepEnd' });
      if (end) setSleepEnd(end);
    };
    loadSettings();
  }, []);

  const handleSave = async () => {
    try {
      // Save settings to local storage
      await Preferences.set({ key: 'sleepEnabled', value: String(isSleepEnabled) });
      await Preferences.set({ key: 'sleepStart', value: sleepStart });
      await Preferences.set({ key: 'sleepEnd', value: sleepEnd });

      // TrafficAlertService.setSleepSchedule functionality removed as plugin is uninstalled
      // If sleep schedule functionality is needed, it must be reimplemented without the native plugin.
      
      alert('設定已儲存！');
    } catch (error) {
      console.error('Failed to save settings:', error);
      alert('儲存設定失敗，請稍後再試。');
    }
  };

  return (
    <div className="settings-page">
      <h2>設定</h2>

      <div className="settings-section">
        <h3>睡眠排程 (功能已停用)</h3>
        <div className="setting-item">
          <label htmlFor="sleep-toggle">啟用睡眠排程</label>
          <input
            type="checkbox"
            id="sleep-toggle"
            checked={isSleepEnabled}
            onChange={(e) => setIsSleepEnabled(e.target.checked)}
            disabled // Temporarily disable as native service is gone
          />
        </div>

        {isSleepEnabled && (
          <div className="sleep-time-inputs">
            <div className="setting-item">
              <label htmlFor="sleep-start">停止服務時間</label>
              <div className="time-input-wrapper">
                <input
                  type="time"
                  id="sleep-start"
                  value={sleepStart}
                  onChange={(e) => setSleepStart(e.target.value)}
                  disabled // Temporarily disable as native service is gone
                />
                <span className="time-display">{sleepStart}</span>
              </div>
            </div>
            <div className="setting-item">
              <label htmlFor="sleep-end">重新啟動時間</label>
              <div className="time-input-wrapper">
                <input
                  type="time"
                  id="sleep-end"
                  value={sleepEnd}
                  onChange={(e) => setSleepEnd(e.target.value)}
                  disabled // Temporarily disable as native service is gone
                />
                <span className="time-display">{sleepEnd}</span>
              </div>
            </div>
          </div>
        )}
        <button onClick={handleSave} className="save-button" disabled>儲存設定 (已停用)</button>
      </div>
      
      <h3>系統日誌</h3>
      <LogPanel logs={logs} />
    </div>
  );
}

export default SettingsPage;
