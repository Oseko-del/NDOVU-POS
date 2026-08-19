import React, { useState, useEffect } from 'react';
import { X, User, Phone, CheckCircle } from 'lucide-react';

const PaymentModal = ({ total, onClose, onConfirm, riders }) => {
    // State
    const [isDelivery, setIsDelivery] = useState(false);
    const [isPending, setIsPending] = useState(false); // New Pending State

    const [customerPhone, setCustomerPhone] = useState('');
    const [customerName, setCustomerName] = useState(''); // New Customer Name
    const [selectedRider, setSelectedRider] = useState('');

    const [cashAmount, setCashAmount] = useState('');
    const [mpesaAmount, setMpesaAmount] = useState('');
    const [mpesaPAmount, setMpesaPAmount] = useState('');
    const [equityAmount, setEquityAmount] = useState('');
    const [tillAmount, setTillAmount] = useState('');
    const [errorMessage, setErrorMessage] = useState('');

    // Effects
    useEffect(() => {
        // Default to full cash
        setCashAmount(total.toString());
        setMpesaAmount('');
        setMpesaPAmount('');
        setEquityAmount('');
        setTillAmount('');
    }, [total]);

    // Handlers
    const handleConfirm = () => {
        const cash = parseInt(cashAmount) || 0;
        const mpesa = parseInt(mpesaAmount) || 0;
        const mpesaP = parseInt(mpesaPAmount) || 0;
        const equity = parseInt(equityAmount) || 0;
        const till = parseInt(tillAmount) || 0;

        const paidTotal = cash + mpesa + mpesaP + equity + till;

        // Validation
        if (!isPending && paidTotal === 0) {
            setErrorMessage("Please enter at least one payment amount.");
            return;
        }

        // Bargain Logic: If paid < total and NOT pending, we confirm if they want to accept as full payment (Bargain)
        let finalStatus = isPending ? 'Pending' : 'Paid';
        let finalTotal = total;

        if (!isPending && paidTotal < total) {
            // It's a bargain or partial payment intended as full?
            // User needs to explicitly click "Accept as Full Payment" which we handle by passing a flag or checking button clicked?
            // Actually, let's treat the 'paidTotal' as the NEW 'total_amount' if it's a bargain.
            // But wait, if they made a mistake we don't want to lose money.
            // Let's rely on the button clicked.
            // I'll add a separate button for "ACCEPT BARGAIN" in the UI. 
            // Here we assume if they clicked the main "CONFIRM PAYMENT" button, and it's less, we might block or ask.
            // Let's BLOCK here if it's less, unless a specific "isBargain" state is set.
            // But to keep it simple: The UI will show two buttons if Paid < Total: "Mark as Pending (Credit)" OR "Accept as Full Payment (Discount)"
            // So this handler needs to know which action.
            // Let's assume we pass an arg to handleConfirm.
        }

        if (isDelivery && (!customerPhone || !selectedRider)) {
            setErrorMessage("Please select a Rider and enter Customer Phone for delivery.");
            return;
        }

        if (isPending && !customerName) {
            setErrorMessage("Customer Name is required for Pending/Credit sales.");
            return;
        }

        setErrorMessage('');

        // Determine Payment Method String
        let methodStr = isPending ? 'Pending' : 'Cash'; // Default
        if (isPending) {
            // specific logic for Pending with partial?
            let methods = [];
            if (cash > 0) methods.push('Cash');
            if (mpesa > 0) methods.push('M-Pesa');
            if (methods.length > 0) methodStr = `Pending (${methods.join('+')})`;
        }

        if (!isPending || (cash + mpesa + mpesaP + equity + till > 0)) {
            let methods = [];
            if (cash > 0) methods.push('Cash');
            if (mpesa > 0) methods.push('M-Pesa');
            if (mpesaP > 0) methods.push('M-Pesa P');
            if (equity > 0) methods.push('Equity Paybill');
            if (till > 0) methods.push('Till Number');
            methodStr = methods.length > 1 ? `Split (${methods.join('+')})` : (methods[0] || 'Cash');
        }

        const selectedRiderObj = riders.find(r => r.id === selectedRider);

        onConfirm({
            payment_method: methodStr,
            cash_amount: cash,
            mpesa_amount: mpesa,
            mpesa_p_amount: mpesaP,
            equity_amount: equity,
            till_amount: till,
            total_amount: isPending ? total : paidTotal, // If pending, total remains cart total. If Paid (Bargain), total is what they paid.
            is_delivery: isDelivery,
            customer_phone: customerPhone,
            rider_id: selectedRider,
            rider_name: selectedRiderObj?.name,
            rider_phone: selectedRiderObj?.phone,
            status: isPending ? 'Pending' : 'Paid',
            customer_name: customerName
        });
    };

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.8)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1000
        }}>
            <div className="glass-panel" style={{ width: '500px', padding: '2rem', maxHeight: '90vh', overflowY: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                    <h2 style={{ color: 'var(--color-gold)' }}>Complete Sale</h2>
                    <button onClick={onClose} style={{ background: 'none', color: '#fff' }}><X /></button>
                </div>

                {/* 1. Order Details */}
                <div style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
                    <span style={{ fontSize: '0.9rem', color: '#888' }}>Total Payable</span>
                    <div style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>KES {total.toLocaleString()}</div>
                </div>

                {/* Error Message Section */}
                {errorMessage && (
                    <div style={{
                        background: 'rgba(255, 0, 0, 0.1)',
                        border: '1px solid var(--color-danger)',
                        color: 'var(--color-danger)',
                        padding: '1rem',
                        borderRadius: '8px',
                        marginBottom: '1.5rem',
                        fontSize: '0.9rem',
                        textAlign: 'center'
                    }}>
                        {errorMessage}
                    </div>
                )}

                {/* Toggles: Delivery & Pending */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                    {/* Delivery Toggle */}
                    <button
                        className={!isDelivery ? 'btn-secondary' : 'btn-primary'}
                        onClick={() => setIsDelivery(!isDelivery)}
                        style={{ border: isDelivery ? '2px solid white' : 'none' }}
                    >
                        {isDelivery ? '🚚 Delivery ON' : '🚚 Delivery OFF'}
                    </button>

                    {/* Pending Toggle */}
                    <button
                        className={!isPending ? 'btn-secondary' : 'btn-primary'}
                        onClick={() => {
                            setIsPending(!isPending);
                            // Do NOT clear amounts. Allow deposits.
                        }}
                        style={{ background: isPending ? 'var(--color-warning)' : '', color: isPending ? 'black' : 'white' }}
                    >
                        {isPending ? '⏳ Pending ON' : '⏳ Pending OFF'}
                    </button>
                </div>

                {/* Delivery Details */}
                {isDelivery && (
                    <div style={{ background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem' }}>Customer Phone *</label>
                        <input
                            type="text"
                            placeholder="Enter Customer Phone"
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value.replace(/[^0-9]/g, ''))}
                            onKeyDown={(e) => e.stopPropagation()}
                            className="form-input"
                            style={{ width: '100%', marginBottom: '1rem' }}
                        />

                        <label style={{ display: 'block', marginBottom: '0.5rem' }}>Assign Rider *</label>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                            {riders.map(rider => (
                                <button
                                    key={rider.id}
                                    style={{
                                        padding: '0.5rem',
                                        border: selectedRider === rider.id ? '2px solid var(--color-gold)' : '1px solid #444',
                                        background: selectedRider === rider.id ? 'rgba(212, 175, 55, 0.2)' : 'transparent',
                                        color: 'white',
                                        borderRadius: '4px'
                                    }}
                                    onClick={() => setSelectedRider(rider.id)}
                                >
                                    {rider.name}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Pending Details */}
                {isPending && (
                    <div style={{ background: 'rgba(255, 165, 0, 0.1)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', border: '1px solid orange' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', color: 'orange' }}>Customer Name (Required for Credit) *</label>
                        <div style={{ fontSize: '0.8rem', color: '#ccc', marginBottom: '0.5rem' }}>
                            You can also enter a <b>Deposit Amount</b> below (e.g. Cash 200) to record a partial payment.
                        </div>
                        <input
                            type="text"
                            placeholder="Enter Name (e.g. John Doe)"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            onKeyDown={(e) => e.stopPropagation()}
                            className="form-input"
                            style={{ width: '100%' }}
                            autoFocus
                        />
                    </div>
                )}

                {/* Payment Methods */}
                <div style={{ marginBottom: '1.5rem' }}>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>
                        {isPending ? 'Deposit Details (Partial Payment)' : 'Payment Split'}
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {/* Cash */}
                        <div>
                            <label style={{ display: 'flex', justifyContent: 'space-between' }}><span>Cash</span><span>KES</span></label>
                            <input type="text" value={cashAmount} onChange={(e) => setCashAmount(e.target.value.replace(/[^0-9]/g, ''))} onKeyDown={(e) => e.stopPropagation()} className="form-input" style={{ fontSize: '1.1rem', border: isPending && cashAmount ? '2px solid orange' : '' }} placeholder="0" />
                        </div>
                        {/* M-Pesa */}
                        <div>
                            <label style={{ display: 'flex', justifyContent: 'space-between' }}><span>M-Pesa</span><span>KES</span></label>
                            <input type="text" value={mpesaAmount} onChange={(e) => setMpesaAmount(e.target.value.replace(/[^0-9]/g, ''))} onKeyDown={(e) => e.stopPropagation()} className="form-input" style={{ fontSize: '1.1rem', border: isPending && mpesaAmount ? '2px solid orange' : '' }} placeholder="0" />
                        </div>
                        {/* M-Pesa P (Pooled) */}
                        <div>
                            <label style={{ display: 'flex', justifyContent: 'space-between' }}><span>M-Pesa P (Pooled)</span><span style={{ color: '#888' }}>KES</span></label>
                            <input type="text" value={mpesaPAmount} onChange={(e) => setMpesaPAmount(e.target.value.replace(/[^0-9]/g, ''))} onKeyDown={(e) => e.stopPropagation()} className="form-input" style={{ fontSize: '1.1rem', border: isPending && mpesaPAmount ? '2px solid orange' : '' }} placeholder="0" />
                        </div>
                        {/* Equity */}
                        <div>
                            <label style={{ display: 'flex', justifyContent: 'space-between' }}><span>Equity Paybill</span><span>KES</span></label>
                            <input type="text" value={equityAmount} onChange={(e) => setEquityAmount(e.target.value.replace(/[^0-9]/g, ''))} onKeyDown={(e) => e.stopPropagation()} className="form-input" style={{ fontSize: '1.1rem', border: isPending && equityAmount ? '2px solid orange' : '' }} placeholder="0" />
                        </div>
                        {/* Till Number */}
                        <div>
                            <label style={{ display: 'flex', justifyContent: 'space-between' }}><span>Till Number</span><span>KES</span></label>
                            <input type="text" value={tillAmount} onChange={(e) => setTillAmount(e.target.value.replace(/[^0-9]/g, ''))} onKeyDown={(e) => e.stopPropagation()} className="form-input" style={{ fontSize: '1.1rem', border: isPending && tillAmount ? '2px solid orange' : '' }} placeholder="0" />
                        </div>
                    </div>
                    {!isPending && (
                        <div style={{ marginTop: '0.5rem', textAlign: 'right', fontSize: '0.9rem' }}>
                            Balance: <span style={{ color: ((parseInt(cashAmount) || 0) + (parseInt(mpesaAmount) || 0) + (parseInt(mpesaPAmount) || 0) + (parseInt(equityAmount) || 0) + (parseInt(tillAmount) || 0) - total) < 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>
                                KES {((parseInt(cashAmount) || 0) + (parseInt(mpesaAmount) || 0) + (parseInt(mpesaPAmount) || 0) + (parseInt(equityAmount) || 0) + (parseInt(tillAmount) || 0) - total).toLocaleString()}
                            </span>
                        </div>
                    )}
                    {isPending && (
                        <div style={{ marginTop: '0.5rem', textAlign: 'right', fontSize: '0.9rem', color: 'orange' }}>
                            Total Deposit: KES {((parseInt(cashAmount) || 0) + (parseInt(mpesaAmount) || 0) + (parseInt(mpesaPAmount) || 0) + (parseInt(equityAmount) || 0) + (parseInt(tillAmount) || 0)).toLocaleString()}
                        </div>
                    )}
                </div>

                {/* Balance / Bargain UI */}
                {!isPending && (
                    <div style={{ marginTop: '0.5rem', textAlign: 'right', fontSize: '0.9rem', marginBottom: '1rem' }}>
                        {((parseInt(cashAmount) || 0) + (parseInt(mpesaAmount) || 0) + (parseInt(mpesaPAmount) || 0) + (parseInt(equityAmount) || 0) + (parseInt(tillAmount) || 0) - total) < 0 ? (
                            <div style={{ color: 'var(--color-danger)' }}>
                                Short by: KES {(total - ((parseInt(cashAmount) || 0) + (parseInt(mpesaAmount) || 0) + (parseInt(mpesaPAmount) || 0) + (parseInt(equityAmount) || 0) + (parseInt(tillAmount) || 0))).toLocaleString()}
                            </div>
                        ) : (
                            <div style={{ color: 'var(--color-success)' }}>
                                Change: KES {((parseInt(cashAmount) || 0) + (parseInt(mpesaAmount) || 0) + (parseInt(mpesaPAmount) || 0) + (parseInt(equityAmount) || 0) + (parseInt(tillAmount) || 0) - total).toLocaleString()}
                            </div>
                        )}
                    </div>
                )}


                <div style={{ display: 'grid', gap: '1rem' }}>
                    {/* Normal Confirm / Pending Confirm */}
                    {isPending ? (
                        <button className="btn-primary" style={{ width: '100%', background: 'orange', color: 'black' }} onClick={handleConfirm}>
                            CONFIRM PENDING / DEPOSIT
                        </button>
                    ) : (
                        <>
                            {((parseInt(cashAmount) || 0) + (parseInt(mpesaAmount) || 0) + (parseInt(mpesaPAmount) || 0) + (parseInt(equityAmount) || 0) + (parseInt(tillAmount) || 0)) >= total ? (
                                <button className="btn-primary" style={{ width: '100%' }} onClick={handleConfirm}>
                                    CONFIRM PAYMENT
                                </button>
                            ) : (
                                <button
                                    className="btn-primary"
                                    style={{ width: '100%', background: '#444' }}
                                    onClick={handleConfirm}
                                    title="Accept this lower amount as the FULL payment (Discount)"
                                >
                                    ⚠️ ACCEPT AS BARGAIN (KES {((parseInt(cashAmount) || 0) + (parseInt(mpesaAmount) || 0) + (parseInt(mpesaPAmount) || 0) + (parseInt(equityAmount) || 0) + (parseInt(tillAmount) || 0)).toLocaleString()})
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

// Helper Icon
const TruckIcon = () => (
    <span style={{ marginRight: '0.5rem' }}>🚚</span>
);

export default PaymentModal;
