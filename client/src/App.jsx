import React, { useState, useEffect, useMemo } from 'react';
import { HashRouter as Router, Routes, Route, useNavigate, Link } from 'react-router-dom';
import { Search, Filter, RefreshCw, FileText, Check, AlertCircle } from 'lucide-react';
import axios from 'axios';
import POSLayout from './components/POSLayout';
import ProductCard from './components/ProductCard';
import CartSidebar from './components/CartSidebar';
import PaymentModal from './components/PaymentModal';
import ReceiptTemplate from './components/ReceiptTemplate';
import { renderToString } from 'react-dom/server';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import logo from './logo.png'; // App Logo

// API Base URL
const API_URL = 'http://localhost:5000/api';

/* --- HELPERS --- */
const setAuthToken = (token) => {
  if (token) {
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete axios.defaults.headers.common['Authorization'];
  }
};

// Apply token on load if exists
const initialToken = localStorage.getItem('token');
if (initialToken) setAuthToken(initialToken);

/* --- PAGES --- */
const Login = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await axios.post(`${API_URL}/login`, { username, password });
      onLogin(res.data.token, res.data.user);
    } catch (err) {
      setError('Invalid credentials');
    }
  };

  return (
    <div className="flex-center" style={{ height: '100vh', flexDirection: 'column', gap: '1rem', background: '#121212' }}>
      <h1 style={{ color: 'var(--color-gold)' }}>NDOVU POS</h1>
      <div className="glass-panel" style={{ padding: '2rem', width: '300px' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <input className="form-input" placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} autoFocus />
          <input className="form-input" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
          {error && <div style={{ color: 'red', fontSize: '0.9rem' }}>{error}</div>}
          <button className="btn-primary" type="submit">LOGIN</button>
        </form>
      </div>
      <div style={{ color: '#666', fontSize: '0.8rem' }}>Default: admin / admin123</div>
    </div>
  );
};

const Home = () => {
  const navigate = useNavigate();
  return (
    <div className="flex-center" style={{ height: '100vh', flexDirection: 'column', gap: '2rem', backgroundImage: 'radial-gradient(circle at center, #2a2a2a 0%, #121212 100%)' }}>
      <div style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: '3rem', color: 'var(--color-gold)', marginBottom: '0.5rem' }}>NDOVU</h1>
        <p style={{ letterSpacing: '2px', color: '#888' }}>ELITE ENERGY, SMART LIVING</p>
      </div>

      <div style={{ display: 'flex', gap: '2rem' }}>
        <button className="glass-panel" onClick={() => navigate('/gas')} style={{ padding: '3rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', width: '220px', transition: 'transform 0.2s' }}>
          <span style={{ fontSize: '3rem' }}>🔥</span>
          <h2 style={{ fontSize: '1.5rem' }}>GAS POS</h2>
          <span style={{ color: '#aaa', fontSize: '0.9rem' }}>Cylinders & Refills</span>
        </button>

        <button className="glass-panel" onClick={() => navigate('/electronics')} style={{ padding: '3rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', width: '220px' }}>
          <span style={{ fontSize: '3rem' }}>📺</span>
          <h2 style={{ fontSize: '1.5rem' }}>ELECTRONICS</h2>
          <span style={{ color: '#aaa', fontSize: '0.9rem' }}>TVs, Phones, & More</span>
        </button>
      </div>

      <button className="btn-secondary" onClick={() => navigate('/dashboard')} style={{ marginTop: '2rem' }}>
        ACCESS DASHBOARD
      </button>
    </div>
  );
};

