import React from 'react'
import { Link } from 'react-router-dom'
import { ShoppingBag, Facebook, Twitter, Instagram, Youtube } from 'lucide-react'

function Footer() {
    return (
        <footer className="footer" id="contact">
            <div className="container">
                <div className="footer-grid">
                    <div>
                        <div className="footer-brand">
                            <ShoppingBag size={28} />
                            <span>ShopElite</span>
                        </div>
                        <p className="footer-description">
                            Your premium destination for the latest and greatest products.
                            Shop with confidence and style.
                        </p>
                        <div className="social-links">
                            <a href="#" className="social-link" aria-label="Facebook">
                                <Facebook size={18} />
                            </a>
                            <a href="#" className="social-link" aria-label="Twitter">
                                <Twitter size={18} />
                            </a>
                            <a href="#" className="social-link" aria-label="Instagram">
                                <Instagram size={18} />
                            </a>
                            <a href="#" className="social-link" aria-label="YouTube">
                                <Youtube size={18} />
                            </a>
                        </div>
                    </div>

                    <div>
                        <h4 className="footer-title">Shop</h4>
                        <ul className="footer-links">
                            <li><Link to="/products" className="footer-link">All Products</Link></li>
                            <li><a href="#" className="footer-link">New Arrivals</a></li>
                            <li><a href="#" className="footer-link">Best Sellers</a></li>
                            <li><a href="#" className="footer-link">Sale</a></li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="footer-title">Support</h4>
                        <ul className="footer-links">
                            <li><a href="#" className="footer-link">Help Center</a></li>
                            <li><a href="#" className="footer-link">Shipping Info</a></li>
                            <li><a href="#" className="footer-link">Returns</a></li>
                            <li><a href="#" className="footer-link">Track Order</a></li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="footer-title">Company</h4>
                        <ul className="footer-links">
                            <li><a href="#" className="footer-link">About Us</a></li>
                            <li><a href="#" className="footer-link">Careers</a></li>
                            <li><a href="#" className="footer-link">Privacy Policy</a></li>
                            <li><a href="#" className="footer-link">Terms of Service</a></li>
                        </ul>
                    </div>
                </div>

                <div className="footer-bottom">
                    <p className="footer-copyright">
                        © {new Date().getFullYear()} ShopElite. All rights reserved.
                    </p>
                    <div className="payment-methods">
                        <div className="payment-method">VISA</div>
                        <div className="payment-method">MC</div>
                        <div className="payment-method">AMEX</div>
                        <div className="payment-method">PP</div>
                    </div>
                </div>
            </div>
        </footer>
    )
}

export default Footer
