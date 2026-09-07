import React, { useEffect, useState, useContext } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { clearCart } from '../redux/cartSlice';
import '../styles/cart.css';

const INDIA_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal'
];

const Checkout = () => {
  const { user } = useContext(AuthContext);
  const cartItems = useSelector((state) => state.cart.cartItems);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [addressMode, setAddressMode] = useState('new');
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [saveNewAddress, setSaveNewAddress] = useState(true);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('error');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);

  const [address, setAddress] = useState({
    label: '',
    fullName: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    phone: ''
  });

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    const fetchSavedAddresses = async () => {
      setAddressesLoading(true);
      try {
        const res = await fetch('/api/auth/addresses', {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        const data = await res.json();

        if (res.ok) {
          const addresses = Array.isArray(data) ? data : [];
          setSavedAddresses(addresses);

          if (addresses.length > 0) {
            const defaultAddress = addresses.find((item) => item.isDefault) || addresses[0];
            setSelectedAddressId(defaultAddress?._id || '');
            setAddressMode('saved');
          } else {
            setAddressMode('new');
            setSaveNewAddress(true);
          }
        } else {
          setSavedAddresses([]);
          setAddressMode('new');
        }
      } catch (error) {
        console.error(error);
        setSavedAddresses([]);
      } finally {
        setAddressesLoading(false);
      }
    };

    fetchSavedAddresses();
  }, [user, navigate]);

  const totalPrice = cartItems.reduce((acc, item) => acc + item.price * item.qty, 0);
  const payableTotal = appliedCoupon?.totalAmount ?? totalPrice;
  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const selectedSavedAddress = savedAddresses.find((item) => item._id === selectedAddressId) || null;
  const activeAddress = addressMode === 'saved' && selectedSavedAddress ? selectedSavedAddress : address;
  const isPostalCodeValid = /^\d{6}$/.test(String(activeAddress.postalCode || ''));
  const isPhoneValid = /^\d{10}$/.test(String(activeAddress.phone || ''));
  const isAddressReady =
    addressMode === 'saved'
      ? Boolean(selectedSavedAddress)
      : address.fullName &&
        address.street &&
        address.city &&
        address.state &&
        isPostalCodeValid &&
        isPhoneValid;

  const applySavedAddress = (savedAddress) => {
    if (!savedAddress) return;
    setAddressMode('saved');
    setSelectedAddressId(savedAddress._id);
    setAddress({
      label: savedAddress.label || '',
      fullName: savedAddress.fullName || '',
      street: savedAddress.street || '',
      city: savedAddress.city || '',
      state: savedAddress.state || '',
      postalCode: savedAddress.postalCode || '',
      phone: savedAddress.phone || ''
    });
  };

  const handleUseNewAddress = () => {
    setAddressMode('new');
    setSelectedAddressId('');
    setAddress({
      label: address.label || '',
      fullName: '',
      street: '',
      city: '',
      state: '',
      postalCode: '',
      phone: ''
    });
  };

  const saveAddressBookEntry = async (shippingAddress) => {
    const res = await fetch('/api/auth/addresses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user.token}`
      },
      body: JSON.stringify({
        ...shippingAddress,
        label: shippingAddress.label || 'Address'
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Could not save address.');
    }

    const newSavedAddress = data.address;
    setSavedAddresses((prev) => [...prev, newSavedAddress]);
    setSelectedAddressId(newSavedAddress?._id || '');
    return newSavedAddress;
  };

  const getRazorpayKey = async () => {
    const envKey = process.env.REACT_APP_RAZORPAY_KEY_ID;
    if (envKey) {
      return envKey;
    }

    const configRes = await fetch('/api/payment/config');
    const configData = await configRes.json();

    if (!configRes.ok) {
      throw new Error(configData.message || 'Razorpay key is not configured.');
    }

    return configData.key;
  };

  const startPayment = async (shippingAddress) => {
    setPaymentLoading(true);
    try {
      const orderRes = await fetch('/api/payment/order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`
        },
        body: JSON.stringify({
          items: cartItems.map(({ productId, qty }) => ({ productId, qty })),
          couponCode: appliedCoupon?.couponCode || undefined
        })
      });
      const orderData = await orderRes.json();

      if (!orderRes.ok) {
        if (orderRes.status === 503) {
          const fallback = window.confirm("Razorpay keys are not configured on the backend. Use Student Bypass Mode to place a test order?");
          if (fallback) {
            return bypassPayment(shippingAddress);
          }
        }

        setMessageType('error');
        setMessage(orderData.message || 'Payment failed to initialize.');
        return;
      }

      const razorpayKey = await getRazorpayKey();
      const options = {
        key: razorpayKey,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'WelthoPharma',
        description: 'Test Transaction',
        order_id: orderData.id,
        handler: async function (response) {
          const verifyRes = await fetch('/api/payment/verify', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${user.token}`
            },
            body: JSON.stringify(response)
          });
          if (verifyRes.ok) {
            const saveOrderRes = await fetch('/api/orders', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${user.token}`
              },
              body: JSON.stringify({
                items: cartItems,
                totalAmount: totalPrice,
                address: shippingAddress,
                paymentId: response.razorpay_payment_id,
                couponCode: appliedCoupon?.couponCode || undefined
              })
            });

            if (saveOrderRes.ok) {
              await clearSavedCart();
              dispatch(clearCart());
              navigate('/ordersuccess');
            } else {
              setMessageType('error');
              setMessage('Order saving failed.');
            }
          } else {
            setMessageType('error');
            setMessage('Payment verification failed.');
          }
        },
        prefill: {
          name: shippingAddress.fullName,
          email: user?.email,
          contact: shippingAddress.phone || '9999999999'
        },
        theme: {
          color: '#14b8a6'
        }
      };

      const rzp1 = new window.Razorpay(options);
      rzp1.open();
    } catch (error) {
      console.error(error);
      setMessageType('error');
      setMessage('Something went wrong while starting payment.');
    } finally {
      setPaymentLoading(false);
    }
  };

  const bypassPayment = async (shippingAddress) => {
    const saveOrderRes = await fetch('/api/orders', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user.token}`
      },
      body: JSON.stringify({
        items: cartItems,
        totalAmount: totalPrice,
        address: shippingAddress,
        paymentId: 'bypass_txn_' + Date.now(),
        couponCode: appliedCoupon?.couponCode || undefined
      })
    });
    if (saveOrderRes.ok) {
      await clearSavedCart();
      dispatch(clearCart());
      navigate('/ordersuccess');
    } else {
      setMessageType('error');
      setMessage('Order saving failed.');
    }
  };

  const applyCoupon = async () => {
    const normalizedCode = couponCode.trim();
    if (!normalizedCode) {
      setMessageType('error');
      setMessage('Enter a coupon code first.');
      return;
    }

    setCouponLoading(true);
    setMessage('');
    try {
      const res = await fetch('/api/payment/quote', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`
        },
        body: JSON.stringify({
          items: cartItems.map(({ productId, qty }) => ({ productId, qty })),
          couponCode: normalizedCode
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not apply coupon.');
      setAppliedCoupon(data);
      setCouponCode(data.couponCode);
      setMessageType('success');
      setMessage(`Coupon ${data.couponCode} applied successfully.`);
    } catch (error) {
      setAppliedCoupon(null);
      setMessageType('error');
      setMessage(error.message);
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setMessage('');
  };

  const clearSavedCart = async () => {
    try {
      await fetch('/api/cart', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${user.token}` }
      });
    } catch (error) {
      console.error('Could not clear saved cart:', error);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!user) {
      setMessageType('error');
      setMessage('Please login first.');
      navigate('/login');
      return;
    }
    const shippingAddress = addressMode === 'saved' ? selectedSavedAddress : address;

    if (addressMode === 'new') {
      if (!isPostalCodeValid) {
        setMessageType('error');
        setMessage('Postal code must be exactly 6 digits.');
        return;
      }

      if (!isPhoneValid) {
        setMessageType('error');
        setMessage('Phone number must be exactly 10 digits.');
        return;
      }
    }

    const proceed = async () => {
      if (addressMode === 'new' && saveNewAddress) {
        await saveAddressBookEntry(address);
      }
      await startPayment(shippingAddress);
    };

    proceed().catch((error) => {
      console.error(error);
      setMessageType('error');
      setMessage(error.message || 'Unable to continue to payment.');
    });
  };

  return (
    <div className="checkout-container">
      <h2>Secure Checkout</h2>
      {message && <div className={`form-message ${messageType}`} style={{ marginBottom: '18px', maxWidth: '600px' }}>{message}</div>}
      <div className="checkout-content">
        <form onSubmit={handleSubmit} className="shipping-form">
          <h3>Delivery Details</h3>
          {addressesLoading ? (
            <p style={{ color: '#a8b6c6' }}>Loading saved addresses...</p>
          ) : savedAddresses.length > 0 ? (
            <div style={{ display: 'grid', gap: '12px' }}>
              <div style={{ color: '#a8b6c6', fontSize: '0.95rem' }}>Saved Addresses</div>
              {savedAddresses.map((savedAddress) => {
                const isSelected = addressMode === 'saved' && selectedAddressId === savedAddress._id;
                return (
                  <button
                    key={savedAddress._id}
                    type="button"
                    onClick={() => applySavedAddress(savedAddress)}
                    className="saved-address-card"
                    style={{
                      textAlign: 'left',
                      width: '100%',
                      padding: '16px',
                      borderRadius: '14px',
                      border: isSelected ? '1px solid rgba(20,184,166,0.8)' : '1px solid rgba(148,163,184,0.14)',
                      background: isSelected ? 'rgba(20,184,166,0.08)' : 'rgba(6,14,24,0.92)',
                      color: '#fff',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                      <strong>{savedAddress.label || 'Saved Address'}</strong>
                      <span style={{ color: '#a8b6c6' }}>{isSelected ? 'Selected' : 'Use this'}</span>
                    </div>
                    <div style={{ color: '#a8b6c6', marginTop: '6px', lineHeight: '1.5' }}>
                      {savedAddress.fullName}, {savedAddress.street}, {savedAddress.city}, {savedAddress.state} - {savedAddress.postalCode}
                      <br />
                      +91 {savedAddress.phone}
                    </div>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handleUseNewAddress}
                className="btn"
                style={{ background: '#3f3f46', width: 'fit-content' }}
              >
                Use New Address
              </button>
            </div>
          ) : null}

          {addressMode === 'new' && (
            <>
              <input
                type="text"
                placeholder="Address Label (Home, Office, etc.)"
                value={address.label}
                onChange={(e) => setAddress({ ...address, label: e.target.value })}
              />
              <input type="text" placeholder="Full Name" required value={address.fullName} onChange={(e) => setAddress({...address, fullName: e.target.value})} />
              <input type="text" placeholder="Street" required value={address.street} onChange={(e) => setAddress({...address, street: e.target.value})} />
              <input type="text" placeholder="City" required value={address.city} onChange={(e) => setAddress({...address, city: e.target.value})} />
              <select
                required
                value={address.state}
                onChange={(e) => setAddress({ ...address, state: e.target.value })}
              >
                <option value="" disabled>Select State</option>
                {INDIA_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
              <input
                type="text"
                inputMode="numeric"
                placeholder="Postal Code"
                maxLength="6"
                required
                value={address.postalCode}
                onChange={(e) => setAddress({...address, postalCode: e.target.value.replace(/\D/g, '').slice(0, 6)})}
              />
              <div className="phone-input-group">
                <span style={{ padding: '15px 14px', color: '#a8b6c6', borderRight: '1px solid rgba(148, 163, 184, 0.14)', whiteSpace: 'nowrap' }}>+91</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  placeholder="Phone Number"
                  required
                  value={address.phone}
                  onChange={(e) => setAddress({...address, phone: e.target.value.replace(/\D/g, '').slice(0, 10)})}
                  className="phone-input"
                />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#a8b6c6' }}>
                <input
                  type="checkbox"
                  checked={saveNewAddress}
                  onChange={(e) => setSaveNewAddress(e.target.checked)}
                  style={{ width: '18px', height: '18px' }}
                />
                Save this address for next time
              </label>
            </>
          )}

          <div className="checkout-summary">
            <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
              <input
                type="text"
                placeholder="Coupon code"
                value={couponCode}
                disabled={Boolean(appliedCoupon) || couponLoading}
                onChange={(e) => { setCouponCode(e.target.value.toUpperCase()); setAppliedCoupon(null); }}
                style={{ flex: 1 }}
              />
              {appliedCoupon ? (
                <button type="button" className="btn" onClick={removeCoupon} style={{ background: '#3f3f46' }}>Remove</button>
              ) : (
                <button type="button" className="btn" onClick={applyCoupon} disabled={couponLoading}>
                  {couponLoading ? 'Checking...' : 'Apply'}
                </button>
              )}
            </div>
            {discountAmount > 0 && <p style={{ color: '#22c55e' }}>Coupon discount: -₹{discountAmount.toFixed(2)}</p>}
            <h4>Total to Pay: ₹{payableTotal.toFixed(2)}</h4>
            <button type="submit" className="btn" disabled={!isAddressReady || paymentLoading}>
              {paymentLoading ? 'Processing...' : 'Proceed to Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Checkout;
