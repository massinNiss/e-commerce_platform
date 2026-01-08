import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CreditCard, Calendar, Lock, CheckCircle, AlertCircle } from 'lucide-react';
import { createPayment } from '../api/payment';

const PaymentForm: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const amount = location.state?.amount || 99.99;
    const userEmail = localStorage.getItem('user_email') || 'guest@example.com';

    const [formData, setFormData] = useState({
        cardNumber: '',
        expiry: '',
        cvc: '',
        name: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let { name, value } = e.target;
        if (name === 'cardNumber') {
            value = value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim().slice(0, 19);
        } else if (name === 'expiry') {
            value = value.replace(/\D/g, '').replace(/(.{2})/, '$1/').slice(0, 5);
        } else if (name === 'cvc') {
            value = value.replace(/\D/g, '').slice(0, 3);
        }
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            await createPayment({
                order_id: `ord_${Math.random().toString(36).substr(2, 9)}`,
                user_id: localStorage.getItem('user_id') || 'guest',
                email: userEmail,
                amount: amount,
                currency: 'USD',
                payment_method_id: 'tok_visa'
            });
            setSuccess(true);
            // setTimeout(() => navigate('/success'), 2000); // Optional redirect
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Payment failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
                <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-white rounded-2xl p-8 max-w-md w-full text-center shadow-xl"
                >
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircle className="w-10 h-10 text-green-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Payment Successful!</h2>
                    <p className="text-gray-500 mb-6">
                        Your transaction has been processed successfully. A confirmation email has been sent to {userEmail}.
                    </p>
                    <button
                        onClick={() => navigate('/cart')}
                        className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold hover:bg-indigo-700 transition-colors"
                    >
                        Return to Shop
                    </button>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4">
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Left Side: Card Visual */}
                <div className="space-y-6">
                    <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 text-white shadow-2xl h-56 relative overflow-hidden">
                        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
                        <div className="absolute bottom-0 left-0 -mb-4 -ml-4 w-32 h-32 bg-indigo-500/20 rounded-full blur-2xl"></div>

                        <div className="flex justify-between items-start mb-8">
                            <div className="w-12 h-8 bg-yellow-500/80 rounded-md"></div>
                            <span className="text-xl font-mono tracking-widest">VISA</span>
                        </div>

                        <div className="mt-8">
                            <p className="text-xs text-gray-400 mb-1">Card Number</p>
                            <p className="text-2xl font-mono tracking-widest">
                                {formData.cardNumber || '•••• •••• •••• ••••'}
                            </p>
                        </div>

                        <div className="flex justify-between mt-6">
                            <div>
                                <p className="text-xs text-gray-400 mb-1">Card Holder</p>
                                <p className="font-medium uppercase tracking-wide">
                                    {formData.name || 'YOUR NAME'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-gray-400 mb-1">Expires</p>
                                <p className="font-mono">{formData.expiry || 'MM/YY'}</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <div className="flex justify-between items-center mb-4">
                            <span className="text-gray-600">Subtotal</span>
                            <span className="font-medium">${amount.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center mb-4">
                            <span className="text-gray-600">Tax (5%)</span>
                            <span className="font-medium">${(amount * 0.05).toFixed(2)}</span>
                        </div>
                        <div className="border-t border-gray-100 pt-4 flex justify-between items-center">
                            <span className="text-lg font-bold text-gray-900">Total</span>
                            <span className="text-2xl font-bold text-indigo-600">${(amount * 1.05).toFixed(2)}</span>
                        </div>
                    </div>
                </div>

                {/* Right Side: Form */}
                <div className="bg-white rounded-2xl shadow-xl p-8">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Payment Details</h2>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Card Holder Name</label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleInputChange}
                                className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                                placeholder="John Doe"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Card Number</label>
                            <div className="relative">
                                <CreditCard className="absolute left-4 top-3.5 text-gray-400 w-5 h-5" />
                                <input
                                    type="text"
                                    name="cardNumber"
                                    value={formData.cardNumber}
                                    onChange={handleInputChange}
                                    className="w-full border border-gray-300 rounded-xl pl-12 pr-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-mono"
                                    placeholder="0000 0000 0000 0000"
                                    maxLength={19}
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Expiry Date</label>
                                <div className="relative">
                                    <Calendar className="absolute left-4 top-3.5 text-gray-400 w-5 h-5" />
                                    <input
                                        type="text"
                                        name="expiry"
                                        value={formData.expiry}
                                        onChange={handleInputChange}
                                        className="w-full border border-gray-300 rounded-xl pl-12 pr-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-mono"
                                        placeholder="MM/YY"
                                        maxLength={5}
                                        required
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">CVC</label>
                                <div className="relative">
                                    <Lock className="absolute left-4 top-3.5 text-gray-400 w-5 h-5" />
                                    <input
                                        type="text"
                                        name="cvc"
                                        value={formData.cvc}
                                        onChange={handleInputChange}
                                        className="w-full border border-gray-300 rounded-xl pl-12 pr-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-mono"
                                        placeholder="123"
                                        maxLength={3}
                                        required
                                    />
                                </div>
                            </div>
                        </div>

                        {error && (
                            <div className="bg-red-50 text-red-600 p-4 rounded-xl flex items-center gap-2">
                                <AlertCircle className="w-5 h-5" />
                                <span className="text-sm">{error}</span>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-indigo-700 transition-all transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed shadow-lg shadow-indigo-200"
                        >
                            {loading ? 'Processing Payment...' : `Pay $${(amount * 1.05).toFixed(2)}`}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default PaymentForm;
