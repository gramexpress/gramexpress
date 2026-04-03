import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:3000/api';

type Overview = {
  totalOrders: number;
  activeOrders: number;
  activeShops: number;
  activeRiders: number;
  gmv: number;
};

type Analytics = {
  revenueByDay: Array<{ date: string; revenue: number; orders: number }>;
  topSkus: Array<{ productId: string; name: string; unitsSold: number; revenue: number }>;
};

type LiveMap = {
  orders: Array<{
    orderId: string;
    status: string;
    shop: { id: string; name: string; location: { lat: number; lng: number } } | null;
    rider: { id: string; name: string; location: { lat: number; lng: number } } | null;
    customerLocation: { lat: number; lng: number };
  }>;
};

type Shop = {
  _id: string;
  name: string;
  ownerName: string;
  type: string;
  area: string;
  approvalStatus?: 'pending' | 'approved' | 'rejected';
  isOpen: boolean;
  rating: number;
};

type Rider = {
  _id: string;
  name: string;
  phone: string;
  approvalStatus?: 'pending' | 'approved' | 'rejected';
  isActive: boolean;
};

type AgentLog = {
  _id: string;
  agent: string;
  action: string;
  confidence: number;
  createdAt: string;
};

type ApprovalShop = {
  _id: string;
  name: string;
  ownerName: string;
  type: string;
  area: string;
  phone: string;
  district?: string;
  approvalStatus: 'pending' | 'approved' | 'rejected';
};

type ApprovalRider = {
  _id: string;
  name: string;
  phone: string;
  age: number;
  vehicleType: 'electric' | 'petrol';
  approvalStatus: 'pending' | 'approved' | 'rejected';
};

type ApprovalsPayload = {
  pendingShops: ApprovalShop[];
  pendingRiders: ApprovalRider[];
};

async function fetchJson<T>(path: string) {
  const response = await fetch(`${apiBase}${path}`);

  if (!response.ok) {
    throw new Error(`Failed to load ${path}`);
  }

  return (await response.json()) as T;
}

async function patchJson<T>(path: string, body: Record<string, string>) {
  const response = await fetch(`${apiBase}${path}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Failed to update ${path}`);
  }

  return (await response.json()) as T;
}

