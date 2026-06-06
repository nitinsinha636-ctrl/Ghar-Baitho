import React, { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDoc, collection, getDocs, setDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { LogIn, AlertCircle } from 'lucide-react';

const Login = ({ onLoginSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      // Check if admin_users collection is empty (for first time setup)
      const adminUsersSnapshot = await getDocs(collection(db, 'admin_users'));
      
      if (adminUsersSnapshot.empty) {
        // First user becomes super admin automatically
        await setDoc(doc(db, 'admin_users', user.email), {
          email: user.email,
          role: 'Super Admin',
          name: user.displayName || 'Admin',
          addedAt: new Date().toISOString()
        });
        onLoginSuccess({ email: user.email, name: user.displayName, role: 'Super Admin' });
        return;
      }
      
      // Check if user's email exists in admin_users collection
      const adminDocRef = doc(db, 'admin_users', user.email);
      const adminDoc = await getDoc(adminDocRef);
      
      if (adminDoc.exists()) {
        const adminData = adminDoc.data();
        onLoginSuccess({ email: adminData.email, name: adminData.name, role: adminData.role });
      } else {
        // Access denied
        await auth.signOut();
        setError('Access Denied. Your email is not authorized for Admin Panel access.');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError(err.message || 'An error occurred during login.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#f8fafc',
      fontFamily: 'Inter, sans-serif'
    }}>
      <div style={{
        background: '#fff',
        padding: '40px',
        borderRadius: '24px',
        boxShadow: '0 20px 40px -12px rgba(0,0,0,0.1)',
        width: '100%',
        maxWidth: '400px',
        textAlign: 'center'
      }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
          <img src="/logo.png" alt="Logo" style={{ width: '80px', height: '80px', objectFit: 'contain' }} />
        </div>
        
        <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#0F172A', marginBottom: '8px' }}>
          Admin Portal
        </h1>
        <p style={{ color: '#64748B', fontSize: '14px', marginBottom: '32px' }}>
          Sign in to manage Ghar Baitho services
        </p>
        
        {error && (
          <div style={{ 
            background: '#FEF2F2', 
            color: '#DC2626', 
            padding: '12px', 
            borderRadius: '12px', 
            fontSize: '13px', 
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            textAlign: 'left',
            lineHeight: '1.4'
          }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            {error}
          </div>
        )}
        
        <button 
          onClick={handleGoogleLogin}
          disabled={loading}
          style={{
            width: '100%',
            padding: '16px',
            background: '#0F172A',
            color: '#fff',
            border: 'none',
            borderRadius: '16px',
            fontSize: '15px',
            fontWeight: '600',
            cursor: loading ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            transition: 'opacity 0.2s'
          }}
        >
          {loading ? 'Authenticating...' : (
            <>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Sign in with Google
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default Login;
