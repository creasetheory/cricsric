import React, { useEffect, useState } from 'react';
import { ArrowLeft, Database, Eye, Radio, RefreshCw, Shield, Trash2, Trophy, Users, X } from 'lucide-react';

interface AdminPanelProps {
  onBack: () => void;
}

type TableName = 'profiles' | 'matches' | 'tournaments' | 'teams' | 'ball_events';

const TABLES: { key: TableName; label: string; icon: React.ElementType }[] = [
  { key: 'profiles', label: 'Users', icon: Users },
  { key: 'matches', label: 'Matches', icon: Radio },
  { key: 'tournaments', label: 'Tournaments', icon: Trophy },
  { key: 'teams', label: 'Teams', icon: Shield },
  { key: 'ball_events', label: 'Ball Events', icon: Database },
];

const SUPABASE_URL =
  (import.meta as any).env?.VITE_SUPABASE_URL || 'https://xcyfhwbiddmdvtforxqr.supabase.co';
const SUPABASE_KEY =
  (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || 'sb_publishable_Np_QUou5I7avDwliD-6VaA_PTlNdcXm';

function getHeaders(): Record<string, string> {
  const h: Record<string, string> = { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' };
  if (!SUPABASE_KEY.startsWith('sb_publishable_')) h.Authorization = `Bearer ${SUPABASE_KEY}`;
  return h;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ onBack }) => {
  const [activeTable, setActiveTable] = useState<TableName>('profiles');
  const [rows, setRows] = useState<Record<string, any>[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<Record<string, any> | null>(null);
  const [selectedTournament, setSelectedTournament] = useState<Record<string, any> | null>(null);

  const fetchTable = async (table: TableName) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=*&limit=50`, {
        headers: getHeaders(),
      });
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

  const handleDeleteUser = async (id: string) => {
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      setRows((prev) => prev.filter((r) => r.id !== id));
    } catch {
      // ignore
    }
  };

  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: '#F8FAFC', color: '#09090B' }}>
      {/* Sidebar Nav */}
      <aside
        style={{
          width: 240,
          background: '#FFFFFF',
          borderRight: '1px solid #E4E4E7',
          padding: '24px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <img
            src="/header-logo.png"
            alt="cricsric"
            style={{ height: 24, width: 'auto', filter: 'brightness(0)' }}
          />
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: '#E03B32',
              background: 'rgba(224, 59, 50, 0.12)',
              padding: '3px 8px',
              borderRadius: 999,
            }}
          >
            ADMIN
          </span>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
          {TABLES.map((t) => {
            const Icon = t.icon;
            const active = activeTable === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setActiveTable(t.key)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: 'none',
                  background: active ? 'rgba(224, 59, 50, 0.12)' : 'transparent',
                  color: active ? '#E03B32' : '#52525B',
                  fontWeight: active ? 800 : 700,
                  fontSize: 14,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <Icon size={17} /> {t.label}
              </button>
            );
          })}
        </nav>

        <button
          onClick={onBack}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 12px',
            borderRadius: 12,
            border: '1px solid #E4E4E7',
            background: '#F8FAFC',
            color: '#09090B',
            fontWeight: 700,
            fontSize: 13,
            cursor: 'pointer',
          }}
        >
          <ArrowLeft size={16} /> Back to Site
        </button>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, padding: 28, overflow: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 900 }}>
              {TABLES.find((t) => t.key === activeTable)?.label}
            </h1>
            <p style={{ fontSize: 13, color: '#52525B' }}>{rows.length} records in Supabase</p>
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
              fontSize: 13,
            }}
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>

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
          ) : activeTable === 'profiles' ? (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #E4E4E7', textAlign: 'left', color: '#52525B' }}>
                  <th style={{ padding: '10px 12px', fontWeight: 800 }}>Name</th>
                  <th style={{ padding: '10px 12px', fontWeight: 800 }}>Email</th>
                  <th style={{ padding: '10px 12px', fontWeight: 800 }}>Mobile</th>
                  <th style={{ padding: '10px 12px', fontWeight: 800 }}>Role</th>
                  <th style={{ padding: '10px 12px', fontWeight: 800, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => (
                  <tr key={u.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '12px', fontWeight: 800 }}>{u.name || '—'}</td>
                    <td style={{ padding: '12px', color: '#52525B' }}>{u.email || '—'}</td>
                    <td style={{ padding: '12px', color: '#52525B' }}>{u.phone || '—'}</td>
                    <td style={{ padding: '12px', textTransform: 'capitalize' }}>{u.role || 'player'}</td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      <button
                        onClick={() => setSelectedUser(u)}
                        title="View Full Profile"
                        style={{
                          background: '#F1F5F9',
                          border: '1px solid #E4E4E7',
                          borderRadius: 8,
                          padding: '6px 8px',
                          cursor: 'pointer',
                          marginRight: 8,
                          color: '#09090B',
                        }}
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        onClick={() => handleDeleteUser(u.id)}
                        title="Delete User"
                        style={{
                          background: 'rgba(224, 59, 50, 0.1)',
                          border: '1px solid rgba(224, 59, 50, 0.3)',
                          borderRadius: 8,
                          padding: '6px 8px',
                          cursor: 'pointer',
                          color: '#E03B32',
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #E4E4E7', textAlign: 'left', color: '#52525B' }}>
                  {columns.map((col) => (
                    <th key={col} style={{ padding: '10px 12px', fontWeight: 800, whiteSpace: 'nowrap' }}>
                      {col}
                    </th>
                  ))}
                  {activeTable === 'tournaments' && (
                    <th style={{ padding: '10px 12px', fontWeight: 800, textAlign: 'right' }}>Actions</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    {columns.map((col) => {
                      const val = row[col];
                      const display =
                        val === null || val === undefined
                          ? '—'
                          : typeof val === 'object'
                          ? JSON.stringify(val).slice(0, 60)
                          : String(val);
                      return (
                        <td
                          key={col}
                          style={{
                            padding: '10px 12px',
                            maxWidth: 240,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {display}
                        </td>
                      );
                    })}
                    {activeTable === 'tournaments' && (
                      <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                        <button
                          onClick={() => setSelectedTournament(row)}
                          title="View Tournament"
                          style={{
                            background: '#F1F5F9',
                            border: '1px solid #E4E4E7',
                            borderRadius: 8,
                            padding: '6px 8px',
                            cursor: 'pointer',
                            color: '#09090B',
                          }}
                        >
                          <Eye size={15} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      {/* Full Profile Popup Modal */}
      {selectedUser && (
        <div
          onClick={() => setSelectedUser(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(9, 9, 11, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            zIndex: 100,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 420,
              background: '#FFFFFF',
              borderRadius: 24,
              border: '1px solid #E4E4E7',
              padding: 24,
              boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <span style={{ fontSize: 12, fontWeight: 800, color: '#E03B32', letterSpacing: 1 }}>
                USER PROFILE
              </span>
              <button
                onClick={() => setSelectedUser(null)}
                style={{ background: '#F1F5F9', border: 'none', borderRadius: 999, padding: 6, cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 34,
                  background: '#E03B32',
                  color: '#FFFFFF',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 22,
                  fontWeight: 900,
                  marginBottom: 10,
                }}
              >
                {(selectedUser.name || 'CR').slice(0, 2).toUpperCase()}
              </div>
              <h2 style={{ fontSize: 20, fontWeight: 900 }}>{selectedUser.name}</h2>
              <div style={{ fontSize: 13, color: '#E03B32', fontWeight: 700 }}>
                @{selectedUser.username || 'player'} • {selectedUser.city || 'Mumbai'}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: '#F8FAFC', borderRadius: 12 }}>
                <span style={{ color: '#52525B' }}>Email</span>
                <strong>{selectedUser.email || '—'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: '#F8FAFC', borderRadius: 12 }}>
                <span style={{ color: '#52525B' }}>Mobile</span>
                <strong>{selectedUser.phone || '—'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: '#F8FAFC', borderRadius: 12 }}>
                <span style={{ color: '#52525B' }}>Role</span>
                <strong style={{ textTransform: 'capitalize' }}>{selectedUser.role || 'player'}</strong>
              </div>
              {selectedUser.batting_hand && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: '#F8FAFC', borderRadius: 12 }}>
                  <span style={{ color: '#52525B' }}>Batting / Bowling</span>
                  <strong>{selectedUser.batting_hand}{selectedUser.bowling_style ? ` • ${selectedUser.bowling_style}` : ''}</strong>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Tournament Detail Popup Modal */}
      {selectedTournament && (
        <div
          onClick={() => setSelectedTournament(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(9, 9, 11, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            zIndex: 100,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 420,
              background: '#FFFFFF',
              borderRadius: 24,
              border: '1px solid #E4E4E7',
              padding: 24,
              boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <span style={{ fontSize: 12, fontWeight: 800, color: '#E03B32', letterSpacing: 1 }}>
                TOURNAMENT DETAILS
              </span>
              <button
                onClick={() => setSelectedTournament(null)}
                style={{ background: '#F1F5F9', border: 'none', borderRadius: 999, padding: 6, cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 900, marginBottom: 16 }}>{selectedTournament.title}</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: '#F8FAFC', borderRadius: 12 }}>
                <span style={{ color: '#52525B' }}>City</span>
                <strong>{selectedTournament.city || '—'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: '#F8FAFC', borderRadius: 12 }}>
                <span style={{ color: '#52525B' }}>Teams</span>
                <strong>{selectedTournament.teams_count || 16}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: '#F8FAFC', borderRadius: 12 }}>
                <span style={{ color: '#52525B' }}>Format</span>
                <strong>{selectedTournament.format || 'T20'}</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