export default function App() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [liveMap, setLiveMap] = useState<LiveMap | null>(null);
  const [shops, setShops] = useState<Shop[]>([]);
  const [riders, setRiders] = useState<Rider[]>([]);
  const [pendingShops, setPendingShops] = useState<ApprovalShop[]>([]);
  const [pendingRiders, setPendingRiders] = useState<ApprovalRider[]>([]);
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [loadingApprovalKey, setLoadingApprovalKey] = useState<string | null>(null);

  const loadDashboard = useCallback(async (mounted = true) => {
    try {
      const [
        overviewPayload,
        analyticsPayload,
        mapPayload,
        shopsPayload,
        ridersPayload,
        approvalsPayload,
        logsPayload,
      ] = await Promise.all([
        fetchJson<Overview>('/admin/overview'),
        fetchJson<Analytics>('/admin/analytics'),
        fetchJson<LiveMap>('/admin/live-map'),
        fetchJson<{ shops: Shop[] }>('/admin/shops'),
        fetchJson<{ riders: Rider[] }>('/admin/riders'),
        fetchJson<ApprovalsPayload>('/admin/approvals'),
        fetchJson<{ logs: AgentLog[] }>('/admin/agent-logs'),
      ]);

      if (!mounted) {
        return;
      }

      setOverview(overviewPayload);
      setAnalytics(analyticsPayload);
      setLiveMap(mapPayload);
      setShops(shopsPayload.shops);
      setRiders(ridersPayload.riders);
      setPendingShops(approvalsPayload.pendingShops);
      setPendingRiders(approvalsPayload.pendingRiders);
      setLogs(logsPayload.logs.slice(0, 8));
      setErrorMessage(null);
    } catch (error) {
      if (mounted) {
        setErrorMessage(error instanceof Error ? error.message : 'Unable to load admin dashboard.');
      }
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    void loadDashboard(mounted);
    const interval = window.setInterval(() => {
      void loadDashboard(mounted);
    }, 15000);

    return () => {
      mounted = false;
      window.clearInterval(interval);
    };
  }, [loadDashboard]);

  async function handleApproval(
    entity: 'shops' | 'riders',
    id: string,
    approvalStatus: 'approved' | 'rejected',
  ) {
    try {
      setLoadingApprovalKey(`${entity}-${id}-${approvalStatus}`);
      setActionMessage(null);

      await patchJson(
        entity === 'shops' ? `/admin/shops/${id}/approval` : `/admin/riders/${id}/approval`,
        { approvalStatus },
      );

      await loadDashboard(true);
      setActionMessage(
        `${entity === 'shops' ? 'Shop' : 'Rider'} ${approvalStatus === 'approved' ? 'approved' : 'rejected'} successfully.`,
      );
    } catch (error) {
      setActionMessage(error instanceof Error ? error.message : 'Unable to update approval.');
    } finally {
      setLoadingApprovalKey(null);
    }
  }

  const metrics = useMemo(
    () => [
      { label: 'Total Orders', value: overview?.totalOrders ?? 0 },
      { label: 'Active Orders', value: overview?.activeOrders ?? 0 },
      { label: 'Active Shops', value: overview?.activeShops ?? 0 },
      { label: 'Active Riders', value: overview?.activeRiders ?? 0 },
      { label: 'GMV', value: `Rs. ${overview?.gmv ?? 0}` },
    ],
    [overview],
  );

  return (
    <div className="min-h-screen bg-cream px-6 py-8 text-stone-900">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 rounded-[28px] bg-gradient-to-r from-forest to-emerald-700 px-8 py-10 text-white">
          <p className="text-sm font-semibold tracking-[0.25em] text-emerald-100">ADMIN OPS</p>
          <h1 className="mt-3 text-4xl font-bold">GramExpress Dashboard</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-emerald-50">
            Live visibility into rural commerce operations across customers, shops, riders, and AI agent decisions.
          </p>
          {errorMessage ? <p className="mt-4 text-sm text-amber-200">{errorMessage}</p> : null}
          {actionMessage ? <p className="mt-2 text-sm text-emerald-100">{actionMessage}</p> : null}
        </div>

        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-5">
          {metrics.map((metric) => (
            <div key={metric.label} className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-stone-500">{metric.label}</p>
              <p className="mt-3 text-3xl font-bold text-stone-900">{metric.value}</p>
            </div>
          ))}
        </div>

        <section className="mt-8 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">Pending Approvals</h2>
              <p className="text-sm text-stone-500">
                Review new shop-owner and rider submissions before they become active in the platform.
              </p>
            </div>
            <div className="rounded-full bg-orange-100 px-4 py-2 text-sm font-semibold text-orange-700">
              {pendingShops.length + pendingRiders.length} awaiting review
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <div className="rounded-2xl border border-stone-200 p-4">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold">Shops</h3>
                <span className="text-sm text-stone-500">{pendingShops.length} pending</span>
              </div>
              <div className="space-y-3">
                {pendingShops.length === 0 ? (
                  <p className="rounded-2xl bg-stone-50 p-4 text-sm text-stone-500">No shop approvals are waiting right now.</p>
                ) : (
                  pendingShops.map((shop) => (
                    <div key={shop._id} className="rounded-2xl bg-stone-50 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-forest">{shop.name}</p>
                          <p className="text-sm text-stone-600">{shop.ownerName} • {shop.phone}</p>
                          <p className="mt-1 text-sm capitalize text-stone-500">
                            {shop.type} • {shop.area} • {shop.district ?? 'District pending'}
                          </p>
                        </div>
                        <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
                          Pending
                        </span>
                      </div>
                      <div className="mt-4 flex gap-3">
                        <button
                          className="rounded-full bg-forest px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                          disabled={loadingApprovalKey === `shops-${shop._id}-approved`}
                          onClick={() => void handleApproval('shops', shop._id, 'approved')}
                        >
                          {loadingApprovalKey === `shops-${shop._id}-approved` ? 'Approving...' : 'Approve'}
                        </button>
                        <button
                          className="rounded-full bg-stone-200 px-4 py-2 text-sm font-semibold text-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
                          disabled={loadingApprovalKey === `shops-${shop._id}-rejected`}
                          onClick={() => void handleApproval('shops', shop._id, 'rejected')}
                        >
                          {loadingApprovalKey === `shops-${shop._id}-rejected` ? 'Rejecting...' : 'Reject'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 p-4">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold">Riders</h3>
                <span className="text-sm text-stone-500">{pendingRiders.length} pending</span>
              </div>
              <div className="space-y-3">
                {pendingRiders.length === 0 ? (
                  <p className="rounded-2xl bg-stone-50 p-4 text-sm text-stone-500">No rider approvals are waiting right now.</p>
                ) : (
                  pendingRiders.map((rider) => (
                    <div key={rider._id} className="rounded-2xl bg-stone-50 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-forest">{rider.name}</p>
                          <p className="text-sm text-stone-600">{rider.phone}</p>
                          <p className="mt-1 text-sm capitalize text-stone-500">
                            {rider.vehicleType} vehicle • Age {rider.age}
                          </p>
                        </div>
                        <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
                          Pending
                        </span>
                      </div>
                      <div className="mt-4 flex gap-3">
                        <button
                          className="rounded-full bg-forest px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                          disabled={loadingApprovalKey === `riders-${rider._id}-approved`}
                          onClick={() => void handleApproval('riders', rider._id, 'approved')}
                        >
                          {loadingApprovalKey === `riders-${rider._id}-approved` ? 'Approving...' : 'Approve'}
                        </button>
                        <button
                          className="rounded-full bg-stone-200 px-4 py-2 text-sm font-semibold text-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
                          disabled={loadingApprovalKey === `riders-${rider._id}-rejected`}
                          onClick={() => void handleApproval('riders', rider._id, 'rejected')}
                        >
                          {loadingApprovalKey === `riders-${rider._id}-rejected` ? 'Rejecting...' : 'Reject'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="mb-4">
              <h2 className="text-xl font-bold">Revenue By Day</h2>
              <p className="text-sm text-stone-500">Daily order and GMV trend from backend analytics.</p>
            </div>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics?.revenueByDay ?? []}>
                  <CartesianGrid stroke="#eee7db" strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line dataKey="revenue" stroke="#E07B39" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="mb-4">
              <h2 className="text-xl font-bold">Top SKUs</h2>
              <p className="text-sm text-stone-500">Best-selling products across all active shops.</p>
            </div>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.topSkus ?? []}>
                  <CartesianGrid stroke="#eee7db" strokeDasharray="3 3" />
                  <XAxis dataKey="name" hide />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="unitsSold" fill="#2D6A4F" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_1fr]">
          <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="mb-4">
              <h2 className="text-xl font-bold">Live Order Map Feed</h2>
              <p className="text-sm text-stone-500">Active orders with shop, rider, and customer coordinates.</p>
            </div>
            <div className="space-y-4">
              {(liveMap?.orders ?? []).map((item) => (
                <div key={item.orderId} className="rounded-2xl bg-stone-50 p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-forest">{item.orderId}</p>
                    <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold capitalize text-orange-700">
                      {item.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="mt-3 grid gap-2 text-sm text-stone-600">
                    <p>Shop: {item.shop?.name ?? 'Unassigned'} ({item.shop?.location.lat}, {item.shop?.location.lng})</p>
                    <p>Rider: {item.rider?.name ?? 'Unassigned'} ({item.rider?.location.lat ?? '-'}, {item.rider?.location.lng ?? '-'})</p>
                    <p>Customer: {item.customerLocation.lat}, {item.customerLocation.lng}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="mb-4">
              <h2 className="text-xl font-bold">Agent Logs</h2>
              <p className="text-sm text-stone-500">Recent AI actions and confidence snapshots.</p>
            </div>
            <div className="overflow-hidden rounded-2xl border border-stone-200">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-stone-100 text-stone-600">
                  <tr>
                    <th className="px-4 py-3">Agent</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log._id} className="border-t border-stone-200">
                      <td className="px-4 py-3">{log.agent}</td>
                      <td className="px-4 py-3">{log.action}</td>
                      <td className="px-4 py-3">{Math.round(log.confidence * 100)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className="mt-8 grid gap-6 xl:grid-cols-2">
          <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="mb-4">
              <h2 className="text-xl font-bold">Shop Management</h2>
              <p className="text-sm text-stone-500">Status and ownership view for active local stores.</p>
            </div>
            <div className="overflow-hidden rounded-2xl border border-stone-200">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-stone-100 text-stone-600">
                  <tr>
                    <th className="px-4 py-3">Shop</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Area</th>
                    <th className="px-4 py-3">Approval</th>
                    <th className="px-4 py-3">Open</th>
                  </tr>
                </thead>
                <tbody>
                  {shops.map((shop) => (
                    <tr key={shop._id} className="border-t border-stone-200">
                      <td className="px-4 py-3">
                        <div className="font-medium">{shop.name}</div>
                        <div className="text-xs text-stone-500">{shop.ownerName}</div>
                      </td>
                      <td className="px-4 py-3 capitalize">{shop.type}</td>
                      <td className="px-4 py-3">{shop.area}</td>
                      <td className="px-4 py-3 capitalize">{shop.approvalStatus ?? 'approved'}</td>
                      <td className="px-4 py-3">{shop.isOpen ? 'Yes' : 'No'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="mb-4">
              <h2 className="text-xl font-bold">Rider Management</h2>
              <p className="text-sm text-stone-500">Current rider roster and activity state.</p>
            </div>
            <div className="overflow-hidden rounded-2xl border border-stone-200">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-stone-100 text-stone-600">
                  <tr>
                    <th className="px-4 py-3">Rider</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Approval</th>
                    <th className="px-4 py-3">Active</th>
                  </tr>
                </thead>
                <tbody>
                  {riders.map((rider) => (
                    <tr key={rider._id} className="border-t border-stone-200">
                      <td className="px-4 py-3 font-medium">{rider.name}</td>
                      <td className="px-4 py-3">{rider.phone}</td>
                      <td className="px-4 py-3 capitalize">{rider.approvalStatus ?? 'approved'}</td>
                      <td className="px-4 py-3">{rider.isActive ? 'Yes' : 'No'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
