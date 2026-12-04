
import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../api/client';

type PricingRule = Record<string, unknown> & {
  id?: string;
  Id?: string;
  type?: string;
  Type?: string;
  name?: string;
  bookingType?: string;
  BookingType?: string;
  isActive?: boolean;
  IsActive?: boolean;
};

type Field = {
  key: string;
  label: string;
  aliases: string[];
  suffix?: string;
};

const fields: Field[] = [
  { key: 'baseFare', label: 'Base fare', aliases: ['baseFare', 'BaseFare', 'base', 'Base'], suffix: '₹' },
  { key: 'perHourRate', label: 'Per hour', aliases: ['perHourRate', 'PerHourRate', 'perHour', 'PerHour'], suffix: '₹' },
  { key: 'perKmRate', label: 'Per km', aliases: ['perKmRate', 'PerKmRate', 'perKm', 'PerKm'], suffix: '₹' },
  { key: 'minHours', label: 'Minimum hours', aliases: ['minHours', 'MinHours'], suffix: 'hrs' },
  { key: 'nightChargePercent', label: 'Night charge', aliases: ['nightChargePercent', 'NightChargePercent', 'nightPercent', 'NightPercent'], suffix: '%' },
  { key: 'extraHourRate', label: 'Extra hour', aliases: ['extraHourRate', 'ExtraHourRate', 'extraHour', 'ExtraHour'], suffix: '₹' },
  { key: 'outstationDailyAllowance', label: 'Daily allowance', aliases: ['outstationDailyAllowance', 'OutstationDailyAllowance', 'dailyAllowance', 'DailyAllowance'], suffix: '₹' },
  { key: 'commissionPercent', label: 'Commission', aliases: ['commissionPercent', 'CommissionPercent'], suffix: '%' },
];

function unwrap(data: any): PricingRule[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

function readValue(row: PricingRule, field: Field): number {
  const key = field.aliases.find(
    alias => row[alias] !== undefined && row[alias] !== null
  );
  const value = key ? Number(row[key]) : 0;
  return Number.isFinite(value) ? value : 0;
}

function writeValue(row: PricingRule, field: Field, value: number): PricingRule {
  const existingKey = field.aliases.find(alias => alias in row);
  return { ...row, [existingKey || field.key]: value };
}

function getRuleType(row: PricingRule): string {
  return String(
    row.type ?? row.Type ?? row.bookingType ?? row.BookingType ?? ''
  ).trim();
}

function ruleName(row: PricingRule, index: number): string {
  return String(
    row.type ?? row.Type ?? row.name ??
    row.bookingType ?? row.BookingType ?? `Rule ${index + 1}`
  );
}

export function Pricing() {
  const [rows, setRows] = useState<PricingRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get('/api/admin/pricing');
      setRows(unwrap(response.data));
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const updateCell = (rowIndex: number, field: Field, rawValue: string) => {
    if (rawValue.trim() === '') {
      setRows(current =>
        current.map((row, index) =>
          index === rowIndex ? writeValue(row, field, 0) : row
        )
      );
      return;
    }

    const value = Number(rawValue);
    if (!Number.isFinite(value) || value < 0) return;

    setRows(current =>
      current.map((row, index) =>
        index === rowIndex ? writeValue(row, field, value) : row
      )
    );
  };

  const save = async () => {
    if (rows.length === 0) {
      toast.error('There are no pricing rules to save.');
      return;
    }

    const types = rows.map(getRuleType);

    if (types.some(type => !type)) {
      toast.error('A pricing rule is missing its booking type.');
      return;
    }

    if (
      new Set(types.map(type => type.toLowerCase())).size !== types.length
    ) {
      toast.error('Duplicate pricing rule types found. Refresh and try again.');
      return;
    }

    for (const row of rows) {
      const commission = readValue(row, fields[7]);
      const nightCharge = readValue(row, fields[4]);

      if (commission > 100 || nightCharge > 100) {
        toast.error('Commission and night charge must be between 0 and 100%.');
        return;
      }
    }

    setSaving(true);

    try {
      for (const [index, row] of rows.entries()) {
        const type = types[index];

        const payload = {
          baseFare: readValue(row, fields[0]),
          perHourRate: readValue(row, fields[1]),
          perKmRate: readValue(row, fields[2]),
          minHours: readValue(row, fields[3]),
          nightChargePercent: readValue(row, fields[4]),
          extraHourRate: readValue(row, fields[5]),
          outstationDailyAllowance: readValue(row, fields[6]),
          commissionPercent: readValue(row, fields[7]),
          isActive: Boolean(row.isActive ?? row.IsActive ?? true),
        };

        await api.put(
          `/api/admin/pricing/${encodeURIComponent(type)}`,
          payload
        );
      }

      toast.success('Pricing rules saved successfully.');
      await load();
    } catch (err) {
      toast.error(
        `Pricing save failed. Some earlier rules may already have been saved. ${getErrorMessage(err)}`
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">CONFIGURATION</span>
          <h1>Pricing Rules</h1>
          <p>
            Manage base fares, hourly and distance rates,
            allowances and commission.
          </p>
        </div>

        <div className="pricing-heading-actions">
          <button
            className="outline-btn"
            onClick={() => void load()}
            disabled={loading || saving}
          >
            <RefreshCw size={16} /> Refresh
          </button>

          <button
            className="primary-btn"
            onClick={() => void save()}
            disabled={loading || saving || rows.length === 0}
          >
            <Save size={16} />
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>

      {error && (
        <div className="error-banner">
          Could not load pricing rules: {error}
        </div>
      )}

      <div className="panel table-panel pricing-panel">
        <div className="table-meta">
          <b>Fare configuration</b>
          <span>{rows.length} rules · INR</span>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Service type</th>
                {fields.map(field => (
                  <th key={field.key}>{field.label}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={fields.length + 1} className="empty">
                    Loading pricing rules…
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={fields.length + 1} className="empty">
                    No pricing rules returned by the API.
                  </td>
                </tr>
              ) : (
                rows.map((row, index) => (
                  <tr key={String(row.id ?? row.Id ?? getRuleType(row) ?? index)}>
                    <td><b>{ruleName(row, index)}</b></td>

                    {fields.map(field => (
                      <td key={field.key}>
                        <label className="pricing-input-wrap">
                          <input
                            aria-label={`${ruleName(row, index)} ${field.label}`}
                            type="number"
                            min="0"
                            step="0.01"
                            value={readValue(row, field)}
                            onChange={event =>
                              updateCell(index, field, event.target.value)
                            }
                            disabled={loading || saving}
                          />
                          <span>{field.suffix}</span>
                        </label>
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <p className="pricing-note">
          Changes affect future fare calculations.
          Review values carefully before saving.
        </p>
      </div>
    </>
  );
}

export default Pricing;