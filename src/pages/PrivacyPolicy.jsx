import React from 'react';
import { ShieldCheck, Database, Eye, Share2, Trash2, UserCheck } from 'lucide-react';
import './LegalPages.css';

const PrivacyPolicy = () => {
  return (
    <div className="legal-page-wrapper">
      <div className="legal-page-container">
        <div className="legal-header">
        <h1>Privacy Policy</h1>
        <p>Last Updated: June 2026</p>
      </div>

      <div className="legal-card">
        <p>At Ghar Baitho (Home Mall), your privacy is our priority. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our mobile application and services. Please read this privacy policy carefully.</p>
      </div>

      <div className="legal-section">
        <h2><Database size={20} color="#4F46E5" /> 1. Data Collection (Google Play Data Safety)</h2>
        <p>To provide you with our lightning-fast 10-minute delivery and premium printing services, we collect the following types of information:</p>
        <ul>
          <li><strong>Personal Information:</strong> Name, Email Address, Phone Number (for account creation and OTP authentication).</li>
          <li><strong>Location Data:</strong> Precise or approximate location data is collected to accurately deliver your orders to your doorstep.</li>
          <li><strong>Files and Documents:</strong> When you use our printing services, you may upload PDFs or Images. These files are temporarily stored and strictly used only for printing purposes.</li>
        </ul>
      </div>

      <div className="legal-section">
        <h2><Eye size={20} color="#4F46E5" /> 2. How We Use Your Information</h2>
        <p>We use the information we collect primarily to:</p>
        <ul>
          <li>Process, fulfill, and deliver your orders accurately and efficiently.</li>
          <li>Send authentication OTPs securely via email/phone.</li>
          <li>Communicate with you regarding order updates, tracking, and customer support.</li>
          <li>Improve our app's performance and personalize your shopping experience.</li>
        </ul>
      </div>

      <div className="legal-section">
        <h2><Share2 size={20} color="#4F46E5" /> 3. Data Sharing & Third Parties</h2>
        <p>We do not sell, trade, or rent your personal identification information to others. We may share your data only in the following necessary circumstances:</p>
        <ul>
          <li><strong>Delivery Partners:</strong> Your name, phone number, and delivery address are shared with our delivery riders solely for fulfilling your order.</li>
          <li><strong>Service Providers:</strong> We use trusted third-party services (like Firebase and Resend) for database hosting and email OTP delivery.</li>
          <li><strong>Legal Obligations:</strong> If required by law or to respond to legal process.</li>
        </ul>
      </div>

      <div className="legal-section">
        <h2><ShieldCheck size={20} color="#4F46E5" /> 4. Data Security</h2>
        <p>We implement robust, industry-standard security measures to protect your personal information. All data is encrypted in transit and at rest using secure cloud infrastructure.</p>
      </div>

      <div className="legal-section">
        <h2><Trash2 size={20} color="#4F46E5" /> 5. Data Deletion & User Rights</h2>
        <p>You have full control over your data. As required by Google Play policies, you can request the deletion of your account and associated personal data at any time.</p>
        <p><strong>How to request data deletion:</strong></p>
        <ul>
          <li>You can delete your account directly from the "Profile Settings" section within the Ghar Baitho app.</li>
          <li>Alternatively, you can email our support team at <strong>gharbaitho.in@gmail.com</strong> with the subject line "Data Deletion Request". We will process your request within 7 business days.</li>
        </ul>
      </div>

      <div className="legal-section">
        <h2><UserCheck size={20} color="#4F46E5" /> 6. Contact Us</h2>
        <p>If you have questions or comments about this Privacy Policy, please contact us at:</p>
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

export default PrivacyPolicy;
