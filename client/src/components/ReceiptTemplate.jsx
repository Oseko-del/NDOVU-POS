import React, { forwardRef } from 'react';

const ReceiptTemplate = forwardRef(({ sale }, ref) => {
    if (!sale) return null;

    return (
        <div ref={ref} style={{ padding: '20px', fontFamily: 'monospace', width: '300px', fontSize: '12px', color: '#000', backgroundColor: '#fff' }}>
            <div style={{ textAlign: 'center', marginBottom: '10px' }}>
                <h2 style={{ margin: '0 0 5px 0', fontSize: '16px' }}>NDOVU GAS & ELECTRONICS</h2>
                <div>Tel: 0769 572 119</div>
                <div>Ndovu POS System</div>
            </div>

            <div style={{ borderBottom: '1px dashed #000', marginBottom: '10px' }}></div>

            <div style={{ marginBottom: '10px' }}>
                <div>Date: {new Date(sale.createdAt).toLocaleString()}</div>
                <div>Receipt #: {sale.id?.slice(-6).toUpperCase()}</div>
                <div>Mode: {sale.payment_method}</div>
            </div>

            <div style={{ borderBottom: '1px dashed #000', marginBottom: '10px' }}></div>

            <table style={{ width: '100%', textAlign: 'left', marginBottom: '10px' }}>
                <thead>
                    <tr>
                        <th style={{ width: '50%' }}>Item</th>
                        <th style={{ width: '20%', textAlign: 'right' }}>Qty</th>
                        <th style={{ width: '30%', textAlign: 'right' }}>Amt</th>
                    </tr>
                </thead>
                <tbody>
                    {sale.items.map((item, idx) => (
                        <tr key={idx}>
                            <td>{item.name} {item.size && `(${item.size})`}</td>
                            <td style={{ textAlign: 'right' }}>{item.quantity}</td>
                            <td style={{ textAlign: 'right' }}>{(item.price * item.quantity).toLocaleString()}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div style={{ borderBottom: '1px dashed #000', marginBottom: '10px' }}></div>

            {(() => {
                const subtotal = sale.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
                const discount = subtotal - sale.total_amount;

                return (
                    <>
                        {discount > 0 && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '5px', color: '#444' }}>
                                <span>Subtotal</span>
                                <span>KES {subtotal.toLocaleString()}</span>
                            </div>
                        )}
                        {discount > 0 && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '5px', fontStyle: 'italic' }}>
                                <span>Discount / Bargain</span>
                                <span>- KES {discount.toLocaleString()}</span>
                            </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '14px' }}>
                            <span>TOTAL PAID</span>
                            <span>KES {sale.total_amount.toLocaleString()}</span>
                        </div>
                    </>
                );
            })()}

            <div style={{ marginTop: '5px', fontSize: '11px' }}>
                {sale.cash_amount > 0 && <div>Cash: {sale.cash_amount.toLocaleString()}</div>}
                {sale.mpesa_p_amount > 0 && <div>M-Pesa P: {sale.mpesa_p_amount.toLocaleString()}</div>}
                {sale.equity_amount > 0 && <div>Equity: {sale.equity_amount.toLocaleString()}</div>}
                {sale.till_amount > 0 && <div>Till Number: {sale.till_amount.toLocaleString()}</div>}
            </div>

            {sale.rider_id && (
                <div style={{ marginTop: '10px', fontStyle: 'italic', borderTop: '1px solid #eee', paddingTop: '5px' }}>
                    <div style={{ fontWeight: 'bold' }}>Delivery Driver:</div>
                    <div>{sale.rider_name} ({sale.rider_phone})</div>
                </div>
            )}

            <div style={{ marginTop: '20px', textAlign: 'center' }}>
                <div>Thank You!</div>
                <div>Karibu Tena.</div>
            </div>
        </div>
    );
});

export default ReceiptTemplate;