const POSScreen = ({ title, category, products, cart, addToCart, removeFromCart, resetCart, riders, statusMsg, setStatusMsg, refreshData }) => {
  const [showPayment, setShowPayment] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [saleType, setSaleType] = useState('Retail'); // 'Retail' or 'Wholesale'
  const [lastSale, setLastSale] = useState(null); // For receipt printing

  // Filter products by category and search query
  // Filter products by category and search query - MEMOIZED to prevent freezing
  const filteredProducts = useMemo(() => {
    return products
      .filter(p => p.category === category)
      .filter(p =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.size && p.size.toLowerCase().includes(searchQuery.toLowerCase()))
      );
  }, [products, category, searchQuery]);

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const handleCheckout = (paymentDetails) => {
    // Construct payload
    const finalTotal = paymentDetails.total_amount !== undefined ? paymentDetails.total_amount : cartTotal;
    const payload = {
      ...paymentDetails,
      total_amount: finalTotal,
      sale_type: saleType,
      items: cart.map(item => ({
        id: item.id,
        name: item.name,
        category: item.category,
        size: item.size,
        quantity: item.quantity,
        price: item.price,
        subtotal: item.price * item.quantity
      }))
    };

    axios.post(`${API_URL}/sales`, payload)
      .then(res => {
        setLastSale({ ...payload, id: res.data.saleId, createdAt: new Date() });
        setShowPayment(false);
        resetCart();
        refreshData(); // Refresh stock immediately
        setStatusMsg("Sale recorded successfully!");
        setTimeout(() => setStatusMsg(''), 5000);
      })
      .catch(err => {
        console.error(err);
        setStatusMsg("Error: " + (err.response?.data?.error || err.message));
        setTimeout(() => setStatusMsg(''), 5000);
      });
  };

  const printReceipt = (sale) => {
    const printWindow = window.open('', '_blank');
    const htmlString = renderToString(<ReceiptTemplate sale={sale} />);
    printWindow.document.write(`<html><head><title>Receipt ${sale.id}</title></head><body style="display:flex;justify-content:center;">${htmlString}</body></html>`);
    printWindow.document.close();
    printWindow.print();
  };

  useEffect(() => {
    if (lastSale) {
      // Non-blocking approach: lastSale state will trigger receipt button in sidebar or here
      console.log("Sale Successful!", lastSale);
    }
  }, [lastSale]);

  return (
    <POSLayout title={title}>
      {/* Main Area: Search + Grid */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem', overflow: 'hidden' }}>
        {/* Search Bar / Header Actions / Status */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flex: 1 }}>
            <input
              type="text"
              placeholder={`Search ${title}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-input"
              style={{ width: '100%', maxWidth: '300px', fontSize: '1.1rem' }}
            />
            {/* Sale Type Toggle */}
            <div style={{ display: 'flex', background: '#333', borderRadius: '8px', padding: '4px' }}>
              <button
                onClick={() => setSaleType('Retail')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  background: saleType === 'Retail' ? 'var(--color-gold)' : 'transparent',
                  color: saleType === 'Retail' ? 'black' : 'white',
                  cursor: 'pointer',
                  fontWeight: 'bold'
                }}
              >
                Retail
              </button>
              <button
                onClick={() => setSaleType('Wholesale')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  background: saleType === 'Wholesale' ? 'var(--color-gold)' : 'transparent',
                  color: saleType === 'Wholesale' ? 'black' : 'white',
                  cursor: 'pointer',
                  fontWeight: 'bold'
                }}
              >
                Wholesale
              </button>
            </div>
          </div>

          {statusMsg && (
            <div className="glass-panel" style={{ padding: '0.5rem 1rem', background: statusMsg.includes('Error') ? 'var(--color-danger)' : 'var(--color-success)', color: 'white' }}>
              {statusMsg}
            </div>
          )}
          {lastSale && (
            <button className="btn-primary" onClick={() => printReceipt(lastSale)} style={{ fontSize: '0.8rem', padding: '0.5rem 1rem' }}>
              🖨️ PRINT LAST RECEIPT
            </button>
          )}
        </div>

        {/* Product Grid */}
        <div style={{ flex: 1, overflowY: 'auto', paddingRight: '1rem' }}>
          <div className="grid-products">
            {filteredProducts.map(product => (
              <ProductCard
                key={product.id}
                product={product}
                saleType={saleType}
                onAddToCart={(p) => {
                  const price = saleType === 'Wholesale' ? p.price_wholesale : p.price_retail;
                  addToCart({ ...p, price }); // Override price with selected type
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Cart Sidebar */}
      <CartSidebar
        cartItems={cart}
        onRemoveItem={removeFromCart}
        onCheckout={() => setShowPayment(true)}
        total={cartTotal}
      />

      {/* Payment Modal */}
      {showPayment && (
        <PaymentModal
          total={cartTotal}
          onClose={() => setShowPayment(false)}
          onConfirm={handleCheckout}
          riders={riders}
        />
      )}
    </POSLayout>
  );
};

const StockRow = React.memo(({ product, updateProduct, refreshData }) => {
  const [qty, setQty] = useState(product.stock_qty);
  const [retail, setRetail] = useState(product.price_retail);
  const [wholesale, setWholesale] = useState(product.price_wholesale);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Sync from props if global data changes
  useEffect(() => {
    setQty(product.stock_qty);
    setRetail(product.price_retail);
    setWholesale(product.price_wholesale);
  }, [product.stock_qty, product.price_retail, product.price_wholesale]);

  const handleUpdate = (field, value) => {
    // Update local state immediately
    if (field === 'stock_qty') setQty(value);
    if (field === 'price_retail') setRetail(value);
    if (field === 'price_wholesale') setWholesale(value);

    // Debounced sync to server
    clearTimeout(window[`debounce_${product.id}_${field}`]);
    window[`debounce_${product.id}_${field}`] = setTimeout(() => {
      updateProduct(product.id, field, value);
    }, 500);
  };

  return (
    <tr style={{ borderBottom: '1px solid #222' }}>
      <td style={{ padding: '1rem' }}>
        <div style={{ fontWeight: 'bold' }}>{product.name}</div>
        <div style={{ fontSize: '0.8rem', color: '#888' }}>{product.category} {product.size && `- ${product.size}`}</div>
      </td>
      <td style={{ padding: '1rem' }}>
        <input
          type="text"
          value={qty}
          onChange={(e) => handleUpdate('stock_qty', e.target.value)}
          className="form-input" style={{ width: '60px', fontSize: '1rem' }}
        />
      </td>
      <td style={{ padding: '1rem' }}>
        <input
          type="text"
          value={retail}
          onChange={(e) => handleUpdate('price_retail', e.target.value)}
          className="form-input" style={{ width: '80px', fontSize: '1rem' }}
        />
      </td>
      <td style={{ padding: '1rem' }}>
        <input
          type="text"
          value={wholesale}
          onChange={(e) => handleUpdate('price_wholesale', e.target.value)}
          className="form-input" style={{ width: '80px' }}
        />
      </td>
      <td style={{ padding: '1rem' }}>
        <button
          onClick={() => {
            if (confirmDelete) {
              axios.delete(`${API_URL}/products/${product.id}`)
                .then(() => {
                  refreshData();
                  setConfirmDelete(false);
                })
                .catch(err => console.error("Error: " + err.message));
            } else {
              setConfirmDelete(true);
              setTimeout(() => setConfirmDelete(false), 3000);
            }
          }}
          className="btn-text"
          style={{
            color: 'var(--color-danger)',
            fontSize: '0.9rem',
            cursor: 'pointer',
            background: confirmDelete ? 'rgba(255, 77, 77, 0.1)' : 'none',
            border: 'none',
            padding: '4px 8px',
            borderRadius: '4px'
          }}
        >
          {confirmDelete ? "Confirm?" : "Delete"}
        </button>
      </td>
    </tr>
  );
});

// Clear Sale Modal Component
const ClearSaleModal = ({ sale, onClose, onClear }) => {
  const [amount, setAmount] = useState(sale.total_amount);
  const [method, setMethod] = useState('Cash');

  const handleConfirm = () => {
    onClear(sale.id, method, parseInt(amount) || 0);
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      width: '100vw', height: '100vh',
      backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 2000,
      display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <div className="glass-panel" style={{ padding: '2rem', width: '400px' }}>
        <h3 style={{ marginBottom: '1rem', color: 'var(--color-gold)' }}>Clear Pending Sale</h3>
        <p style={{ marginBottom: '1rem' }}>Customer: {sale.customer_name}</p>
        <p style={{ marginBottom: '1rem' }}>Pending Balance: KES {sale.total_amount.toLocaleString()}</p>

        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem' }}>Payment Method</label>
          <select className="form-input" value={method} onChange={(e) => setMethod(e.target.value)} style={{ width: '100%' }}>
            <option value="Cash">Cash</option>
            <option value="M-Pesa">M-Pesa</option>
            <option value="M-Pesa P">M-Pesa P</option>
            <option value="Equity Paybill">Equity Paybill</option>
            <option value="Till Number">Till Number</option>
          </select>
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem' }}>Amount Paid</label>
          <input
            type="number"
            className="form-input"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            style={{ width: '100%' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn-primary" onClick={handleConfirm} style={{ flex: 1, background: 'green' }}>Confirm Clear</button>
          <button className="btn-secondary" onClick={onClose} style={{ flex: 1 }}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

// Helper for POSScreen stats (moving some logic out of components for clarity)
const calculateCartTotal = (cart) => cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

const Dashboard = ({ products, riders, salesHistory, refreshData, updateProduct, addRider, removeRider, user, stats, fetchStats, statusMsg, setStatusMsg, viewMode, setViewMode, selectedDate, setSelectedDate, fetchSales }) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('reports');
  const [loading, setLoading] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [clearSale, setClearSale] = useState(null); // Sale object to clear

  useEffect(() => {
    refreshData();
    fetchStats(selectedDate);
    fetchSales(selectedDate);
  }, [selectedDate, viewMode]);

  const generateReport = () => {
    setLoading(true);
    axios.post(`${API_URL}/reports/generate`)
      .then(() => {
        setStatusMsg("Report triggered! SMS simulation in console.");
        setTimeout(() => setStatusMsg(''), 3000);
        setLoading(false);
      });
  };

  const resetStats = () => {
    if (confirmReset) {
      setLoading(true);
      axios.post(`${API_URL}/reports/reset`)
        .then(() => {
          fetchStats();
          setStatusMsg("Daily report reset successfully!");
          setTimeout(() => setStatusMsg(''), 3000);
          setLoading(false);
          setConfirmReset(false);
        })
        .catch(err => {
          setStatusMsg("Error: " + err.message);
          setTimeout(() => setStatusMsg(''), 5000);
          setLoading(false);
          setConfirmReset(false);
        });
    } else {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 3000);
    }
  };

  const printReceipt = (sale) => {
    const printWindow = window.open('', '_blank');
    const htmlString = renderToString(<ReceiptTemplate sale={sale} />);
    printWindow.document.write(`<html><head><title>Receipt ${sale.id}</title></head><body style="display:flex;justify-content:center;">${htmlString}</body></html>`);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.print();
    }, 500);
  };

  const clearPendingSale = (saleId) => {
    // Prompt for payment details? For simplicity, assume Cash or reuse PaymentModal logic?
    // "Provide a field where the user can enter the customer’s name to help with tracking unpaid bills. Once payment is received, the user should be able to return to that specific bill and clear it."
    // We need a UI to 'Clear Bill'. 
    // Let's simple prompt for now or just mark as paid Cash? 
    // Ideally, we open a small modal.
    const paymentMethod = prompt("Enter Payment Method (Cash, M-Pesa, etc):", "Cash");
    if (paymentMethod) {
      axios.post(`${API_URL}/sales/${saleId}/clear`, {
        payment_method: paymentMethod,
        cash_amount: 0, // Simplified for now, backend defaults to 0 if not sent, wait, backend expects split.
        // If I use prompt I can't do split.
        // Let's just mark as Paid via Cash for MVP or ask user.
        // A better way is to set a "showClearModal" state, but I'll stick to a simple confirm for now to avoid huge refactor.
        // Or better: prompt "Enter Amount Paid via Cash:"
      })
        .then(() => {
          refreshData();
          fetchStats();
          setStatusMsg("Sale cleared successfully!");
        })
        .catch(err => setStatusMsg("Error: " + err.message));
    }
  };

  const downloadReportPDF = () => {
    const doc = new jsPDF();
    const displayDate = selectedDate || new Date().toLocaleDateString();

    try {
      doc.addImage(logo, 'PNG', 14, 10, 25, 25);
    } catch (e) {
      console.warn("Could not add logo", e);
    }

    doc.setFontSize(22);
    doc.setTextColor(212, 175, 55); // Gold
    doc.text('NDOVU GAS & ELECTRONICS', 105, 25, { align: 'center' });

    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text(`Daily Sales Report: ${displayDate}`, 105, 35, { align: 'center' });

    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 105, 42, { align: 'center' });

    // 1. Financial Summary
    doc.setFontSize(14);
    doc.text("Realized Revenue Today", 14, 55);

    const summaryData = [
      ["Payment Source", "Amount (KES)"],
      ["Total Realized Today", stats.total.toLocaleString()],
      ["Cash", stats.cash.toLocaleString()],
      ["M-Pesa", stats.mpesa.toLocaleString()],
      ["M-Pesa P (Pooled)", (stats.mpesa_p || 0).toLocaleString()],
      ["Equity Paybill", stats.equity.toLocaleString()],
      ["Till Number", stats.till.toLocaleString()],
      ["Pending Balance (Created Today)", (stats.pending_total || 0).toLocaleString()]
    ];

    autoTable(doc, {
      startY: 60,
      head: [summaryData[0]],
      body: summaryData.slice(1),
      theme: 'grid',
      headStyles: { fillColor: [212, 175, 55], textColor: 0 }
    });

    let currentY = doc.lastAutoTable.finalY + 15;

    // A. Totals Per Category
    doc.setFontSize(14);
    doc.text("Totals Per Category", 14, currentY);
    const categoryTotalsData = [
      ["Category – Type", "Total Amount (KES)"],
      ["Gas – Retail", (stats.gas_retail_total || 0).toLocaleString()],
      ["Gas – Wholesale", (stats.gas_wholesale_total || 0).toLocaleString()],
      ["Electronics – Retail", (stats.electronics_retail_total || 0).toLocaleString()],
      ["Electronics – Wholesale", (stats.electronics_wholesale_total || 0).toLocaleString()]
    ];
    autoTable(doc, {
      startY: currentY + 5,
      head: [categoryTotalsData[0]],
      body: categoryTotalsData.slice(1),
      theme: 'grid',
      headStyles: { fillColor: [100, 100, 255] }
    });
    currentY = doc.lastAutoTable.finalY + 15;

    // New: Gas Sizes Summary (Regardless of brand)
    if (stats.gasSizeSummary?.length > 0) {
      doc.text("Gas Units Sold (By Size)", 14, currentY);
      autoTable(doc, {
        startY: currentY + 5,
        head: [['Cylinder Size', 'Total Units Sold']],
        body: stats.gasSizeSummary.map(g => [g.size, `${g.units} units`]),
        theme: 'grid',
        headStyles: { fillColor: [0, 150, 0] }
      });
      currentY = doc.lastAutoTable.finalY + 15;
    }

    // B. Gas Sold Breakdown (By Brand/Type)
    doc.text("Gas Sold Detailed Quantities", 14, currentY);
    const gasRetail = stats.gasSummary?.filter(g => g.type === 'Retail') || [];
    const gasWholesale = stats.gasSummary?.filter(g => g.type === 'Wholesale') || [];

    const gasBreakdownData = [];
    if (gasRetail.length > 0) {
      gasBreakdownData.push([{ content: 'Retail Sales', colSpan: 2, styles: { halign: 'center', fillColor: [240, 240, 240], fontStyle: 'bold' } }]);
      gasRetail.forEach(g => gasBreakdownData.push([g.size, `${g.units} units`]));
    }
    if (gasWholesale.length > 0) {
      gasBreakdownData.push([{ content: 'Wholesale Sales', colSpan: 2, styles: { halign: 'center', fillColor: [240, 240, 240], fontStyle: 'bold' } }]);
      gasWholesale.forEach(g => gasBreakdownData.push([g.size, `${g.units} units`]));
    }

    autoTable(doc, {
      startY: currentY + 5,
      head: [['Cylinder / Brand', 'Quantity Sold']],
      body: gasBreakdownData.length > 0 ? gasBreakdownData : [['No gas sold', '0 units']],
      theme: 'grid',
      headStyles: { fillColor: [0, 128, 0] }
    });
    currentY = doc.lastAutoTable.finalY + 15;

    // C. Detailed Sales Breakdown - Electronics
    const electronicsItems = stats.itemBreakdown?.filter(i => i.category === 'Electronics') || [];
    if (electronicsItems.length > 0) {
      if (currentY > 250) { doc.addPage(); currentY = 20; }
      doc.text("Electronics Sales Breakdown", 14, currentY);
      autoTable(doc, {
        startY: currentY + 5,
        head: [['Item Name', 'Units Sold']],
        body: electronicsItems.map(i => [i.name, i.quantity.toString()]),
        theme: 'striped',
        headStyles: { fillColor: [70, 70, 70] }
      });
      currentY = doc.lastAutoTable.finalY + 15;
    }

    // Bills Cleared Today
    if (stats.clearedBills?.length > 0) {
      if (currentY > 250) { doc.addPage(); currentY = 20; }
      doc.text("Bills Cleared Today", 14, currentY);
      autoTable(doc, {
        startY: currentY + 5,
        head: [['Customer', 'Date Created', 'Amount Paid (KES)']],
        body: stats.clearedBills.map(b => [b.customer_name, new Date(b.createdDate).toLocaleDateString(), b.amount.toLocaleString()]),
        theme: 'grid',
        headStyles: { fillColor: [37, 211, 102] }
      });
      currentY = doc.lastAutoTable.finalY + 15;
    }

    // Prepaid Deposits
    if (stats.prepaidDeposits?.length > 0) {
      if (currentY > 250) { doc.addPage(); currentY = 20; }
      doc.text("Prepaid Deposits (Partial Today)", 14, currentY);
      autoTable(doc, {
        startY: currentY + 5,
        head: [['Customer', 'Items', 'Deposit Paid (KES)']],
        body: stats.prepaidDeposits.map(d => [d.customer_name, d.items, d.amount.toLocaleString()]),
        theme: 'grid',
        headStyles: { fillColor: [255, 165, 0] }
      });
      currentY = doc.lastAutoTable.finalY + 15;
    }

    // Unpaid Pending Sales (No Deposit)
    const unpaidSales = stats.pendingSales?.filter(s => s.paid === 0) || [];
    if (unpaidSales.length > 0) {
      if (currentY > 250) { doc.addPage(); currentY = 20; }
      doc.text("Unpaid Pending Sales (No Deposit)", 14, currentY);
      autoTable(doc, {
        startY: currentY + 5,
        head: [['Customer', 'Amount (KES)', 'Time']],
        body: unpaidSales.map(s => [s.customer_name, s.amount.toLocaleString(), new Date(s.time).toLocaleTimeString()]),
        theme: 'grid',
        headStyles: { fillColor: [220, 20, 60] } // Crimson
      });
      currentY = doc.lastAutoTable.finalY + 15;
    }

    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Report Date: ${displayDate} | Page ${i} of ${pageCount}`, 105, 290, { align: 'center' });
    }

    doc.save(`ndovu_report_${displayDate}.pdf`);
  };

  const downloadMonthlyReportPDF = async () => {
    try {
      const monthStr = new Date().toISOString().substring(0, 7); // Current Month YYYY-MM
      const res = await axios.get(`${API_URL}/reports/monthly?month=${monthStr}`);
      const data = res.data;

      const doc = new jsPDF();
      
      // Header
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.setTextColor(40, 40, 40);
      doc.text(`MONTHLY REPORT - ${data.monthName.toUpperCase()}`, 105, 20, { align: 'center' });
      
      doc.setDrawColor(0, 0, 0);
      doc.line(20, 25, 190, 25);

      // Total Revenue
      doc.setFontSize(16);
      doc.setTextColor(0, 0, 0);
      doc.text(`Total Revenue = KES ${data.totalRevenue.toLocaleString()}`, 20, 40);

      // Gas Revenue
      doc.setFontSize(14);
      doc.text(`Gas Revenue = KES ${data.gasRevenue.toLocaleString()}`, 20, 55);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(12);
      doc.text(`   Retail Gas = KES ${data.gasRetailRevenue.toLocaleString()}`, 20, 65);
      doc.text(`   Wholesale Gas = KES ${data.gasWholesaleRevenue.toLocaleString()}`, 20, 75);

      // Electronics Revenue
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.text(`Electronics Revenue = KES ${data.electronicsRevenue.toLocaleString()}`, 20, 90);

      // Table 1: Gas Cylinders
      doc.setFontSize(14);
      doc.text("GAS CYLINDERS BREAKDOWN", 20, 110);
      
      const gasRows = [];
      const allSizes = Array.from(new Set([...Object.keys(data.gasCylindersRetail), ...Object.keys(data.gasCylindersWholesale)])).sort();
      
      let totalRetail = 0;
      let totalWholesale = 0;

      allSizes.forEach(size => {
        const retail = data.gasCylindersRetail[size] || 0;
        const wholesale = data.gasCylindersWholesale[size] || 0;
        totalRetail += retail;
        totalWholesale += wholesale;
        gasRows.push([size, retail, wholesale, retail + wholesale]);
      });

      // User requested TOTAL row
      gasRows.push([
        { content: 'TOTAL', styles: { fontStyle: 'bold' } },
        { content: totalRetail.toString(), styles: { fontStyle: 'bold' } },
        { content: totalWholesale.toString(), styles: { fontStyle: 'bold' } },
        { content: (totalRetail + totalWholesale).toString(), styles: { fontStyle: 'bold' } }
      ]);

      autoTable(doc, {
        startY: 115,
        head: [['Gas Item (Size)', 'Retail Units', 'Wholesale Units', 'Total Units']],
        body: gasRows,
        theme: 'striped',
        headStyles: { fillColor: [40, 40, 40] }
      });

      // --- New: Gas Item Size Summary (Dynamic) ---
      let summaryY = doc.lastAutoTable.finalY + 15;
      if (summaryY > 240) { doc.addPage(); summaryY = 20; }
      
      const sizeSummaries = {};
      const extractSize = (key) => {
        const match = key.match(/\(([^)]+)\)/);
        return match ? match[1] : 'Other';
      };

      Object.entries(data.gasCylindersRetail).forEach(([key, qty]) => {
        const size = extractSize(key);
        if (!sizeSummaries[size]) sizeSummaries[size] = { retail: 0, wholesale: 0 };
        sizeSummaries[size].retail += qty;
      });

      Object.entries(data.gasCylindersWholesale).forEach(([key, qty]) => {
        const size = extractSize(key);
        if (!sizeSummaries[size]) sizeSummaries[size] = { retail: 0, wholesale: 0 };
        sizeSummaries[size].wholesale += qty;
      });

      const summaryRows = Object.keys(sizeSummaries)
        .sort((a, b) => {
          const numA = parseInt(a);
          const numB = parseInt(b);
          if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
          return a.localeCompare(b);
        })
        .map(size => {
          const { retail, wholesale } = sizeSummaries[size];
          return [
            { content: `${size} - totals`, styles: { fontStyle: 'bold' } },
            retail.toString(),
            wholesale.toString(),
            (retail + wholesale).toString()
          ];
        });

      if (summaryRows.length > 0) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(40, 40, 40);
        doc.text("GAS ITEM SIZE SUMMARY", 20, summaryY);
        
        autoTable(doc, {
          startY: summaryY + 5,
          head: [['Size', 'Retail Units', 'Wholesale Units', 'Total Units']],
          body: summaryRows,
          theme: 'grid',
          headStyles: { fillColor: [240, 240, 240], textColor: 0, fontStyle: 'bold' },
          styles: { textColor: 0 }
        });
        summaryY = doc.lastAutoTable.finalY + 15;
      } else {
        summaryY = doc.lastAutoTable.finalY + 5;
      }

      // Table 2: Electronics Breakdown
      let nextY = summaryY;
      if (nextY > 240) { doc.addPage(); nextY = 20; }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.text("ELECTRONICS & ACCESSORIES BREAKDOWN", 20, nextY);

      const electronicsRows = [];
      Object.entries(data.electronics).forEach(([name, qty]) => electronicsRows.push([name, qty]));
      Object.entries(data.extensions).forEach(([name, qty]) => electronicsRows.push([name, qty]));
      Object.entries(data.woofers).forEach(([name, qty]) => electronicsRows.push([name, qty]));

      autoTable(doc, {
        startY: nextY + 5,
        head: [['Item Name', 'Quantity Sold']],
        body: electronicsRows,
        theme: 'grid',
        headStyles: { fillColor: [76, 175, 80] }
      });

      doc.save(`Monthly_Report_${data.monthName.replace(' ', '_')}.pdf`);

    } catch (err) {
      console.error("Monthly Report Error:", err);
      alert("Failed to generate monthly report. Check console for details.");
    }
  };






  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', height: '100%', overflowY: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 style={{ color: 'var(--color-gold)' }}>Admin Dashboard</h1>
        <button
          className="btn-secondary"
          onClick={() => {
            console.log("Navigating Home...");
            window.location.hash = '#/';
          }}
        >
          Back to Home
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        {['reports', 'gas_report', 'electronics_report', 'sales_history', 'stock', 'riders', 'settings'].map(tab => (
          <button
            key={tab}
            className={activeTab === tab ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setActiveTab(tab)}
            style={{ textTransform: 'capitalize' }}
          >
            {tab.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="glass-panel" style={{ padding: '2rem' }}>
        {activeTab === 'reports' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h2>Daily Operations</h2>
                <p style={{ color: '#888' }}>Report for: <span style={{ color: 'var(--color-gold)', fontWeight: 'bold' }}>{selectedDate}</span></p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <label style={{ fontSize: '0.9rem', color: '#888' }}>Select Date:</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="form-input"
                  style={{ background: '#333', border: '1px solid var(--color-gold)', color: 'white' }}
                />
              </div>
              {statusMsg && (
                <div 
                  className="glass-panel" 
                  onClick={() => setStatusMsg('')}
                  style={{ 
                    padding: '0.5rem 1rem', 
                    background: statusMsg.includes('Error') ? 'var(--color-danger)' : 'var(--color-success)', 
                    color: 'white', 
                    animation: 'fadeIn 0.3s',
                    cursor: 'pointer'
                  }}
                  title="Click to clear"
                >
                  {statusMsg}
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
              <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center' }}>
                <h3 style={{ fontSize: '1rem' }}>Cash Sales</h3>
                <div style={{ fontSize: '1.4rem', color: 'var(--color-gold)' }}>{(stats.cash || 0).toLocaleString()}</div>
              </div>
              <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center' }}>
                <h3 style={{ fontSize: '1rem' }}>M-Pesa</h3>
                <div style={{ fontSize: '1.4rem', color: '#25D366' }}>{(stats.mpesa || 0).toLocaleString()}</div>
              </div>
              <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center' }}>
                <h3 style={{ fontSize: '1rem' }}>M-Pesa P</h3>
                <div style={{ fontSize: '1.4rem', color: 'lightgreen' }}>{(stats.mpesa_p || 0).toLocaleString()}</div>
              </div>
              <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center' }}>
                <h3 style={{ fontSize: '1rem' }}>Equity</h3>
                <div style={{ fontSize: '1.4rem', color: '#A52A2A' }}>{(stats.equity || 0).toLocaleString()}</div>
              </div>
              <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center' }}>
                <h3 style={{ fontSize: '1rem' }}>Till</h3>
                <div style={{ fontSize: '1.4rem', color: '#00BFFF' }}>{(stats.till || 0).toLocaleString()}</div>
              </div>
              <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center' }}>
                <h3 style={{ fontSize: '1rem' }}>Pending</h3>
                <div style={{ fontSize: '1.4rem', color: 'orange' }}>{stats.pending_total?.toLocaleString() || 0}</div>
              </div>
            </div>

            <div style={{ textAlign: 'center', marginBottom: '1rem', fontSize: '1.2rem' }}>
              Total Revenue (Paid): <span style={{ fontWeight: 'bold' }}>KES {( (stats.cash||0) + (stats.mpesa||0) + (stats.mpesa_p || 0) + (stats.equity||0) + (stats.till||0) ).toLocaleString()}</span>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
              <button className="btn-primary" onClick={generateReport} disabled={loading}>
                {loading ? "Generating..." : "Trigger End-of-Day SMS Report"}
              </button>
              <button className="btn-secondary" onClick={downloadReportPDF}>
                Download Daily PDF Report
              </button>
              <button className="btn-primary" style={{ background: '#4CAF50' }} onClick={downloadMonthlyReportPDF}>
                Download Monthly PDF Report
              </button>
              <button className="btn-secondary" onClick={resetStats} style={{ borderColor: 'var(--color-danger)', color: 'var(--color-danger)' }}>
                {confirmReset ? "Confirm Reset?" : "Reset Today's Report"}
              </button>
              <button className="btn-secondary" onClick={fetchStats}>
                🔄 Refresh Stats
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
              {/* Bills Cleared Today */}
              <div className="glass-panel" style={{ padding: '1.5rem', borderLeft: '4px solid #25D366' }}>
                <h3>Bills Cleared (Paid Today)</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #333' }}>
                      <th style={{ padding: '0.5rem' }}>Customer</th>
                      <th style={{ padding: '0.5rem' }}>Created</th>
                      <th style={{ padding: '0.5rem' }}>Paid</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.clearedBills?.length > 0 ? stats.clearedBills.map((b, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #222' }}>
                        <td style={{ padding: '0.5rem' }}>{b.customer_name}</td>
                        <td style={{ padding: '0.5rem', fontSize: '0.8rem' }}>{new Date(b.createdDate).toLocaleDateString()}</td>
                        <td style={{ padding: '0.5rem' }}>{b.amount.toLocaleString()}</td>
                      </tr>
                    )) : <tr><td colSpan="3" style={{ padding: '1rem', textAlign: 'center', color: '#666' }}>No legacy bills cleared</td></tr>}
                  </tbody>
                </table>
              </div>

              {/* Prepaid Deposits Today */}
              <div className="glass-panel" style={{ padding: '1.5rem', borderLeft: '4px solid orange' }}>
                <h3>Prepaid Deposits (Partial Payments)</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #333' }}>
                      <th style={{ padding: '0.5rem' }}>Customer</th>
                      <th style={{ padding: '0.5rem' }}>Items</th>
                      <th style={{ padding: '0.5rem' }}>Paid</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.prepaidDeposits?.length > 0 ? stats.prepaidDeposits.map((d, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #222' }}>
                        <td style={{ padding: '0.5rem' }}>{d.customer_name}</td>
                        <td style={{ padding: '0.5rem', fontSize: '0.8rem' }}>{d.items}</td>
                        <td style={{ padding: '0.5rem' }}>{d.amount.toLocaleString()}</td>
                      </tr>
                    )) : <tr><td colSpan="3" style={{ padding: '1rem', textAlign: 'center', color: '#666' }}>No deposits today</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              {/* Retail Items Breakdown */}
              <div className="glass-panel" style={{ padding: '1.5rem' }}>
                <h3>Retail Sales Items</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #333' }}>
                      <th style={{ padding: '0.5rem' }}>Item</th>
                      <th style={{ padding: '0.5rem' }}>Units</th>
                      <th style={{ padding: '0.5rem' }}>Total (KES)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.itemBreakdown?.filter(i => i.sale_context === 'Retail').length > 0 ? (
                      stats.itemBreakdown.filter(i => i.sale_context === 'Retail').map((item, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #222' }}>
                          <td style={{ padding: '0.5rem' }}>{item.name}</td>
                          <td style={{ padding: '0.5rem' }}>{item.quantity}</td>
                          <td style={{ padding: '0.5rem' }}>{item.total.toLocaleString()}</td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan="3" style={{ padding: '1rem', textAlign: 'center', color: '#666' }}>No retail sales</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Wholesale Items Breakdown */}
              <div className="glass-panel" style={{ padding: '1.5rem' }}>
                <h3>Wholesale Sales Items</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #333' }}>
                      <th style={{ padding: '0.5rem' }}>Item</th>
                      <th style={{ padding: '0.5rem' }}>Units</th>
                      <th style={{ padding: '0.5rem' }}>Total (KES)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.itemBreakdown?.filter(i => i.sale_context === 'Wholesale').length > 0 ? (
                      stats.itemBreakdown.filter(i => i.sale_context === 'Wholesale').map((item, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #222' }}>
                          <td style={{ padding: '0.5rem' }}>{item.name}</td>
                          <td style={{ padding: '0.5rem' }}>{item.quantity}</td>
                          <td style={{ padding: '0.5rem' }}>{item.total.toLocaleString()}</td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan="3" style={{ padding: '1rem', textAlign: 'center', color: '#666' }}>No wholesale sales</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '1.5rem', marginTop: '1.5rem' }}>
              {/* Gas Summary UI */}
              <h3>Gas Type Summary (Total Move)</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
                {stats.gasSummary?.length > 0 ? (
                  stats.gasSummary.map((g, i) => (
                    <div key={i} className="glass-panel" style={{ padding: '1rem', textAlign: 'center', borderBottom: '2px solid var(--color-gold)' }}>
                      <div style={{ fontSize: '0.9rem', color: '#aaa' }}>{g.size}</div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{g.units} Units</div>
                    </div>
                  ))
                ) : (
                  <div style={{ color: '#666', textAlign: 'center', gridColumn: '1 / -1' }}>No gas sold</div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'sales_history' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2>Sales History</h2>
              <div style={{ display: 'flex', background: '#333', borderRadius: '8px', padding: '4px' }}>
                <button
                  onClick={() => setViewMode('recent')}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '6px',
                    border: 'none',
                    background: viewMode === 'recent' ? 'var(--color-gold)' : 'transparent',
                    color: viewMode === 'recent' ? 'black' : 'white',
                    cursor: 'pointer',
                    fontWeight: 'bold'
                  }}
                >
                  Recent
                </button>
                <button
                  onClick={() => setViewMode('pending')}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '6px',
                    border: 'none',
                    background: viewMode === 'pending' ? 'var(--color-gold)' : 'transparent',
                    color: viewMode === 'pending' ? 'black' : 'white',
                    cursor: 'pointer',
                    fontWeight: 'bold'
                  }}
                >
                  All Pending
                </button>
              </div>
            </div>
            <div style={{ overflowX: 'auto', marginTop: '1rem' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #333' }}>
                    <th style={{ padding: '1rem' }}>Date</th>
                    <th style={{ padding: '1rem' }}>Total</th>
                    <th style={{ padding: '1rem' }}>Method</th>
                    <th style={{ padding: '1rem' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.isArray(salesHistory) && salesHistory.map(sale => (
                    <tr key={sale.id} style={{ borderBottom: '1px solid #222', background: sale.status === 'Pending' ? 'rgba(255,165,0,0.1)' : 'transparent' }}>
                      <td style={{ padding: '1rem' }}>
                        {new Date(sale.createdAt).toLocaleString()}
                        {sale.status === 'Pending' && <div style={{ color: 'orange', fontSize: '0.8rem' }}>PENDING - {sale.customer_name}</div>}
                      </td>
                      <td style={{ padding: '1rem' }}>{sale.total_amount.toLocaleString()}</td>
                      <td style={{ padding: '1rem' }}>
                        {sale.payment_method}
                        {sale.status === 'Pending' && sale.total_amount > (sale.cash_amount + sale.mpesa_amount + (sale.mpesa_p_amount || 0) + sale.equity_amount + (sale.till_amount || 0)) && (
                          <div style={{ fontSize: '0.8rem', color: '#888' }}>
                            (Partially Paid: {(sale.cash_amount + sale.mpesa_amount + (sale.mpesa_p_amount || 0) + sale.equity_amount + (sale.till_amount || 0)).toLocaleString()})
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '1rem', display: 'flex', gap: '0.5rem' }}>
                        <button onClick={() => printReceipt(sale)} className="btn-secondary" style={{ padding: '0.5rem' }}>Print</button>
                        {sale.status === 'Pending' && (
                          <button onClick={() => setClearSale(sale)} className="btn-primary" style={{ padding: '0.5rem', fontSize: '0.8rem', background: 'green' }}>✓ Clear</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'stock' && (
          <div>
            <h2>Stock Management</h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
              {/* Add New Product */}
              <div className="glass-panel" style={{ padding: '1.5rem', height: 'fit-content' }}>
                <h3 style={{ marginBottom: '1rem', color: 'var(--color-gold)' }}>Add New Product</h3>
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.target);
                  const payload = {
                    name: formData.get('name'),
                    category: formData.get('category'),
                    size: formData.get('size'),
                    stock_qty: formData.get('stock_qty'),
                    price_retail: formData.get('price_retail'),
                    price_wholesale: formData.get('price_wholesale'),
                    stock_alert_level: formData.get('stock_alert_level')
                  };
                  axios.post(`${API_URL}/products`, payload)
                    .then(() => {
                      e.target.reset();
                      refreshData();
                      fetchStats(); // Update stats grid too
                      setStatusMsg("Product added successfully!");
                      setTimeout(() => setStatusMsg(''), 3000);
                    })
                    .catch(err => setStatusMsg("Error: " + (err.response?.data?.error || err.message)));
                }} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

                  <input name="name" placeholder="Product Name (e.g. K-Gas)" required className="form-input" />

                  <select name="category" required className="form-input">
                    <option value="">Select Category</option>
                    <option value="Gas">Gas</option>
                    <option value="Electronics">Electronics</option>
                  </select>

                  <input name="size" placeholder="Size (e.g. 6kg) - Optional" className="form-input" />

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <input name="stock_qty" type="number" placeholder="Qty" required className="form-input" />
                    <input name="stock_alert_level" type="number" placeholder="Alert Lvl" defaultValue="5" className="form-input" />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <input name="price_retail" type="number" placeholder="Retail Price" required className="form-input" />
                    <input name="price_wholesale" type="number" placeholder="Wholesale Price" required className="form-input" />
                  </div>

                  <button type="submit" className="btn-primary">Add Product</button>
                </form>
              </div>

              {/* Stock Table */}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #333' }}>
                      <th style={{ padding: '1rem' }}>Product</th>
                      <th style={{ padding: '1rem' }}>Qty</th>
                      <th style={{ padding: '1rem' }}>Retail</th>
                      <th style={{ padding: '1rem' }}>Wholesale</th>
                      <th style={{ padding: '1rem' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(p => (
                      <StockRow key={p.id} product={p} updateProduct={updateProduct} refreshData={refreshData} />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'gas_report' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <h2>Monthly Gas Cylinder Report</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <label>Select Month:</label>
                <input
                  type="month"
                  value={stats.reportMonth || new Date().toISOString().substring(0, 7)}
                  onChange={(e) => fetchGasReport(e.target.value)}
                  className="form-input"
                  style={{ background: '#333', border: '1px solid var(--color-gold)', color: 'white' }}
                />
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--color-gold)', color: 'var(--color-gold)' }}>
                    <th style={{ padding: '1rem' }}>Cylinder Type/Brand</th>
                    <th style={{ padding: '1rem' }}>Quantity Sold</th>
                    <th style={{ padding: '1rem' }}>Revenue (KES)</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.gasReport?.items?.length > 0 ? stats.gasReport.items.map((item, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #222' }}>
                      <td style={{ padding: '1rem' }}>{item.name} {item.size && `(${item.size})`}</td>
                      <td style={{ padding: '1rem', fontWeight: 'bold' }}>{item.quantity}</td>
                      <td style={{ padding: '1rem' }}>{item.revenue.toLocaleString()}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan="3" style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>No gas sales recorded for this month</td></tr>
                  )}
                </tbody>
                {stats.gasReport?.items?.length > 0 && (
                   <tfoot>
                     <tr style={{ background: 'rgba(212, 175, 55, 0.1)', fontWeight: 'bold' }}>
                       <td style={{ padding: '1rem' }}>TOTAL</td>
                       <td style={{ padding: '1rem' }}>{stats.gasReport.totalQuantity}</td>
                       <td style={{ padding: '1rem' }}>{stats.gasReport.totalRevenue.toLocaleString()}</td>
                     </tr>
                   </tfoot>
                )}
              </table>
            </div>
          </div>
        )}

        {activeTab === 'electronics_report' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <h2>Monthly Electronics Report</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <label>Select Month:</label>
                <input
                  type="month"
                  value={stats.reportMonth || new Date().toISOString().substring(0, 7)}
                  onChange={(e) => fetchElectronicsReport(e.target.value)}
                  className="form-input"
                  style={{ background: '#333', border: '1px solid var(--color-gold)', color: 'white' }}
                />
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--color-gold)', color: 'var(--color-gold)' }}>
                    <th style={{ padding: '1rem' }}>Electronic Item</th>
                    <th style={{ padding: '1rem' }}>Quantity Sold</th>
                    <th style={{ padding: '1rem' }}>Total Revenue (KES)</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.electronicsReport?.items?.length > 0 ? stats.electronicsReport.items.map((item, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #222' }}>
                      <td style={{ padding: '1rem' }}>{item.name}</td>
                      <td style={{ padding: '1rem', fontWeight: 'bold' }}>{item.quantity}</td>
                      <td style={{ padding: '1rem' }}>{item.revenue.toLocaleString()}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan="3" style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>No electronics sales recorded for this month</td></tr>
                  )}
                </tbody>
                {stats.electronicsReport?.items?.length > 0 && (
                   <tfoot>
                     <tr style={{ background: 'rgba(212, 175, 55, 0.1)', fontWeight: 'bold' }}>
                       <td style={{ padding: '1rem' }}>TOTAL</td>
                       <td style={{ padding: '1rem' }}>{stats.electronicsReport.totalQuantity}</td>
                       <td style={{ padding: '1rem' }}>{stats.electronicsReport.totalRevenue.toLocaleString()}</td>
                     </tr>
                   </tfoot>
                )}
              </table>
            </div>
          </div>
        )}

        {activeTab === 'riders' && (
          <div>
            <h2>Rider Management</h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginTop: '1rem' }}>
              {/* List */}
              <div>
                <h3>Active Riders</h3>
                <ul style={{ listStyle: 'none', marginTop: '1rem' }}>
                  {riders.map(r => (
                    <li key={r.id} style={{ padding: '1rem', background: 'rgba(255,255,255,0.05)', marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderRadius: '8px' }}>
                      <div>
                        <div style={{ fontWeight: 'bold' }}>{r.name}</div>
                        <div style={{ fontSize: '0.9rem', color: '#888' }}>{r.phone}</div>
                      </div>
                      <button onClick={() => removeRider(r.id)} style={{ color: 'var(--color-danger)', background: 'none' }}>Remove</button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Add New */}
              <div>
                <h3>Add New Rider</h3>
                <form onSubmit={addRider} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
                  <input name="name" placeholder="Rider Name" required className="form-input" />
                  <input name="phone" placeholder="Phone Number" required className="form-input" />
                  <button type="submit" className="btn-primary">Add Rider</button>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>

      {clearSale && (
        <ClearSaleModal
          sale={clearSale}
          onClose={() => setClearSale(null)}
          onClear={(id, method, amount) => {
            const clearPayload = {
              payment_method: method,
              cash_amount: method === 'Cash' ? amount : 0,
              mpesa_amount: method === 'M-Pesa' ? amount : 0,
              mpesa_p_amount: method === 'M-Pesa P' ? amount : 0,
              equity_amount: method === 'Equity Paybill' ? amount : 0,
              till_amount: method === 'Till Number' ? amount : 0,
            };

            axios.post(`${API_URL}/sales/${id}/clear`, clearPayload)
              .then(() => {
                setStatusMsg("Sale Cleared!");
                setTimeout(() => setStatusMsg(''), 3000);
                setClearSale(null);
                refreshData();
                fetchStats();
              })
              .catch(err => {
                setStatusMsg("Error: " + err.message);
                setClearSale(null);
              });
          }}
        />
      )}

      {activeTab === 'settings' && (
        <div>
          <h2>Admin Settings</h2>
          <p style={{ color: '#888', marginBottom: '2rem' }}>Update credentials for {user?.username}</p>

          <form onSubmit={(e) => {
            e.preventDefault();
            const newUsername = e.target.username.value;
            const newPassword = e.target.password.value;

            if (!newUsername && !newPassword) return;

            axios.put(`${API_URL}/users/me`, { username: newUsername, password: newPassword })
              .then(res => {
                setStatusMsg("Credentials updated! Logging out...");
                setTimeout(() => window.location.reload(), 2000);
              })
              .catch(err => setStatusMsg("Error: " + (err.response?.data?.error || err.message)));
          }} style={{ maxWidth: '400px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label>New Username</label>
              <input name="username" placeholder={user?.username} className="form-input" />
            </div>
            <div>
              <label>New Password</label>
              <input name="password" type="password" placeholder="Leave blank to keep current" className="form-input" />
            </div>
            <button type="submit" className="btn-primary">Update Profile</button>
          </form>
        </div>
      )}
    </div>
  );
};

/* --- MAIN APP --- */
function App() {
  const [products, setProducts] = useState([]);
  const [riders, setRiders] = useState([]);
  const [salesHistory, setSalesHistory] = useState([]);
  const [cart, setCart] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [stats, setStats] = useState({
    total: 0, cash: 0, mpesa: 0, mpesa_p: 0, equity: 0, till: 0, count: 0,
    gasSummary: [], itemBreakdown: [],
    pendingSales: [], clearedBills: [], prepaidDeposits: [],
    gasReport: { items: [], totalQuantity: 0, totalRevenue: 0 },
    electronicsReport: { items: [], totalQuantity: 0, totalRevenue: 0 },
    reportMonth: new Date().toISOString().substring(0, 7)
  });
  const [statusMsg, setStatusMsg] = useState('');

  // Sales View Mode
  const [viewMode, setViewMode] = useState('recent'); // 'recent' | 'pending'

  // Auth State
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null);

  const fetchGasReport = (monthStr) => {
    if (!token) return;
    const targetMonth = monthStr || stats.reportMonth;
    axios.get(`${API_URL}/reports/gas-cylinders?month=${targetMonth}`)
      .then(res => setStats(prev => ({ ...prev, gasReport: res.data, reportMonth: targetMonth })))
      .catch(err => console.error("Gas Report Error:", err));
  };

  const fetchElectronicsReport = (monthStr) => {
    if (!token) return;
    const targetMonth = monthStr || stats.reportMonth;
    axios.get(`${API_URL}/reports/electronics?month=${targetMonth}`)
      .then(res => setStats(prev => ({ ...prev, electronicsReport: res.data, reportMonth: targetMonth })))
      .catch(err => console.error("Electronics Report Error:", err));
  };

  const fetchStats = (dateStr) => {
    if (!token) return;
    const targetDate = dateStr || selectedDate;
    axios.get(`${API_URL}/reports/today?date=${targetDate}`)
      .then(res => setStats(prev => ({ ...prev, ...res.data })))
      .catch(err => {
        console.error("Stats Fetch Error:", err);
        if (err.response?.status === 401 || err.response?.status === 403) {
          logout();
        }
      });
  };

  /* --- DATA FETCHING --- */
  const fetchSales = (dateStr) => {
    if (!token) return;
    const targetDate = dateStr || selectedDate;
    let query = `?limit=100`;
    if (viewMode === 'pending') {
      query = `?status=Pending&limit=500`;
    } else {
      query = `?date=${targetDate}&limit=100`;
    }

    axios.get(`${API_URL}/sales${query}`)
      .then(res => {
        setSalesHistory(res.data);
      })
      .catch(err => {
        if (err.response?.status === 401 || err.response?.status === 403) logout();
      });
  };

  const refreshData = () => {
    if (!token) return;
    fetchStats();
    axios.get(`${API_URL}/products`)
      .then(res => setProducts(res.data))
      .catch(err => {
        console.error("Products Fetch Error:", err);
        if (err.response?.status === 401 || err.response?.status === 403) {
          logout();
        }
      });
    axios.get(`${API_URL}/riders`)
      .then(res => {
        setRiders(res.data);
      })
      .catch(err => {
        if (err.response?.status === 401 || err.response?.status === 403) logout();
      });

    fetchSales();
  };

  useEffect(() => {
    refreshData();

    // Background refresh every 5 minutes
    const interval = setInterval(() => {
      console.log("Auto-refreshing data...");
      refreshData();
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [token]);

  // ViewMode change effect
  useEffect(() => {
    if (token) fetchSales();
  }, [viewMode]);

  // Midnight reset check
  useEffect(() => {
    let lastDate = new Date().toDateString();
    const dateCheckInterval = setInterval(() => {
      const currentDate = new Date().toDateString();
      if (currentDate !== lastDate) {
        console.log("Date changed! Resetting daily stats.");
        lastDate = currentDate;
        refreshData();
      }
    }, 60 * 1000);

    return () => clearInterval(dateCheckInterval);
  }, []);

  const login = (newToken, newUser) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setAuthToken(newToken);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setAuthToken(null);
  };

  const updateProduct = (id, field, value) => {
    const product = products.find(p => p.id === id);
    const updated = { ...product, [field]: value === '' ? '' : (parseInt(value) || 0) };

    // Optimistic update
    setProducts(prev => prev.map(p => p.id === id ? updated : p));

    if (value !== '') {
      axios.put(`${API_URL}/products/${id}`, updated)
        .then(() => refreshData())
        .catch(err => {
          console.error(err);
          refreshData(); // Revert
        });
    }
  };

  const addRider = (e) => {
    e.preventDefault();
    const name = e.target.name.value;
    const phone = e.target.phone.value;
    if (!name || !phone) return;

    axios.post(`${API_URL}/riders`, { name, phone })
      .then(() => {
        e.target.reset();
        refreshData();
        setStatusMsg("Rider added successfully!");
        setTimeout(() => setStatusMsg(''), 3000);
      })
      .catch(err => setStatusMsg("Error: " + (err.response?.data?.error || err.message)));
  };

  const removeRider = (id) => {
    axios.put(`${API_URL}/riders/${id}`, { active: 0 })
      .then(() => refreshData());
  };

  // Cart Actions
  // Cart Actions
  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1, price: product.price }];
    });
  };

  const removeFromCart = (index) => {
    setCart(prev => prev.filter((_, i) => i !== index));
  };

  const resetCart = () => setCart([]);

  if (!token) {
    return <Login onLogin={login} />;
  }

  return (
    <Router>
      <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Routes>
          <Route path="/" element={
            <div style={{ position: 'relative', height: '100%' }}>
              <div style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 100 }}>
                <button className="btn-secondary" onClick={logout} style={{ fontSize: '0.8rem' }}>LOGOUT {user?.username}</button>
              </div>
              {statusMsg && (
                <div style={{ position: 'absolute', top: '20px', left: '50%', transform: 'translateX(-50%)', zIndex: 1000 }}>
                  <div className="glass-panel" style={{ padding: '0.75rem 1.5rem', background: statusMsg.includes('Error') ? 'var(--color-danger)' : 'var(--color-success)', color: 'white', fontWeight: 'bold', boxShadow: '0 4px 20px rgba(0,0,0,0.5)', animation: 'fadeIn 0.3s' }}>
                    {statusMsg}
                  </div>
                </div>
              )}
              <Home />
            </div>
          } />

          <Route path="/gas" element={
            <POSScreen
              title="GAS"
              category="Gas"
              products={products}
              riders={riders}
              cart={cart}
              addToCart={addToCart}
              removeFromCart={removeFromCart}
              resetCart={resetCart}
              statusMsg={statusMsg}
              setStatusMsg={setStatusMsg}
              refreshData={refreshData}
            />
          } />

          <Route path="/electronics" element={
            <POSScreen
              title="ELECTRONICS"
              category="Electronics"
              products={products}
              riders={riders}
              cart={cart}
              addToCart={addToCart}
              removeFromCart={removeFromCart}
              resetCart={resetCart}
              statusMsg={statusMsg}
              setStatusMsg={setStatusMsg}
              refreshData={refreshData}
            />
          } />

          <Route path="/dashboard" element={
            <Dashboard
              products={products}
              riders={riders}
              salesHistory={salesHistory}
              refreshData={refreshData}
              fetchStats={fetchStats}
              stats={stats}
              updateProduct={updateProduct}
              addRider={addRider}
              removeRider={removeRider}
              user={user}
              statusMsg={statusMsg}
              setStatusMsg={setStatusMsg}
              viewMode={viewMode}
              setViewMode={setViewMode}
              selectedDate={selectedDate}
              setSelectedDate={setSelectedDate}
              fetchSales={fetchSales}
              fetchGasReport={fetchGasReport}
              fetchElectronicsReport={fetchElectronicsReport}
            />
          } />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
