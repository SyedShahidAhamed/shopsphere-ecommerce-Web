
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trash2,
  Minus,
  Plus,
  ShoppingBag,
  ArrowRight
} from 'lucide-react';

import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { errorMessage } from '../api/client';

export default function Cart() {
  const { cart, update, remove, clear } = useCart();
  const { user } = useAuth();
  const nav = useNavigate();

  const items = cart.items || [];
  const subtotal = Number(cart.totalAmount || 0);

  // FIX: Accept a Promise instead of calling it as a function.
  const act = async (action) => {
    try {
      await action;
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <div className="wrap page-shell">
      <div className="breadcrumb">
        Home <span>/</span> Your cart
      </div>

      <div className="listing-heading">
        <span className="eyebrow">YOUR SHOPPING BAG</span>
        <h1>
          Good choices, <em>so far.</em>
        </h1>
      </div>

      {!items.length ? (
        <div className="empty-state cart-empty">
          <div className="empty-icon">
            <ShoppingBag />
          </div>

          <h2>Your cart is taking a little break.</h2>
          <p>Find something you love and it will show up here.</p>

          <Link to="/products" className="primary-btn">
            Start exploring <ArrowRight size={18} />
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <section className="cart-items">
            <div className="cart-list-head">
              <b>
                {items.length} item{items.length !== 1 ? 's' : ''}
              </b>

              <button
                className="clear-filters"
                onClick={() => act(clear())}
              >
                Clear cart
              </button>
            </div>

            {items.map((item) => {
              const itemId = item.itemId || item.id || item.productId;

              return (
                <article
                  className="cart-item"
                  key={itemId}
                >
                  <div className="cart-item-image">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <ShoppingBag />
                    )}
                  </div>

                  <div className="cart-item-main">
                    <b>{item.productName}</b>

                    <span>
                      ₹{Number(item.unitPrice).toLocaleString('en-IN')} each
                    </span>

                    <div className="quantity">
                      <button
                        onClick={() =>
                          act(update(itemId, item.quantity - 1))
                        }
                        disabled={item.quantity <= 1}
                        aria-label="Decrease quantity"
                      >
                        <Minus size={13} />
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        onClick={() =>
                          act(update(itemId, item.quantity + 1))
                        }
                        aria-label="Increase quantity"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="cart-item-end">
                    <b>
                      ₹
                      {Number(
                        item.subtotal ||
                        item.unitPrice * item.quantity
                      ).toLocaleString('en-IN')}
                    </b>

                    <button
                      className="remove-btn"
                      onClick={() => act(remove(itemId))}
                    >
                      <Trash2 size={16} /> Remove
                    </button>
                  </div>
                </article>
              );
            })}
          </section>

          <aside className="order-summary">
            <h3>Order summary</h3>

            <div>
              <span>Subtotal</span>
              <b>₹{subtotal.toLocaleString('en-IN')}</b>
            </div>

            <div>
              <span>Delivery</span>
              <b className="free">Calculated at checkout</b>
            </div>

            <div className="summary-total">
              <span>Total</span>
              <strong>₹{subtotal.toLocaleString('en-IN')}</strong>
            </div>

            <button
              className="primary-btn checkout-btn"
              onClick={() =>
                user ? nav('/checkout') : nav('/login')
              }
            >
              Continue to checkout <ArrowRight size={17} />
            </button>

            <p className="summary-caption">
              Shipping details are collected in the next step.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
