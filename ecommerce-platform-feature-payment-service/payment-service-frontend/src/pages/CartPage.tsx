import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShoppingBag, ArrowRight } from 'lucide-react';

const CartPage: React.FC = () => {
    const navigate = useNavigate();
    const userEmail = localStorage.getItem('user_email');

    const products = [
        { id: 1, name: 'Premium Wireless Headphones', price: 299.99, image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&q=80' },
        { id: 2, name: 'Ergonomic Mechanical Keyboard', price: 159.50, image: 'https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=500&q=80' },
    ];

    const total = products.reduce((sum, p) => sum + p.price, 0);

    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white rounded-2xl shadow-xl overflow-hidden"
                >
                    <div className="p-8 border-b border-gray-100">
                        <div className="flex items-center justify-between">
                            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                                <ShoppingBag className="w-6 h-6 text-indigo-600" />
                                Your Cart
                            </h1>
                            <div className="flex items-center gap-4">
                                <button
                                    onClick={() => navigate('/history')}
                                    className="text-indigo-600 hover:text-indigo-700 font-medium text-sm"
                                >
                                    View History
                                </button>
                                <span className="text-sm text-gray-500">Logged in as {userEmail}</span>
                            </div>
                        </div>
                    </div>

                    <div className="p-8">
                        <div className="space-y-6">
                            {products.map((product) => (
                                <motion.div
                                    key={product.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className="flex items-center gap-6 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                                >
                                    <img src={product.image} alt={product.name} className="w-24 h-24 object-cover rounded-lg shadow-sm" />
                                    <div className="flex-1">
                                        <h3 className="text-lg font-semibold text-gray-900">{product.name}</h3>
                                        <p className="text-gray-500">Quantity: 1</p>
                                    </div>
                                    <p className="text-xl font-bold text-indigo-600">${product.price.toFixed(2)}</p>
                                </motion.div>
                            ))}
                        </div>

                        <div className="mt-8 border-t border-gray-100 pt-8">
                            <div className="flex justify-between items-center mb-8">
                                <span className="text-xl font-medium text-gray-600">Total Amount</span>
                                <span className="text-3xl font-bold text-gray-900">${total.toFixed(2)}</span>
                            </div>

                            <button
                                onClick={() => navigate('/checkout', { state: { amount: total } })}
                                className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-indigo-700 transition-all transform hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2 shadow-lg shadow-indigo-200"
                            >
                                Proceed to Checkout
                                <ArrowRight className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default CartPage;
