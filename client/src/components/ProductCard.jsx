import React from 'react';

const ProductCard = ({ product, onAddToCart, saleType }) => {
    const isLowStock = product.stock_qty <= product.stock_alert_level;

    return (
        <div className="glass-panel" style={{
            padding: '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
            justifyContent: 'space-between',
            position: 'relative',
            transition: 'transform 0.2s',
            cursor: 'pointer'
        }}
            onClick={() => onAddToCart(product)}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
        >
            {/* Stock Label */}
            <div style={{
                position: 'absolute',
                top: '10px',
                right: '10px',
                fontSize: '0.7rem',
                color: isLowStock ? 'var(--color-danger)' : 'var(--color-success)',
                border: `1px solid ${isLowStock ? 'var(--color-danger)' : 'var(--color-success)'}`,
                padding: '2px 6px',
                borderRadius: '4px'
            }}>
                {product.stock_qty} in stock
            </div>

            <div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '0.2rem' }}>{product.name}</h3>
                {product.size && <span style={{
                    backgroundColor: '#333',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    fontSize: '0.8rem',
                    color: '#ccc'
                }}>{product.size}</span>}
            </div>

            <div style={{ marginTop: '1rem' }}>
                <p style={{ fontSize: '0.9rem', color: '#888' }}>{saleType === 'Wholesale' ? 'Wholesale Price' : 'Retail Price'}</p>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--color-gold)' }}>
                    KES {(saleType === 'Wholesale' ? product.price_wholesale : product.price_retail).toLocaleString()}
                </div>
            </div>
        </div>
    );
};

export default ProductCard;
