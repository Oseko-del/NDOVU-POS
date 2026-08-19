import React from 'react';
import { Trash2 } from 'lucide-react';

const CartSidebar = ({ cartItems, onRemoveItem, onCheckout, total }) => {
    return (
        <div className="glass-panel" style={{
            width: '350px',
            display: 'flex',
            flexDirection: 'column',
            padding: '1.5rem',
            flexShrink: 0
        }}>
            <h2 style={{ marginBottom: '1rem', color: 'var(--color-gold)' }}>Current Order</h2>

            {/* Cart Items List */}
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                {cartItems.length === 0 ? (
                    <p style={{ color: '#666', textAlign: 'center', marginTop: '2rem' }}>Cart is empty</p>
                ) : (
                    cartItems.map((item, index) => (
                        <div key={index} style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            paddingBottom: '0.8rem',
                            borderBottom: '1px solid rgba(255,255,255,0.05)'
                        }}>
                            <div>
                                <div style={{ fontWeight: '500' }}>{item.name} {item.size && `(${item.size})`}</div>
                                <div style={{ fontSize: '0.85rem', color: '#888' }}>
                                    {item.quantity} x {item.price.toLocaleString()}
                                </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <span style={{ fontWeight: 'bold' }}>{(item.price * item.quantity).toLocaleString()}</span>
                                <button onClick={() => onRemoveItem(index)} style={{ color: 'var(--color-danger)', background: 'none' }}>
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Summary Section */}
            <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', fontWeight: 'bold', marginBottom: '1rem' }}>
                    <span>Total</span>
                    <span className="text-gold">KES {total.toLocaleString()}</span>
                </div>

                <button
                    className="btn-primary"
                    style={{ width: '100%' }}
                    disabled={cartItems.length === 0}
                    onClick={onCheckout}
                >
                    Proceed to Payment
                </button>
            </div>
        </div>
    );
};

export default CartSidebar;
