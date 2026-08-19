import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const POSLayout = ({ title, children }) => {
    const navigate = useNavigate();

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
            {/* Header */}
            <header className="glass-panel" style={{
                margin: '1rem',
                padding: '1rem 2rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexShrink: 0
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button
                        className="btn-secondary"
                        onClick={() => {
                            console.log("Navigating Home from POS...");
                            window.location.hash = '#/';
                        }}
                        title="Back to Home"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h1 style={{ fontSize: '1.5rem', color: 'var(--color-gold)', margin: 0 }}>NDOVU {title}</h1>
                        <p style={{ fontSize: '0.8rem', color: '#888', letterSpacing: '1px' }}>ELITE ENERGY, SMART LIVING</p>
                    </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>📞 0769572119</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-gold)' }}>Authorized Dealer</div>
                </div>
            </header>

            {/* Main Content Area */}
            <div style={{ flex: 1, display: 'flex', overflow: 'hidden', padding: '0 1rem 1rem 1rem', gap: '1rem' }}>
                {children}
            </div>
        </div>
    );
};

export default POSLayout;
