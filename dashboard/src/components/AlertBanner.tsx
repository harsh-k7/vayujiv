import React from 'react';
import { AlertTriangle, Send, CheckCircle2 } from 'lucide-react';
import { AlertItem } from '../types';

interface AlertBannerProps {
  alerts: AlertItem[];
  onAcknowledge: (id: string) => void;
}

export const AlertBanner: React.FC<AlertBannerProps> = ({ alerts, onAcknowledge }) => {
  const unackedRed = alerts.filter(a => a.priority === 'RED' && !a.acknowledged);
  if (unackedRed.length === 0) return null;

  const topAlert = unackedRed[0];

  return (
    <div
      style={{
        background: 'linear-gradient(90deg, #7f1d1d 0%, #450a0a 100%)',
        border: '2px solid #ef4444',
        borderRadius: '8px',
        padding: '10px 14px',
        marginBottom: '10px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        boxShadow: '0 0 25px rgba(239, 68, 68, 0.55)',
        animation: 'pulse-red 1.8s infinite',
        flexWrap: 'wrap',
        gap: '10px'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 280px' }}>
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            background: '#ef4444',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            boxShadow: '0 0 12px #ef4444',
            flexShrink: 0
          }}
        >
          <AlertTriangle style={{ width: '20px', height: '20px' }} />
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontWeight: 'bold', fontSize: '12px', color: '#ffffff', letterSpacing: '0.06em', fontFamily: 'var(--font-hud)', wordBreak: 'break-word' }}>
            CRITICAL CASUALTY ALERT // {topAlert.callsign} ({topAlert.soldierName})
          </div>
          <div style={{ fontSize: '11px', color: '#fca5a5', marginTop: '2px', wordBreak: 'break-word' }}>
            {topAlert.message}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', width: 'auto' }}>
        {topAlert.droneDispatched && (
          <span
            style={{
              background: '#082f49',
              color: '#38bdf8',
              padding: '6px 10px',
              borderRadius: '4px',
              fontSize: '10px',
              border: '1px solid #38bdf8',
              fontFamily: 'monospace',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              whiteSpace: 'nowrap'
            }}
          >
            <Send style={{ width: '12px', height: '12px' }} />
            UAV DISPATCHED
          </span>
        )}
        <button
          onClick={() => onAcknowledge(topAlert.id)}
          style={{
            background: '#ef4444',
            color: '#ffffff',
            border: 'none',
            padding: '8px 14px',
            borderRadius: '4px',
            fontWeight: 'bold',
            cursor: 'pointer',
            fontSize: '11px',
            fontFamily: 'var(--font-hud)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
            transition: 'background 0.2s',
            minHeight: '38px',
            flex: '1 1 auto'
          }}
        >
          <CheckCircle2 style={{ width: '14px', height: '14px' }} />
          ACKNOWLEDGE INCIDENT
        </button>
      </div>
    </div>
  );
};
