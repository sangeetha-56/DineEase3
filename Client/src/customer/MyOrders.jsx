import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ReceiptText, Check } from 'lucide-react';
import api, { errMsg, fmtDateTime, money } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Loader, Empty, StatusBadge } from '../components/ui';

const STEPS = ['Placed', 'Confirmed', 'Preparing', 'Ready', 'Delivered'];

export default function MyOrders({ embedded }) {
  const [list, setList] = useState(null);
  const toast = useToast();
  const load = () => api.get('/orders/my').then((r) => setList(r.data)).catch(() => setList([]));

  // Refresh every 15 seconds so the status tracker stays current
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, []);

  const cancel = async (id) => {
    if (!window.confirm('Cancel this order?')) return;
    try { await api.put(`/orders/${id}/cancel`); toast.success('Order cancelled'); load(); } catch (err) { toast.error(errMsg(err)); }
  };

  const body = !list ? <Loader /> : list.length === 0
    ? <Empty icon={ReceiptText} title="No orders yet"><Link className="btn" to="/menu">Browse the menu</Link></Empty>
    : (
      <div className="stack">
        {list.map((o) => {
          const step = STEPS.indexOf(o.status);
          return (
            <div className="card order-card" key={o._id}>
              <div className="order-head">
                <div><h3>Order #{o._id.slice(-6).toUpperCase()}</h3><span className="muted">{fmtDateTime(o.createdAt)} · {o.paymentMethod} ({o.paymentStatus})</span></div>
                <StatusBadge status={o.status} />
              </div>
              {o.status !== 'Cancelled' && (
                <ol className="tracker">
                  {STEPS.map((s, i) => (<li key={s} className={i <= step ? 'done' : ''}><span>{i < step ? <Check size={12} /> : i + 1}</span>{s}</li>))}
                </ol>
              )}
              <ul className="order-items">
                {o.items.map((i) => (<li key={i._id}><span>{i.quantity} × {i.name}</span><span>{money(i.price * i.quantity)}</span></li>))}
              </ul>
              <div className="order-foot">
                <span className="muted">Subtotal {money(o.subtotal)} + GST {money(o.tax)}</span>
                <strong>Total {money(o.total)}</strong>
              </div>
              {o.status === 'Placed' && <button className="btn btn-sm btn-outline danger-btn" onClick={() => cancel(o._id)}>Cancel order</button>}
            </div>
          );
        })}
      </div>
    );

  return embedded ? body : <div className="container section narrow"><div className="page-head"><h1>My orders</h1></div>{body}</div>;
}
