import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { AlertBanner } from './components/AlertBanner';
import { SoldierList } from './components/SoldierList';
import { TacticalMap } from './components/TacticalMap';
import { VitalsPanel } from './components/VitalsPanel';
import { TriageExplainCard } from './components/TriageExplainCard';
import { LogsDrawer } from './components/LogsDrawer';
import { socketService } from './services/websocket';
import { API_BASE } from './services/api';
import { Soldier, DroneState, AlertItem, BaseStation, NoFlyZone, SystemLog } from './types';
import { MapPin, Users, Activity, Terminal, LayoutGrid } from 'lucide-react';

type MobileTab = 'map' | 'squad' | 'vitals' | 'logs' | 'all';

export const App: React.FC = () => {
  const [soldiers, setSoldiers] = useState<Soldier[]>([]);
  const [drone, setDrone] = useState<DroneState | null>(null);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [baseStation, setBaseStation] = useState<BaseStation | null>(null);
  const [noFlyZones, setNoFlyZones] = useState<NoFlyZone[]>([]);
  const [selectedSoldierId, setSelectedSoldierId] = useState<string | null>('S1');
  const [connected, setConnected] = useState<boolean>(false);

  // Mobile state management
  const [isMobile, setIsMobile] = useState<boolean>(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [activeMobileTab, setActiveMobileTab] = useState<MobileTab>('map');

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    // Initial fetch fallback
    fetch(`${API_BASE}/api/soldiers`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setSoldiers(data.soldiers || []);
          setBaseStation(data.baseStation || null);
          setNoFlyZones(data.noFlyZones || []);
        }
      })
      .catch((err) => console.log('HTTP fallback pending:', err.message));

    // WebSocket connection for real-time streaming
    socketService.connect((data) => {
      setConnected(true);
      if (data.type === 'INITIAL_STATE') {
        if (data.soldiers) setSoldiers(data.soldiers);
        if (data.drone) setDrone(data.drone);
        if (data.alerts) setAlerts(data.alerts);
        if (data.logs) setLogs(data.logs);
        if (data.baseStation) setBaseStation(data.baseStation);
        if (data.noFlyZones) setNoFlyZones(data.noFlyZones);
      } else if (data.type === 'SOLDIERS_UPDATE') {
        if (data.soldiers) setSoldiers(data.soldiers);
        if (data.drone) setDrone(data.drone);
      } else if (data.type === 'DRONE_UPDATE') {
        if (data.drone) setDrone(data.drone);
      } else if (data.type === 'ALERT_RAISED') {
        setAlerts((prev) => [data.alert, ...prev]);
        // Auto-select casualty
        if (data.alert?.priority === 'RED') {
          setSelectedSoldierId(data.alert.soldierId);
        }
      } else if (data.type === 'ALERT_ACKNOWLEDGED') {
        setAlerts((prev) =>
          prev.map((a) => (a.id === data.alertId ? { ...a, acknowledged: true } : a))
        );
      }
    });
  }, []);

  const handleAcknowledgeAlert = async (alertId: string) => {
    try {
      await fetch(`${API_BASE}/api/alerts/${alertId}/ack`, { method: 'POST' });
      socketService.sendAction('ACK_ALERT', { alertId });
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a))
      );
    } catch (e) {
      console.error(e);
    }
  };

  // Commands go over the open socket so they reach the same server instance that
  // streams to this page; HTTP is only the fallback while it is disconnected.
  const handleScenarioChange = async (scenario: string) => {
    if (socketService.sendAction('TRIGGER_SCENARIO', { scenario })) return;
    try {
      await fetch(`${API_BASE}/api/scenarios/trigger`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario })
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleRecallDrone = async () => {
    if (socketService.sendAction('RECALL_DRONE', { reason: 'Manual Operator Recall' })) return;
    try {
      await fetch(`${API_BASE}/api/drone/recall`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Manual Operator Recall' })
      });
    } catch (e) {
      console.error(e);
    }
  };

  const selectedSoldier = soldiers.find((s) => s.id === selectedSoldierId) || soldiers[0] || null;
  const criticalCount = soldiers.filter((s) => s.triage.priority === 'RED').length;
  const hasUnackedRedAlert = alerts.some((a) => a.priority === 'RED' && !a.acknowledged);

  return (
    <div className="vayujiv-app-shell">
      <Header
        drone={drone}
        activeSoldiersCount={soldiers.length}
        criticalCount={criticalCount}
        onScenarioChange={handleScenarioChange}
        onRecallDrone={handleRecallDrone}
      />

      <AlertBanner alerts={alerts} onAcknowledge={handleAcknowledgeAlert} />

      {/* Mobile Top Segmented Control */}
      {isMobile && (
        <div className="mobile-top-segmented">
          <button
            onClick={() => setActiveMobileTab('map')}
            className={activeMobileTab === 'map' ? 'active' : ''}
          >
            <MapPin style={{ width: '13px', height: '13px' }} />
            <span>MAP</span>
          </button>
          <button
            onClick={() => setActiveMobileTab('squad')}
            className={activeMobileTab === 'squad' ? 'active' : ''}
          >
            <Users style={{ width: '13px', height: '13px' }} />
            <span>SQUAD</span>
            {criticalCount > 0 && (
              <span style={{ color: '#ef4444', fontWeight: 'bold', fontSize: '10px' }}>({criticalCount})</span>
            )}
          </button>
          <button
            onClick={() => setActiveMobileTab('vitals')}
            className={activeMobileTab === 'vitals' ? 'active' : ''}
          >
            <Activity style={{ width: '13px', height: '13px' }} />
            <span>VITALS</span>
          </button>
          <button
            onClick={() => setActiveMobileTab('logs')}
            className={activeMobileTab === 'logs' ? 'active' : ''}
          >
            <Terminal style={{ width: '13px', height: '13px' }} />
            <span>LOGS</span>
          </button>
          <button
            onClick={() => setActiveMobileTab('all')}
            className={activeMobileTab === 'all' ? 'active' : ''}
            title="Overview Feed (Scrollable)"
          >
            <LayoutGrid style={{ width: '13px', height: '13px' }} />
            <span>ALL</span>
          </button>
        </div>
      )}

      {/* Main Content Area */}
      {!isMobile ? (
        /* Desktop & Tablet Multi-Column Tactical Layout */
        <div className="tactical-main-grid">
          {/* Left Column: Squad Casualty Priority Roster */}
          <div className="tactical-col-roster">
            <SoldierList
              soldiers={soldiers}
              selectedSoldierId={selectedSoldierId}
              onSelectSoldier={(id) => setSelectedSoldierId(id)}
              onViewVitals={() => {}}
            />
          </div>

          {/* Center Column: Radar Map & Live System Log */}
          <div className="tactical-col-center">
            <div style={{ flex: 1, minHeight: '380px' }}>
              <TacticalMap
                soldiers={soldiers}
                drone={drone}
                baseStation={baseStation}
                noFlyZones={noFlyZones}
                selectedSoldierId={selectedSoldierId}
                onSelectSoldier={(id) => setSelectedSoldierId(id)}
              />
            </div>
            <div style={{ height: '170px' }}>
              <LogsDrawer logs={logs} />
            </div>
          </div>

          {/* Right Column: Vitals Telemetry & AI Triage Formula Breakdown */}
          <div className="tactical-col-telemetry">
            <div style={{ flex: '1 1 55%', minHeight: '320px' }}>
              <VitalsPanel soldier={selectedSoldier} />
            </div>
            <div style={{ flex: '1 1 45%', minHeight: '260px' }}>
              <TriageExplainCard triage={selectedSoldier ? selectedSoldier.triage : null} />
            </div>
          </div>
        </div>
      ) : (
        /* Dedicated Mobile Views based on active tab */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, paddingBottom: '10px' }}>
          {activeMobileTab === 'map' && (
            <div style={{ height: 'calc(100vh - 210px)', minHeight: '420px', display: 'flex', flexDirection: 'column' }}>
              <TacticalMap
                soldiers={soldiers}
                drone={drone}
                baseStation={baseStation}
                noFlyZones={noFlyZones}
                selectedSoldierId={selectedSoldierId}
                onSelectSoldier={(id) => setSelectedSoldierId(id)}
              />
            </div>
          )}

          {activeMobileTab === 'squad' && (
            <div style={{ minHeight: 'calc(100vh - 210px)' }}>
              <SoldierList
                soldiers={soldiers}
                selectedSoldierId={selectedSoldierId}
                onSelectSoldier={(id) => setSelectedSoldierId(id)}
                onViewVitals={() => setActiveMobileTab('vitals')}
              />
            </div>
          )}

          {activeMobileTab === 'vitals' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <VitalsPanel soldier={selectedSoldier} />
              <TriageExplainCard triage={selectedSoldier ? selectedSoldier.triage : null} />
            </div>
          )}

          {activeMobileTab === 'logs' && (
            <div style={{ minHeight: 'calc(100vh - 210px)' }}>
              <LogsDrawer logs={logs} />
            </div>
          )}

          {activeMobileTab === 'all' && (
            /* All-in-one scrollable feed for mobile operators who prefer continuous feed */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ height: '360px' }}>
                <TacticalMap
                  soldiers={soldiers}
                  drone={drone}
                  baseStation={baseStation}
                  noFlyZones={noFlyZones}
                  selectedSoldierId={selectedSoldierId}
                  onSelectSoldier={(id) => setSelectedSoldierId(id)}
                />
              </div>

              <VitalsPanel soldier={selectedSoldier} />

              <TriageExplainCard triage={selectedSoldier ? selectedSoldier.triage : null} />

              <div style={{ minHeight: '340px' }}>
                <SoldierList
                  soldiers={soldiers}
                  selectedSoldierId={selectedSoldierId}
                  onSelectSoldier={(id) => setSelectedSoldierId(id)}
                  onViewVitals={() => setActiveMobileTab('vitals')}
                />
              </div>

              <div style={{ height: '220px' }}>
                <LogsDrawer logs={logs} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mobile Bottom Tactical Navigation Bar */}
      <nav className="mobile-tactical-nav">
        <button
          onClick={() => setActiveMobileTab('map')}
          className={`mobile-nav-item ${activeMobileTab === 'map' ? 'active' : ''}`}
        >
          <MapPin style={{ width: '18px', height: '18px' }} />
          <span>RADAR</span>
        </button>

        <button
          onClick={() => setActiveMobileTab('squad')}
          className={`mobile-nav-item ${activeMobileTab === 'squad' ? 'active' : ''}`}
        >
          <Users style={{ width: '18px', height: '18px' }} />
          <span>SQUAD</span>
          {criticalCount > 0 && <span className="mobile-nav-badge pulse-badge-red" />}
        </button>

        <button
          onClick={() => setActiveMobileTab('vitals')}
          className={`mobile-nav-item ${activeMobileTab === 'vitals' ? 'active' : ''}`}
        >
          <Activity style={{ width: '18px', height: '18px' }} />
          <span>VITALS</span>
          {selectedSoldier?.triage.priority === 'RED' && <span className="mobile-nav-badge pulse-badge-red" />}
        </button>

        <button
          onClick={() => setActiveMobileTab('logs')}
          className={`mobile-nav-item ${activeMobileTab === 'logs' ? 'active' : ''}`}
        >
          <Terminal style={{ width: '18px', height: '18px' }} />
          <span>LOGS</span>
        </button>

        <button
          onClick={() => setActiveMobileTab('all')}
          className={`mobile-nav-item ${activeMobileTab === 'all' ? 'active' : ''}`}
        >
          <LayoutGrid style={{ width: '18px', height: '18px' }} />
          <span>FEED</span>
        </button>
      </nav>
    </div>
  );
};
