import React from 'react';
import { FileText, Clock, AlertTriangle, Scale, ShoppingBag } from 'lucide-react';
import './LegalPages.css';

const TermsAndConditions = () => {
  return (
    <div className="legal-page-wrapper">
      <div className="legal-page-container">
        <div className="legal-header">
        <h1>Terms & Conditions</h1>
        <p>Last Updated: June 2026</p>
      </div>

      <div className="legal-card">
        <p>Welcome to Ghar Baitho (Home Mall). These Terms & Conditions govern your use of our application, products, and services. By accessing or using our platform, you agree to comply with and be bound by these terms.</p>
      </div>

      <div className="legal-section">
        <h2><FileText size={20} color="#4F46E5" /> 1. Acceptance of Terms</h2>
        <p>By creating an account and using the Ghar Baitho app, you confirm that you have read, understood, and agreed to these Terms & Conditions. If you do not agree, please do not use our services.</p>
      </div>

      <div className="legal-section">
        <h2><Clock size={20} color="#4F46E5" /> 2. Delivery Services & Times</h2>
        <p>We pride ourselves on our rapid 10-minute delivery model for groceries, daily essentials, and printed documents.</p>
        <ul>
          <li>Estimated delivery times are provided as guidelines and are subject to change based on weather, traffic, and store capacity.</li>
          <li>We are not legally liable for delays caused by external factors beyond our direct control.</li>
        </ul>
      </div>

      <div className="legal-section">
        <h2><ShoppingBag size={20} color="#4F46E5" /> 3. Document Printing Services</h2>
        <p>Ghar Baitho offers premium document printing services. By uploading files for printing:</p>
        <ul>
          <li>You warrant that you own the rights to the documents or have permission to print them.</li>
          <li>You agree not to print illegal, offensive, or copyrighted materials without authorization.</li>
          <li>We reserve the right to refuse printing services for any document that violates our safety policies.</li>
        </ul>
      </div>

      <div className="legal-section">
        <h2><AlertTriangle size={20} color="#4F46E5" /> 4. Returns, Refunds & Cancellations</h2>
        <p>We want you to be completely satisfied with your order:</p>
        <ul>
          <li><strong>Fresh Produce & Dairy:</strong> Must be reported within 3 hours of delivery for a valid refund or replacement claim.</li>
          <li><strong>Other Products:</strong> Can be returned within 2 days if they are defective, expired, or unopened.</li>
          <li><strong>Cancellations:</strong> Orders can be cancelled within 1 minute of placement. Once processed and dispatched, cancellations may not be accepted.</li>
        </ul>
      </div>

      <div className="legal-section">
        <h2><Scale size={20} color="#4F46E5" /> 5. Governing Law</h2>
        <p>These terms and conditions are governed by and construed in accordance with the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the courts in India.</p>
      </div>

      <div className="legal-section">
        <h2><FileText size={20} color="#4F46E5" /> 6. Contact Information</h2>
        <p>If you have any questions or concerns about these Terms & Conditions, please reach out to our support team:</p>
        <p><strong>Email:</strong> gharbaitho.in@gmail.com</p>
        <p><strong>Phone:</strong> +91 62659 46072</p>
      </div>

        <div className="legal-footer">
          © 2026 Ghar Baitho. All rights reserved.
        </div>
      </div>
    </div>
  );
};

export default TermsAndConditions;
