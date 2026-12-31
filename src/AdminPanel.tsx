import React, { useEffect, useState } from 'react';
import { ArrowLeft, Database, RefreshCw, Users, Trophy, Radio, Shield } from 'lucide-react';

interface AdminPanelProps {
  onBack: () => void;
}

type TableName = 'profiles' | 'matches' | 'tournaments' | 'teams' | 'ball_events';

const TABLES: { key: TableName; label: string; icon: React.ElementType }[] = [
  { key: 'profiles', label: 'Users (profiles)', icon: Users },
  { key: 'matches', label: 'Matches', icon: Radio },
  { key: 'tournaments', label: 'Tournaments', icon: Trophy },
  { key: 'teams', label: 'Teams', icon: Shield },
  { key: 'ball_events', label: 'Ball Events', icon: Database },
];

export const AdminPanel: React.FC<AdminPanelProps> = ({ onBack }) => {
  const [activeTable, setActiveTable] = useState<TableName>('profiles');
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabaseUrl =
    (import.meta as any).env?.VITE_SUPABASE_URL || 'https://xcyfhwbiddmdvtforxqr.supabase.co';
  const supabaseKey =
    (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || 'sb_publishable_Np_QUou5I7avDwliD-6VaA_PTlNdcXm';

  const fetchTable = async (table: TableName) => {
    if (!supabaseUrl || !supabaseKey) {
      setError('Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in web/.env to load live Supabase tables.');
      setRows([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const headers: Record<string, string> = { apikey: supabaseKey };
      if (!supabaseKey.startsWith('sb_publishable_')) {
        headers.Authorization = `Bearer ${supabaseKey}`;
      }
      let res = await fetch(`${supabaseUrl}/rest/v1/${table}?select=*&limit=50`, { headers });
      if (res.status === 401) {
        const fallbackKey = 'sb_publishable_Np_QUou5I7avDwliD-6VaA_PTlNdcXm';
        res = await fetch(
          `https://xcyfhwbiddmdvtforxqr.supabase.co/rest/v1/${table}?select=*&limit=50`,
          { headers: { apikey: fallbackKey } }
        );
      }
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status}${errText ? `: ${errText}` : ''}`);
      }
      const data = await res.json();
      setRows(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch table');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTable(activeTable);
  }, [activeTable]);

  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  return (
    <div style={{ minHeight: '100vh', background: '#F8FAFC', color: '#09090B', padding: '24px' }}>
      <div style={{ maxWidth: 1160, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              onClick={onBack}
              aria-label="Back"
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                background: '#FFFFFF',
                color: '#09090B',
                border: '1px solid #E4E4E7',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={18} />
            </button>
            <h1 style={{ fontSize: 22, fontWeight: 900 }}>Admin Panel</h1>
          </div>

          <button
            onClick={() => fetchTable(activeTable)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: '#E03B32',
              color: '#FFFFFF',
              border: 'none',
              padding: '9px 16px',
              borderRadius: 10,
              cursor: 'pointer',
              fontWeight: 800,
            }}
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>

        {/* Table Tabs */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
          {TABLES.map((t) => {
            const Icon = t.icon;
            const active = activeTable === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setActiveTable(t.key)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 16px',
                  borderRadius: 12,
                  border: active ? '1px solid #E03B32' : '1px solid #E4E4E7',
                  background: active ? 'rgba(224, 59, 50, 0.16)' : '#FFFFFF',
                  color: active ? '#E03B32' : '#52525B',
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                <Icon size={16} /> {t.label}
              </button>
            );
          })}
        </div>

        {/* Table Content */}
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E4E4E7',
            borderRadius: 16,
            overflow: 'auto',
            padding: 16,
          }}
        >
          {loading ? (
            <p style={{ color: '#52525B', padding: 24, textAlign: 'center' }}>Loading {activeTable}...</p>
          ) : error ? (
            <p style={{ color: '#E03B32', padding: 24, textAlign: 'center', fontWeight: 700 }}>{error}</p>
          ) : rows.length === 0 ? (
            <p style={{ color: '#52525B', padding: 24, textAlign: 'center' }}>No rows found in `{activeTable}`.</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #E4E4E7', textAlign: 'left', color: '#52525B' }}>
                  {columns.map((col) => (
                    <th key={col} style={{ padding: '10px 12px', fontWeight: 800, whiteSpace: 'nowrap' }}>
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #E4E4E7' }}>
                    {columns.map((col) => {
                      const val = row[col];
                      const display =
                        val === null || val === undefined
                          ? '—'
                          : typeof val === 'object'
                          ? JSON.stringify(val).slice(0, 60)
                          : String(val);
                      return (
                        <td key={col} style={{ padding: '10px 12px', color: '#09090B', maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {display}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
